import { z } from "zod";
import { resolveProvider } from "@/lib/llm/registry";
import { LLMProviderError } from "@/lib/llm/types";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getClientIdentifier, isValidPayloadSize } from "@/lib/security/sanitize";

const CheckSchema = z.object({
  provider: z.enum(["groq", "gemini", "openrouter", "custom"]).optional().nullable(),
  model: z.string().max(120).optional().nullable(),
});

export async function POST(request: Request) {
  if (!isValidPayloadSize(request, 4096)) {
    return Response.json(
      { ok: false, error: "So'rov hajmi juda katta." },
      { status: 413 }
    );
  }

  const rate = checkRateLimit(`check:${getClientIdentifier(request)}`, 10);
  if (!rate.allowed) {
    return Response.json(
      { ok: false, error: `Juda ko'p tekshiruv yuborildi. ${rate.retryAfterSec} soniyadan keyin urining.` },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = CheckSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { ok: false, error: "Noto'g'ri so'rov parametrlari." },
      { status: 400 }
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  const startedAt = Date.now();

  try {
    const resolved = resolveProvider(parsed.data.provider, parsed.data.model);
    const reply = await resolved.adapter.completeText(
      {
        model: resolved.model,
        messages: [
          { role: "system", content: "Reply with exactly: OK" },
          { role: "user", content: "ping" },
        ],
        temperature: 0,
        maxTokens: 16,
        signal: controller.signal,
      },
      resolved.creds
    );
    const latencyMs = Date.now() - startedAt;
    return Response.json({
      ok: true,
      provider: resolved.id,
      providerLabel: resolved.adapter.label,
      model: resolved.model,
      latencyMs,
      sample: reply.trim().slice(0, 40),
    });
  } catch (error) {
    if (error instanceof LLMProviderError) {
      return Response.json(
        { ok: false, code: error.code, error: error.message },
        { status: error.status }
      );
    }
    return Response.json(
      { ok: false, error: "Provayder bilan bog'lanishda kutilmagan xato." },
      { status: 500 }
    );
  } finally {
    clearTimeout(timeout);
  }
}
