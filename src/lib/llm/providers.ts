import {
  LLMProviderError,
  type LLMProviderAdapter,
  type NormalizedMessage,
  type ProviderCredentials,
  type StreamCompletionRequest,
} from "@/lib/llm/types";
import type { ProviderId } from "@/types/tutor";

function mapUpstreamHttpError(status: number, bodyText: string, providerLabel: string): LLMProviderError {
  const snippet = bodyText.slice(0, 240).toLowerCase();

  if (status === 401 || status === 403 || snippet.includes("invalid api key") || snippet.includes("api_key_invalid")) {
    return new LLMProviderError(
      `${providerLabel} API kaliti noto'g'ri yoki ruxsat berilmagan. \`.env.local\` faylini tekshiring.`,
      401,
      "INVALID_KEY"
    );
  }
  if (status === 429 || snippet.includes("rate limit") || snippet.includes("quota") || snippet.includes("resource_exhausted")) {
    return new LLMProviderError(
      `${providerLabel} bepul limitiga (rate limit / quota) yetildi. Biroz kutib qayta urinib ko'ring yoki boshqa provayder tanlang.`,
      429,
      "RATE_LIMIT"
    );
  }
  if (status === 404 || snippet.includes("model_not_found") || snippet.includes("does not exist")) {
    return new LLMProviderError(
      `Tanlangan model ${providerLabel} da topilmadi. Sozlamalardan boshqa modelni tanlang.`,
      404,
      "MODEL_NOT_FOUND"
    );
  }
  if (status === 413) {
    return new LLMProviderError(
      `${providerLabel} so'rov hajmini rad etdi (token limiti). Yangi suhbat boshlang yoki qisqaroq xabar yuboring.`,
      413,
      "BAD_REQUEST"
    );
  }
  return new LLMProviderError(
    `${providerLabel} xizmatidan vaqtincha xato javob olindi (HTTP ${status}).`,
    502,
    "UPSTREAM_ERROR"
  );
}

function createOpenAICompatibleAdapter(id: ProviderId, label: string): LLMProviderAdapter {
  async function requestUpstream(
    req: StreamCompletionRequest,
    creds: ProviderCredentials,
    stream: boolean
  ): Promise<Response> {
    const endpoint = `${creds.baseUrl.replace(/\/+$/, "")}/chat/completions`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (creds.apiKey) {
      headers.Authorization = `Bearer ${creds.apiKey}`;
    }
    if (id === "openrouter") {
      headers["HTTP-Referer"] = "http://localhost:3000";
      headers["X-Title"] = "SpeakFlow AI";
    }

    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers,
        signal: req.signal,
        body: JSON.stringify({
          model: req.model,
          messages: req.messages.map((m) => ({ role: m.role, content: m.content })),
          temperature: req.temperature ?? 0.75,
          max_tokens: req.maxTokens ?? 450,
          stream,
        }),
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        throw new LLMProviderError(
          `${label} javobi kutish vaqtidan oshib ketdi. Qayta urinib ko'ring.`,
          504,
          "TIMEOUT"
        );
      }
      throw new LLMProviderError(
        `${label} serveriga ulanib bo'lmadi. Internet yoki base URL sozlamasini tekshiring.`,
        502,
        "UPSTREAM_ERROR"
      );
    }

    if (!response.ok) {
      const bodyText = await response.text().catch(() => "");
      throw mapUpstreamHttpError(response.status, bodyText, label);
    }
    return response;
  }

  return {
    id,
    label,
    async streamChat(req, creds) {
      const response = await requestUpstream(req, creds, true);
      if (!response.body) {
        throw new LLMProviderError(`${label} oqimli javob qaytarmadi.`, 502, "UPSTREAM_ERROR");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      return new ReadableStream<string>({
        async start(controller) {
          let buffer = "";
          try {
            while (true) {
              const { value, done } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });

              const lines = buffer.split(/\r?\n/);
              buffer = lines.pop() ?? "";

              for (const rawLine of lines) {
                const line = rawLine.trim();
                if (!line || !line.startsWith("data:")) continue;
                const payload = line.slice(5).trim();
                if (payload === "[DONE]") {
                  controller.close();
                  return;
                }
                try {
                  const parsed = JSON.parse(payload) as {
                    choices?: { delta?: { content?: string } }[];
                  };
                  const delta = parsed.choices?.[0]?.delta?.content;
                  if (typeof delta === "string" && delta.length > 0) {
                    controller.enqueue(delta);
                  }
                } catch {
                  // Skip malformed keep-alive fragments
                }
              }
            }
            controller.close();
          } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError") {
              controller.close();
              return;
            }
            controller.error(
              new LLMProviderError(`${label} oqimi uzilib qoldi.`, 502, "UPSTREAM_ERROR")
            );
          } finally {
            reader.releaseLock();
          }
        },
        cancel() {
          void reader.cancel();
        },
      });
    },

    async completeText(req, creds) {
      const response = await requestUpstream(req, creds, false);
      const data = (await response.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const text = data.choices?.[0]?.message?.content;
      if (typeof text !== "string" || !text.trim()) {
        throw new LLMProviderError(`${label} bo'sh javob qaytardi.`, 502, "UPSTREAM_ERROR");
      }
      return text;
    },
  };
}

