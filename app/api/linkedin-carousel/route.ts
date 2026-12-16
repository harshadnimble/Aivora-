import OpenAI from "openai";
import { resolveAiProvider } from "@/lib/aiProvider";

export const runtime = "nodejs";
export const maxDuration = 60;

function fail(error: string, status: number) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== new URL(req.url).host) return fail("Cross-site requests are not allowed.", 403);
    } catch { return fail("Invalid request origin.", 403); }
  }
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return fail("Invalid request body.", 400); }
  const prompt = typeof body.prompt === "string" ? body.prompt.trim().slice(0, 12000) : "";
  if (!prompt) return fail("Add some post text or an idea first.", 400);
  const provider = resolveAiProvider(req.headers.get("x-ai-key") ?? undefined);
  if (!provider.apiKey) return fail("Add your AI key using the API key button, then try again.", 401);
  const tone = typeof body.tone === "string" ? body.tone.slice(0, 60) : "professional";
  const count = Math.max(4, Math.min(10, Number(body.numSlides) || 6));
  const template = typeof body.templateStyle === "string" ? body.templateStyle.slice(0, 300) : "Auto-select best mix";
  const user = typeof body.userName === "string" ? body.userName.slice(0, 100) : "";
  const company = typeof body.companyName === "string" ? body.companyName.slice(0, 100) : "";
  const custom = typeof body.customInstructions === "string" ? body.customInstructions.slice(0, 1000) : "";
  const client = new OpenAI({ apiKey: provider.apiKey, baseURL: provider.baseURL });
  try {
    const completion = await client.chat.completions.create({
      model: provider.model, max_tokens: 3500, response_format: { type: "json_object" },
      messages: [
        { role: "system", content: `You are an expert LinkedIn carousel writer. Return only valid JSON with shape {"theme":"short topic tag","slides":[...]}. Create exactly ${count} slides. First slide type cover, last cta; intermediate slides vary between bullets, comparison, quote, and stat. Keep wording concise and engaging. Valid types: cover, bullets, comparison, quote, stat, cta. Each slide has type, tag, title; optional subtitle, footerNote, step, bullets (string array), comparisonLeftTitle, comparisonLeftItems (string array), comparisonRightTitle, comparisonRightItems (string array), statNumber, statLabel, quoteContent, quoteAuthor. Tone: ${tone}. Template preference: ${template}. Creator: ${user || "not specified"}. Company: ${company || "not specified"}. Custom instructions: ${custom || "none"}.` },
        { role: "user", content: `Create a carousel from this source content:\n${prompt}` },
      ],
    });
    const text = completion.choices[0]?.message?.content;
    if (!text) return fail("The AI returned an empty response. Please try again.", 502);
    try { return Response.json(JSON.parse(text), { headers: { "Cache-Control": "no-store" } }); }
    catch { return fail("The AI returned an invalid slide response. Please try again.", 502); }
  } catch (err) {
    const message = err instanceof Error ? err.message.replace(/\s+/g, " ").slice(0, 350) : "AI request failed.";
    return fail(`Could not generate the carousel. ${message}`, 502);
  }
}
