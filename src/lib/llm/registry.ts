import { PROVIDER_PRESETS } from "@/lib/constants";
import { PROVIDER_ADAPTERS } from "@/lib/llm/providers";
import {
  LLMProviderError,
  type LLMProviderAdapter,
  type ProviderCredentials,
} from "@/lib/llm/types";
import { getConfiguredRateLimit } from "@/lib/security/rate-limit";
import { sanitizeModelId } from "@/lib/security/sanitize";
import type {
  ProviderId,
  ServerConfigResponse,
  ServerProviderStatus,
} from "@/types/tutor";

function getEnvValue(name: string): string | undefined {
  const val = process.env[name]?.trim();
  return val && val.length > 0 ? val : undefined;
}

function getProviderCredentials(id: ProviderId): ProviderCredentials | null {
  switch (id) {
    case "groq": {
      const apiKey = getEnvValue("GROQ_API_KEY");
      if (!apiKey) return null;
      return { apiKey, baseUrl: "https://api.groq.com/openai/v1" };
    }
    case "gemini": {
      const apiKey = getEnvValue("GEMINI_API_KEY");
      if (!apiKey) return null;
      return { apiKey, baseUrl: "https://generativelanguage.googleapis.com/v1beta" };
    }
    case "openrouter": {
      const apiKey = getEnvValue("OPENROUTER_API_KEY");
      if (!apiKey) return null;
      return { apiKey, baseUrl: "https://openrouter.ai/api/v1" };
    }
    case "custom": {
      const baseUrl = getEnvValue("CUSTOM_LLM_BASE_URL");
      if (!baseUrl) return null;
      if (!/^https?:\/\//i.test(baseUrl)) return null;
      return { apiKey: getEnvValue("CUSTOM_LLM_API_KEY"), baseUrl };
    }
  }
}

function getDefaultModelForProvider(id: ProviderId): string {
  if (id === "custom") {
    return getEnvValue("CUSTOM_LLM_MODEL") ?? "llama3.2";
  }
  const preset = PROVIDER_PRESETS.find((p) => p.id === id);
  return preset?.defaultModel ?? "openai/gpt-oss-120b";
}

export function getServerConfigStatus(): ServerConfigResponse {
  const envProvider = getEnvValue("LLM_PROVIDER") as ProviderId | undefined;
  const envModel = sanitizeModelId(getEnvValue("LLM_MODEL"));

  const providers: ServerProviderStatus[] = PROVIDER_PRESETS.map((preset) => {
    const creds = getProviderCredentials(preset.id);
    const defaultModel = getDefaultModelForProvider(preset.id);
    const models =
      preset.id === "custom"
        ? [{ id: defaultModel, label: defaultModel, noteUz: "CUSTOM_LLM_MODEL" }]
        : preset.models;
    return {
      id: preset.id,
      label: preset.label,
      configured: Boolean(creds),
      defaultModel,
      models,
    };
  });

  let activeProvider: ProviderId | null = null;
  if (envProvider && providers.some((p) => p.id === envProvider && p.configured)) {
    activeProvider = envProvider;
  } else {
    activeProvider = providers.find((p) => p.configured)?.id ?? null;
  }

  const activeModel = activeProvider
    ? envModel ?? getDefaultModelForProvider(activeProvider)
    : null;

  return {
    hasAnyProvider: activeProvider !== null,
    activeProvider,
    activeModel,
    providers,
    rateLimitPerMinute: getConfiguredRateLimit(),
  };
}

export function resolveProvider(
  requestedProvider?: ProviderId | null,
  requestedModel?: string | null
): {
  id: ProviderId;
  adapter: LLMProviderAdapter;
  creds: ProviderCredentials;
  model: string;
} {
  const status = getServerConfigStatus();
  if (!status.hasAnyProvider || !status.activeProvider) {
    throw new LLMProviderError(
      "Serverda AI provayder API kaliti sozlanmagan. `.env.local` fayliga GROQ_API_KEY, GEMINI_API_KEY yoki OPENROUTER_API_KEY qo'shing.",
      503,
      "NO_PROVIDER"
    );
  }

  let selectedId: ProviderId = status.activeProvider;
  if (requestedProvider) {
    const credsCheck = getProviderCredentials(requestedProvider);
    if (credsCheck) {
      selectedId = requestedProvider;
    }
  }

  const creds = getProviderCredentials(selectedId);
  if (!creds) {
    throw new LLMProviderError(
      "Tanlangan AI provayder serverda sozlanmagan.",
      503,
      "NO_PROVIDER"
    );
  }

  const safeRequestedModel = sanitizeModelId(requestedModel);
  const envModel = sanitizeModelId(getEnvValue("LLM_MODEL"));
  const model =
    safeRequestedModel ??
    (selectedId === status.activeProvider && envModel
      ? envModel
      : getDefaultModelForProvider(selectedId));

  return {
    id: selectedId,
    adapter: PROVIDER_ADAPTERS[selectedId],
    creds,
    model,
  };
}