function toGeminiPayload(messages: NormalizedMessage[], temperature?: number, maxTokens?: number) {
  const systemParts = messages
    .filter((m) => m.role === "system")
    .map((m) => ({ text: m.content }));

  const contents = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

  // Gemini requires at least one content turn
  if (contents.length === 0) {
    contents.push({ role: "user", parts: [{ text: "Hello" }] });
  }

  return {
    ...(systemParts.length > 0 ? { systemInstruction: { parts: systemParts } } : {}),
    contents,
    generationConfig: {
      temperature: temperature ?? 0.75,
      maxOutputTokens: maxTokens ?? 600,
    },
  };
}

const geminiAdapter: LLMProviderAdapter = {
  id: "gemini",
  label: "Google Gemini",

  async streamChat(req, creds) {
    if (!creds.apiKey) {
      throw new LLMProviderError("GEMINI_API_KEY sozlanmagan.", 401, "INVALID_KEY");
    }
    const model = encodeURIComponent(req.model);
    const endpoint = `${creds.baseUrl.replace(/\/+$/, "")}/models/${model}:streamGenerateContent?alt=sse`;

    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": creds.apiKey,
        },
        signal: req.signal,
        body: JSON.stringify(toGeminiPayload(req.messages, req.temperature, req.maxTokens)),
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        throw new LLMProviderError(
          "Google Gemini javobi kutish vaqtidan oshib ketdi. Qayta urinib ko'ring.",
          504,
          "TIMEOUT"
        );
      }
      throw new LLMProviderError(
        "Google Gemini serveriga ulanib bo'lmadi.",
        502,
        "UPSTREAM_ERROR"
      );
    }

    if (!response.ok) {
      const bodyText = await response.text().catch(() => "");
      throw mapUpstreamHttpError(response.status, bodyText, "Google Gemini");
    }
    if (!response.body) {
      throw new LLMProviderError("Google Gemini bo'sh oqim qaytardi.", 502, "UPSTREAM_ERROR");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    return new ReadableStream<string>({
      async start(controller) {
        let buffer = "";
        try {
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });

            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() ?? "";

            for (const rawLine of lines) {
              const line = rawLine.trim();
              if (!line.startsWith("data:")) continue;
              const payload = line.slice(5).trim();
              if (!payload) continue;
              try {
                const parsed = JSON.parse(payload) as {
                  candidates?: { content?: { parts?: { text?: string }[] } }[];
                };
                const parts = parsed.candidates?.[0]?.content?.parts ?? [];
                for (const part of parts) {
                  if (typeof part.text === "string" && part.text.length > 0) {
                    controller.enqueue(part.text);
                  }
                }
              } catch {
                // Skip non-JSON SSE lines
              }
            }
          }
          controller.close();
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") {
            controller.close();
            return;
          }
          controller.error(
            new LLMProviderError("Google Gemini oqimi uzilib qoldi.", 502, "UPSTREAM_ERROR")
          );
        } finally {
          reader.releaseLock();
        }
      },
      cancel() {
        void reader.cancel();
      },
    });
  },

  async completeText(req, creds) {
    if (!creds.apiKey) {
      throw new LLMProviderError("GEMINI_API_KEY sozlanmagan.", 401, "INVALID_KEY");
    }
    const model = encodeURIComponent(req.model);
    const endpoint = `${creds.baseUrl.replace(/\/+$/, "")}/models/${model}:generateContent`;

    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": creds.apiKey,
        },
        signal: req.signal,
        body: JSON.stringify(toGeminiPayload(req.messages, req.temperature, req.maxTokens)),
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        throw new LLMProviderError(
          "Google Gemini javobi kutish vaqtidan oshib ketdi.",
          504,
          "TIMEOUT"
        );
      }
      throw new LLMProviderError("Google Gemini serveriga ulanib bo'lmadi.", 502, "UPSTREAM_ERROR");
    }

    if (!response.ok) {
      const bodyText = await response.text().catch(() => "");
      throw mapUpstreamHttpError(response.status, bodyText, "Google Gemini");
    }

    const data = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text =
      data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? "")
        .join("") ?? "";
    if (!text.trim()) {
      throw new LLMProviderError("Google Gemini bo'sh javob qaytardi.", 502, "UPSTREAM_ERROR");
    }
    return text;
  },
};

export const PROVIDER_ADAPTERS: Record<ProviderId, LLMProviderAdapter> = {
  groq: createOpenAICompatibleAdapter("groq", "Groq"),
  gemini: geminiAdapter,
  openrouter: createOpenAICompatibleAdapter("openrouter", "OpenRouter"),
  custom: createOpenAICompatibleAdapter("custom", "Custom OpenAI-API"),
};
