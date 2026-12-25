import { z } from "zod";
import { TRANSCRIPT_ONLY_NOTICE_UZ } from "@/lib/constants";
import { buildFeedbackSystemPrompt } from "@/lib/llm/prompts";
import { resolveProvider } from "@/lib/llm/registry";
import { LLMProviderError } from "@/lib/llm/types";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  frameUserTranscript,
  getClientIdentifier,
  isValidPayloadSize,
  MAX_MESSAGE_CHARS,
  MAX_REQUEST_BYTES,
  sanitizeUserText,
} from "@/lib/security/sanitize";
import type { SessionFeedback } from "@/types/tutor";

const FeedbackRequestSchema = z.object({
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
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(MAX_MESSAGE_CHARS),
      })
    )
    .min(1)
    .max(40),
});

const FeedbackOutputSchema = z.object({
  overallSummaryUz: z.string().min(1),
  fluencyNoteUz: z.string().min(1),
  strengthsUz: z.array(z.string()).max(5).default([]),
  mistakes: z
    .array(
      z.object({
        original: z.string(),
        corrected: z.string(),
        explanationUz: z.string(),
      })
    )
    .max(6)
    .default([]),
  naturalAlternatives: z
    .array(
      z.object({
        basic: z.string(),
        natural: z.string(),
        contextUz: z.string(),
      })
    )
    .max(5)
    .default([]),
  vocabulary: z
    .array(
      z.object({
        term: z.string(),
        translationUz: z.string(),
        example: z.string(),
        language: z.enum(["en", "ru"]),
      })
    )
    .max(8)
    .default([]),
  nextGoalsUz: z.array(z.string()).max(4).default([]),
  transcriptOnlyNoticeUz: z.string().optional(),
});

function extractJsonObject(raw: string): string {
  const cleaned = raw.replace(/```json\s*/gi, "").replace(/```\s*/g, "").trim();
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return cleaned.slice(firstBrace, lastBrace + 1);
  }
  return cleaned;
}

export async function POST(request: Request) {
  if (!isValidPayloadSize(request, MAX_REQUEST_BYTES)) {
    return Response.json(
      { error: "Transkript hajmi juda katta." },
      { status: 413 }
    );
  }

  const rate = checkRateLimit(`feedback:${getClientIdentifier(request)}`, 8);
  if (!rate.allowed) {
    return Response.json(
      {
        error: `Tahlil so'rovi chekloviga yetildi. ${rate.retryAfterSec} soniyadan keyin urining.`,
      },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > MAX_REQUEST_BYTES) {
      return Response.json({ error: "Transkript hajmi juda katta." }, { status: 413 });
    }
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "JSON formati noto'g'ri." }, { status: 400 });
  }

  const parsed = FeedbackRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Tahlil uchun suhbat matni yetarli emas." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const userMessageCount = data.messages.filter((m) => m.role === "user").length;
  if (userMessageCount === 0) {
    return Response.json(
      { error: "Tahlil tuzish uchun kamida bitta siz yuborgan xabar kerak." },
      { status: 400 }
    );
  }

  const transcript = data.messages
    .slice(-30)
    .map((m, idx) => {
      const label = m.role === "user" ? "LEARNER" : "TUTOR";
      const safe =
        m.role === "user"
          ? frameUserTranscript(m.content)
          : sanitizeUserText(m.content, MAX_MESSAGE_CHARS);
      return `[${idx + 1}] ${label}: ${safe}`;
    })
    .join("\n");

  const systemPrompt = buildFeedbackSystemPrompt({
    language: data.language,
    level: data.level,
    mode: data.mode,
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 35_000);

  try {
    const resolved = resolveProvider(data.provider, data.model);
    const rawOutput = await resolved.adapter.completeText(
      {
        model: resolved.model,
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: `Review this conversation transcript and return the JSON report:\n\n${transcript}`,
          },
        ],
        temperature: 0.3,
        maxTokens: 1200,
        signal: controller.signal,
      },
      resolved.creds
    );

    const jsonStr = extractJsonObject(rawOutput);
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(jsonStr);
    } catch {
      return Response.json(
        { error: "AI tahlil JSON formatida qaytarmadi. Qayta urinib ko'ring." },
        { status: 502 }
      );
    }

    const validated = FeedbackOutputSchema.safeParse(parsedJson);
    if (!validated.success) {
      return Response.json(
        { error: "AI tahlil strukturasi to'liq emas. Qayta urinib ko'ring." },
        { status: 502 }
      );
    }

    const feedback: SessionFeedback = {
      generatedAt: new Date().toISOString(),
      overallSummaryUz: validated.data.overallSummaryUz,
      fluencyNoteUz: validated.data.fluencyNoteUz,
      strengthsUz: validated.data.strengthsUz,
      mistakes: validated.data.mistakes,
      naturalAlternatives: validated.data.naturalAlternatives,
      vocabulary: validated.data.vocabulary.map((v) => ({
        ...v,
        language: data.language,
      })),
      nextGoalsUz: validated.data.nextGoalsUz,
      transcriptOnlyNoticeUz: TRANSCRIPT_ONLY_NOTICE_UZ,
    };

    return Response.json({
      feedback,
      provider: resolved.id,
      model: resolved.model,
    });
  } catch (error) {
    if (error instanceof LLMProviderError) {
      return Response.json(
        { error: error.message, code: error.code },
        { status: error.status }
      );
    }
    return Response.json(
      { error: "Suhbat tahlilini yaratishda xato yuz berdi." },
      { status: 500 }
    );
  } finally {
    clearTimeout(timeout);
  }
}
