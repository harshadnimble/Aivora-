import OpenAI from "openai";
import { resolveAiProvider } from "@/lib/aiProvider";
import { getTool, type Tool } from "@/lib/tools";

export const runtime = "nodejs";
// Allow long generations (e.g. full blog posts / landing pages).
export const maxDuration = 60;

// Build the user message from whatever fields the tool defines.
function buildUserMessage(tool: Tool, inputs: Record<string, string>) {
  const lines: string[] = [tool.instruction, ""];
  for (const field of tool.fields) {
    const value = (inputs[field.name] ?? "").toString().trim();
    if (value) lines.push(`${field.label}: ${value}`);
  }
  return lines.join("\n");
}

function formatProviderError(
  err: unknown,
  provider: ReturnType<typeof resolveAiProvider>,
): { message: string; status: number } {
  if (err instanceof OpenAI.APIError) {
    const detail = (err.message || "").replace(/\s+/g, " ").trim().slice(0, 500);
    if (err.status === 401 || err.status === 403) {
      return {
        status: err.status,
        message: `Your API key was rejected (${err.status}). Open “API key” and check it’s correct and active. ${detail}`,
      };
    }
    if (err.status === 404 && provider.isLocalOllama) {
      return {
        status: 404,
        message: `Local model "${provider.model}" was not found in Ollama. Run "ollama pull ${provider.model}" in your terminal and try again.`,
      };
    }
    if (err.status === 429) {
      return {
        status: 429,
        message: `Rate limit hit (429). ${detail} — free-tier limit; wait a few seconds and try again.`,
      };
    }
    return {
      status: err.status || 502,
      message: `AI provider error (${err.status ?? "unknown"}). ${detail}`,
    };
  }

  const rawMessage = err instanceof Error ? err.message : "";
  if (
    provider.isLocalOllama &&
    (/ECONNREFUSED|fetch failed|Connection error/i.test(rawMessage) ||
      err instanceof OpenAI.APIConnectionError)
  ) {
    return {
      status: 503,
      message: `Local Ollama is not running at ${provider.baseURL}. Start it with "ollama serve" and ensure model "${provider.model}" is pulled.`,
    };
  }

  return {
    status: 502,
    message: "Something went wrong generating the response.",
  };
}

export async function POST(req: Request) {
  const provider = resolveAiProvider(req.headers.get("x-ai-key") ?? undefined);

  if (!provider.apiKey) {
    return Response.json(
      {
        error:
          "AI is not configured on this site yet. Add your own API key from the API key button, or configure local Ollama.",
      },
      { status: 401 },
    );
  }

  let body: { slug?: string; inputs?: Record<string, string> };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const tool = body.slug ? getTool(body.slug) : undefined;
  if (!tool) {
    return Response.json({ error: "Unknown tool." }, { status: 404 });
  }

  const inputs = body.inputs ?? {};

  // Require any field marked required.
  const missing = tool.fields
    .filter((f) => f.required && !(inputs[f.name] ?? "").toString().trim())
    .map((f) => f.label);
  if (missing.length) {
    return Response.json(
      { error: `Please fill in: ${missing.join(", ")}.` },
      { status: 400 },
    );
  }

  const client = new OpenAI({
    apiKey: provider.apiKey,
    baseURL: provider.baseURL,
  });

  let completion: AsyncIterable<OpenAI.Chat.Completions.ChatCompletionChunk>;
  try {
    completion = await client.chat.completions.create({
      model: provider.model,
      max_tokens: 4096,
      stream: true,
      messages: [
        { role: "system", content: tool.system },
        { role: "user", content: buildUserMessage(tool, inputs) },
      ],
    });
  } catch (err) {
    const formatted = formatProviderError(err, provider);
    return Response.json({ error: formatted.message }, { status: formatted.status });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of completion) {
          const delta = chunk.choices[0]?.delta?.content;
          if (delta) controller.enqueue(encoder.encode(delta));
        }
        controller.close();
      } catch (err) {
        const formatted = formatProviderError(err, provider);
        controller.enqueue(encoder.encode(`\n\n⚠️ ${formatted.message}`));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
