import { z } from "zod";
import { buildTutorSystemPrompt } from "@/lib/llm/prompts";
import { resolveProvider } from "@/lib/llm/registry";
import { LLMProviderError, type NormalizedMessage } from "@/lib/llm/types";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  frameUserTranscript,
  getClientIdentifier,
  isValidPayloadSize,
  MAX_HISTORY_MESSAGES,
  MAX_MESSAGE_CHARS,
  MAX_REQUEST_BYTES,
  MAX_TOPIC_SUMMARY_CHARS,
  sanitizeUserText,
} from "@/lib/security/sanitize";

const ChatRequestSchema = z.object({
  language: z.enum(["en", "ru"]),
  level: z.enum(["A1", "A2", "B1", "B2", "C1"]),
  mode: z.enum([
    "free_conversation",
    "everyday_life",
    "travel",
    "restaurant",
    "job_interview",
    "it_client_meeting",
    "friends",
    "ielts_speaking",
  ]),
  provider: z.enum(["groq", "gemini", "openrouter", "custom"]).optional().nullable(),
  model: z.string().max(120).optional().nullable(),
  previousTopicSummary: z.string().max(MAX_TOPIC_SUMMARY_CHARS).optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(MAX_MESSAGE_CHARS),
      })
    )
    .max(MAX_HISTORY_MESSAGES * 2),
  isStarter: z.boolean().optional(),
});

export async function POST(request: Request) {
  if (!isValidPayloadSize(request, MAX_REQUEST_BYTES)) {
    return Response.json(
      { error: "So'rov hajmi juda katta (maksimum 48 KB)." },
      { status: 413 }
    );
  }

  const rate = checkRateLimit(`chat:${getClientIdentifier(request)}`);
  if (!rate.allowed) {
    return Response.json(
      {
        error: `Juda tez-tez so'rov yuborildi. ${rate.retryAfterSec} soniyadan keyin qayta urinib ko'ring.`,
        code: "RATE_LIMIT",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSec),
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return Response.json({ error: "So'rovni o'qishda xato." }, { status: 400 });
  }
  if (rawText.length > MAX_REQUEST_BYTES) {
    return Response.json(
      { error: "So'rov hajmi ruxsat etilgan chegaradan oshdi." },
      { status: 413 }
    );
  }

  let jsonBody: unknown;
  try {
    jsonBody = JSON.parse(rawText);
  } catch {
    return Response.json({ error: "JSON formati noto'g'ri." }, { status: 400 });
  }

  const parsed = ChatRequestSchema.safeParse(jsonBody);
  if (!parsed.success) {
    return Response.json(
      { error: "So'rov ma'lumotlari noto'g'ri yoki bo'sh." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const boundedHistory = data.messages.slice(-MAX_HISTORY_MESSAGES);

  const systemPrompt = buildTutorSystemPrompt({
    language: data.language,
    level: data.level,
    mode: data.mode,
    previousTopicSummary: data.previousTopicSummary
      ? sanitizeUserText(data.previousTopicSummary, MAX_TOPIC_SUMMARY_CHARS)
      : undefined,
  });

  const normalizedMessages: NormalizedMessage[] = [
    { role: "system", content: systemPrompt },
  ];

  if (data.isStarter || boundedHistory.length === 0) {
    normalizedMessages.push({
      role: "user",
      content:
        data.language === "ru"
          ? "Привет! Начни наш разговор естественно, в соответствии с выбранным режимом и уровнем."
          : "Hi! Please open our conversation naturally according to the chosen mode and level.",
    });
  } else {
    for (const msg of boundedHistory) {
      normalizedMessages.push({
        role: msg.role,
        content:
          msg.role === "user"
            ? frameUserTranscript(msg.content)
            : sanitizeUserText(msg.content, MAX_MESSAGE_CHARS),
      });
    }
  }

  const abortController = new AbortController();
  const timeout = setTimeout(() => abortController.abort(), 30_000);
  request.signal.addEventListener("abort", () => abortController.abort(), {
    once: true,
  });

  try {
    const resolved = resolveProvider(data.provider, data.model);
    const textStream = await resolved.adapter.streamChat(
      {
        model: resolved.model,
        messages: normalizedMessages,
        temperature: 0.78,
        maxTokens: 320,
        signal: abortController.signal,
      },
      resolved.creds
    );

    const encoder = new TextEncoder();
    const sseStream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (payload: Record<string, unknown>) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        };

        send({
          type: "meta",
          provider: resolved.id,
          providerLabel: resolved.adapter.label,
          model: resolved.model,
        });

        const reader = textStream.getReader();
        try {
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            if (value) {
              send({ type: "delta", text: value });
            }
          }
          send({ type: "done" });
          controller.close();
        } catch (err) {
          const message =
            err instanceof LLMProviderError
              ? err.message
              : "Javob oqimi uzilib qoldi. Qayta urinib ko'ring.";
          send({ type: "error", error: message });
          controller.close();
        } finally {
          clearTimeout(timeout);
          reader.releaseLock();
        }
      },
      cancel() {
        clearTimeout(timeout);
        abortController.abort();
      },
    });

    return new Response(sseStream, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
        "X-RateLimit-Remaining": String(rate.remaining),
      },
    });
  } catch (error) {
    clearTimeout(timeout);
    if (error instanceof LLMProviderError) {
      return Response.json(
        { error: error.message, code: error.code },
        { status: error.status }
      );
    }
    return Response.json(
      { error: "AI javobini olishda kutilmagan xato yuz berdi." },
      { status: 500 }
    );
  }
}
