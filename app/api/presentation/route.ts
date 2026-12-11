export const runtime = "nodejs";
export const maxDuration = 300;

const PRESENTATION_PATH = /^\/app_data\/(?:[0-9a-f-]{36}|exports\/users\/[0-9a-f-]{36})\/[^/?#\\\x00-\x1f]+\.(pptx|pdf)$/i;
const TEMPLATES = new Set(["general", "modern", "executive", "standard"]);
const SLIDE_COUNTS = new Set([5, 10, 15, 20, 25]);
const ALLOWED_EXTENSIONS = new Set(["pdf", "docx", "pptx", "txt"]);
const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MAX_FILES = 5;
const MAX_TOTAL_BYTES = 50 * 1024 * 1024;

function config() {
  const base = process.env.PRESENTON_BASE_URL?.trim().replace(/\/+$/, "");
  const apiKey = process.env.PRESENTON_API_KEY?.trim();
  return { base, apiKey, publicBase: (process.env.PRESENTON_PUBLIC_URL?.trim() || base || "").replace(/\/+$/, "") };
}

function allowedOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try { return new URL(origin).host === new URL(req.url).host; } catch { return false; }
}

function fail(message: string, status: number) {
  return Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  if (!allowedOrigin(req)) return fail("Cross-site requests are not allowed.", 403);
  const { base, apiKey, publicBase } = config();
  if (!base || !apiKey) return fail("Presentation generation is not configured yet. Add PRESENTON_BASE_URL and PRESENTON_API_KEY to the site environment.", 503);

  const contentLength = Number(req.headers.get("content-length") || 0);
  if (contentLength > MAX_TOTAL_BYTES + 1024 * 1024) return fail("The request is too large. Keep all reference files under 50 MB total.", 413);
  let form: FormData;
  try { form = await req.formData(); } catch { return fail("Invalid presentation request.", 400); }

  const stringField = (name: string, limit: number) => {
    const value = form.get(name);
    return typeof value === "string" ? value.trim().slice(0, limit) : "";
  };
  const topic = stringField("topic", 5000);
  const audience = stringField("audience", 4000);
  const purpose = stringField("purpose", 100);
  const slides = Number(stringField("slides", 3));
  const template = stringField("template", 50);
  const tone = stringField("tone", 50);
  const language = stringField("language", 60);
  const ratio = stringField("ratio", 10);
  const format = stringField("format", 10);
  if (!SLIDE_COUNTS.has(slides)) return fail("Choose 5, 10, 15, 20 or 25 slides.", 400);
  if (!TEMPLATES.has(template)) return fail("Choose a valid Presenton design theme.", 400);
  if (!["professional", "educational", "casual", "sales_pitch", "funny"].includes(tone)) return fail("Choose a valid tone.", 400);
  if (!/^[a-zA-Z\s-]{2,60}$/.test(language)) return fail("Choose a valid presentation language.", 400);
  if (!["16:9", "4:3"].includes(ratio) || !["pptx", "pdf"].includes(format)) return fail("Choose a valid slide format and export type.", 400);

  const files = form.getAll("files").filter((entry): entry is File => entry instanceof File && entry.size > 0);
  if (!topic && files.length === 0) return fail("Add a topic or upload a reference file.", 400);
  if (files.length > MAX_FILES) return fail("Upload no more than 5 reference files.", 400);
  let totalBytes = 0;
  for (const file of files) {
    const extension = file.name.split(".").pop()?.toLowerCase() || "";
    totalBytes += file.size;
    if (!ALLOWED_EXTENSIONS.has(extension)) return fail(`“${file.name}” is not a supported file type.`, 400);
    if (file.size > MAX_FILE_BYTES) return fail(`“${file.name}” is larger than 20 MB.`, 413);
  }
  if (totalBytes > MAX_TOTAL_BYTES) return fail("Keep reference files under 50 MB total.", 413);

  try {
    const uploadedPaths: string[] = [];
    for (const file of files) {
      const upload = new FormData();
      upload.append("files", file, file.name);
      const uploadResponse = await fetch(`${base}/api/v1/ppt/files/upload`, {
        method: "POST", headers: { Authorization: `Bearer ${apiKey}` }, body: upload,
        signal: AbortSignal.timeout(60_000), cache: "no-store",
      });
      const uploaded = await uploadResponse.json().catch(() => ({}));
      if (!uploadResponse.ok) {
        const detail = typeof uploaded.detail === "string" ? uploaded.detail : "Presenton could not process an uploaded file.";
        return fail(detail.slice(0, 400), uploadResponse.status >= 500 ? 502 : uploadResponse.status);
      }
      const item = Array.isArray(uploaded) ? uploaded[0] : uploaded;
      const path = typeof item === "string" ? item : item?.path || item?.file_path || item?.url;
      if (typeof path !== "string" || !path.startsWith("/app_data/") || path.includes("..")) return fail("Presenton returned an unexpected upload response. Check the service version and file upload configuration.", 502);
      uploadedPaths.push(path);
    }

    const instructions = [
      `Presentation type: ${purpose}.`,
      `Audience: ${audience || "General audience"}.`,
      `Use a ${ratio} slide aspect ratio.`,
      "Create a complete narrative with a strong opening, varied content layouts, evidence-led visuals where useful, and a clear closing slide. Keep slide text concise and factually grounded in the prompt and attached references.",
    ].join(" ");
    const upstream = await fetch(`${base}/api/v1/ppt/presentation/generate`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
      content: topic, instructions, n_slides: slides, template, export_as: format,
        include_title_slide: true, tone, verbosity: "standard", language, files: uploadedPaths,
      }),
      signal: AbortSignal.timeout(280_000), cache: "no-store",
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const detail = typeof data.detail === "string" ? data.detail : typeof data.message === "string" ? data.message : "Presenton could not generate this deck.";
      return fail(detail.slice(0, 500), upstream.status >= 500 ? 502 : upstream.status);
    }
    if (typeof data.path !== "string" || !PRESENTATION_PATH.test(data.path) || data.path.includes("..") || typeof data.edit_path !== "string" || !/^\/presentation\?id=[0-9a-f-]{36}$/i.test(data.edit_path)) {
      return fail("Presenton returned an unexpected response. Check that the configured service is compatible with the Presenton API.", 502);
    }
    return Response.json({
      presentationUrl: `/api/presentation/download?path=${encodeURIComponent(data.path)}`,
      editUrl: new URL(data.edit_path, `${publicBase}/`).toString(),
      format,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return fail(timedOut ? "The deck took too long to generate. Try a shorter topic or fewer slides." : "Could not reach the Presenton service. Check its URL and availability.", timedOut ? 504 : 502);
  }
}

export async function GET(req: Request) {
  const { base, apiKey } = config();
  if (!base || !apiKey) return new Response("Presentation generation is not configured.", { status: 503 });
  const path = new URL(req.url).searchParams.get("path") ?? "";
  if (!PRESENTATION_PATH.test(path) || path.includes("..")) return new Response("Invalid presentation file path.", { status: 400 });
  try {
    const upstream = await fetch(`${base}${path}`, { headers: { Authorization: `Bearer ${apiKey}` }, signal: AbortSignal.timeout(60_000), cache: "no-store" });
    if (!upstream.ok || !upstream.body) return new Response("Could not retrieve the generated presentation.", { status: upstream.status || 502 });
    return new Response(upstream.body, { headers: {
      "Content-Type": upstream.headers.get("content-type") ?? "application/octet-stream",
      "Content-Disposition": upstream.headers.get("content-disposition") ?? `attachment; filename="presentation.${path.toLowerCase().endsWith(".pdf") ? "pdf" : "pptx"}"`,
      "Cache-Control": "private, no-store",
    } });
  } catch { return new Response("Could not reach the Presenton service.", { status: 502 }); }
}
