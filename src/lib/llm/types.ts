import type { ProviderId } from "@/types/tutor";

export interface NormalizedMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface StreamCompletionRequest {
  messages: NormalizedMessage[];
  model: string;
  temperature?: number;
  maxTokens?: number;
  signal: AbortSignal;
}

export interface ProviderCredentials {
  apiKey?: string;
  baseUrl: string;
}

export interface LLMProviderAdapter {
  id: ProviderId;
  label: string;
  streamChat(
    req: StreamCompletionRequest,
    creds: ProviderCredentials
  ): Promise<ReadableStream<string>>;
  completeText(
    req: StreamCompletionRequest,
    creds: ProviderCredentials
  ): Promise<string>;
}

export class LLMProviderError extends Error {
  public readonly status: number;
  public readonly code:
    | "NO_PROVIDER"
    | "INVALID_KEY"
    | "RATE_LIMIT"
    | "MODEL_NOT_FOUND"
    | "TIMEOUT"
    | "UPSTREAM_ERROR"
    | "BAD_REQUEST";

  constructor(
    message: string,
    status = 502,
    code: LLMProviderError["code"] = "UPSTREAM_ERROR"
  ) {
    super(message);
    this.name = "LLMProviderError";
    this.status = status;
    this.code = code;
  }
}
