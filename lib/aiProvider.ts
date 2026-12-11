export interface AiProviderConfig {
  baseURL: string;
  model: string;
  apiKey: string;
  isLocalOllama: boolean;
  isFreeConfigured: boolean;
}

const DEFAULT_OLLAMA_BASE_URL = "http://localhost:11434/v1";
const DEFAULT_OLLAMA_MODEL = "llama3.2:3b";
const GROQ_BASE_URL = "https://api.groq.com/openai/v1";
const DEFAULT_GROQ_MODEL = "llama-3.3-70b-versatile";

function isLocalUrl(url: string): boolean {
  try {
    const { hostname } = new URL(url);
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
  } catch {
    return false;
  }
}

/**
 * Resolves the server's AI provider configuration.
 * Defaults to local Ollama (no API key or provider fees required) unless a
 * custom AI_BASE_URL or server-side cloud key is explicitly configured.
 */
export function resolveAiProvider(userKey?: string): AiProviderConfig {
  const envBaseUrl = process.env.AI_BASE_URL?.trim();
  const envModel = process.env.AI_MODEL?.trim();
  const envGroqKey = process.env.GROQ_API_KEY?.trim();
  const envAiKey = process.env.AI_API_KEY?.trim();
  const trimmedUserKey = userKey?.trim();

  // Explicit custom base URL (e.g. Ollama on another host, or a custom OpenAI-compatible server)
  if (envBaseUrl) {
    const local = isLocalUrl(envBaseUrl) || envAiKey === "ollama";
    const apiKey = envAiKey || envGroqKey || trimmedUserKey || (local ? "ollama" : "");
    return {
      baseURL: envBaseUrl,
      model: envModel || (local ? DEFAULT_OLLAMA_MODEL : DEFAULT_GROQ_MODEL),
      apiKey,
      isLocalOllama: local,
      isFreeConfigured: Boolean(apiKey),
    };
  }

  // Explicit server-side cloud key (e.g. Groq)
  const serverCloudKey = envGroqKey || (envAiKey && envAiKey !== "ollama" ? envAiKey : "");
  if (serverCloudKey) {
    return {
      baseURL: GROQ_BASE_URL,
      model: envModel || DEFAULT_GROQ_MODEL,
      apiKey: serverCloudKey,
      isLocalOllama: false,
      isFreeConfigured: true,
    };
  }

  // Optional BYOK when explicitly enabled (REQUIRE_USER_KEY=true)
  if (process.env.REQUIRE_USER_KEY === "true") {
    return {
      baseURL: GROQ_BASE_URL,
      model: envModel || DEFAULT_GROQ_MODEL,
      apiKey: trimmedUserKey || "",
      isLocalOllama: false,
      isFreeConfigured: false,
    };
  }

  // Default: free local Ollama (zero API key, zero per-token cost)
  return {
    baseURL: DEFAULT_OLLAMA_BASE_URL,
    model: envModel || DEFAULT_OLLAMA_MODEL,
    apiKey: "ollama",
    isLocalOllama: true,
    isFreeConfigured: true,
  };
}
