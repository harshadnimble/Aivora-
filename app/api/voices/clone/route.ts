import { NextResponse } from "next/server";
import { CURATED_VOICES, SUPPORTED_LANGUAGES } from "@/components/voxai/data/voices";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const language = String(body.language ?? "English (US)");
    const audioBase64 = typeof body.audioBase64 === "string" ? body.audioBase64 : "";
    const mimeType = typeof body.mimeType === "string" ? body.mimeType.split(";")[0] : "audio/webm";
    if (body.consent !== true) return NextResponse.json({ error: "Explicit voice-owner consent is required before cloning a voice." }, { status: 400 });
    if (!name || name.length > 40) return NextResponse.json({ error: "Provide a voice name (1–40 characters)." }, { status: 400 });
    if (audioBase64.length < 100 || audioBase64.length > 22_000_000) return NextResponse.json({ error: "Upload a valid voice sample under 15 MB." }, { status: 400 });

    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "Voice cloning requires ELEVENLABS_API_KEY to be configured on the server." }, { status: 503 });
    const sample = Buffer.from(audioBase64, "base64");
    const form = new FormData();
    form.append("name", name);
    form.append("description", "User-consented custom voice profile created in VoxAI");
    form.append("files", new Blob([sample], { type: mimeType }), `sample.${mimeType.includes("wav") ? "wav" : "webm"}`);
    const response = await fetch("https://api.elevenlabs.io/v1/voices/add", { method: "POST", headers: { "xi-api-key": apiKey }, body: form });
    if (!response.ok) {
      const message = await response.text();
      return NextResponse.json({ error: `ElevenLabs voice cloning failed (${response.status}): ${message.slice(0, 180)}` }, { status: 502 });
    }
    const result = await response.json() as { voice_id?: string };
    if (!result.voice_id) return NextResponse.json({ error: "ElevenLabs did not return a voice ID." }, { status: 502 });

    const base = CURATED_VOICES[0];
    const voice = {
      ...base,
      id: `cloned-${crypto.randomUUID().slice(0, 8)}`,
      name,
      language: language as typeof base.language,
      supportedLanguages: SUPPORTED_LANGUAGES.map((item) => item.label),
      description: "Custom voice profile created from your consented sample.",
      isCloned: true,
      elevenLabsVoiceId: result.voice_id,
    };
    return NextResponse.json({ voice });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Voice cloning failed." }, { status: 500 });
  }
}
