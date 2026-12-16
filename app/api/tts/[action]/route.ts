import { GoogleGenAI, type GenerateContentResponse } from "@google/genai";
import { NextResponse } from "next/server";
import { CURATED_VOICES, SUPPORTED_LANGUAGES } from "@/components/voxai/data/voices";
import type { VoiceProfile } from "@/components/voxai/types/vox";

export const runtime = "nodejs";
export const maxDuration = 60;

type GeminiVoice = "Puck" | "Charon" | "Kore" | "Fenrir" | "Zephyr";
const validVoices: GeminiVoice[] = ["Puck", "Charon", "Kore", "Fenrir", "Zephyr"];

function jsonError(message: string, status = 500) {
  return NextResponse.json({ error: message }, { status });
}

function audioWav(pcm: Buffer, sampleRate = 24000) {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

function resolveVoice(id: string, custom?: VoiceProfile): VoiceProfile {
  if (custom?.id === id) return { ...custom, geminiVoice: validVoices.includes(custom.geminiVoice) ? custom.geminiVoice : "Kore" };
  return CURATED_VOICES.find((voice) => voice.id === id) ?? CURATED_VOICES[0];
}

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("VoxAI needs GEMINI_API_KEY configured on the server.");
  return new GoogleGenAI({ apiKey });
}

function getAudio(response: GenerateContentResponse) {
  const data = response.candidates?.[0]?.content?.parts?.find((part) => part.inlineData?.data)?.inlineData?.data;
  if (!data) throw new Error("The speech model did not return audio data.");
  return audioWav(Buffer.from(data, "base64"));
}

function audioJson(wav: Buffer) {
  const pcmBytes = Math.max(0, wav.length - 44);
  return NextResponse.json({
    audioBase64: wav.toString("base64"),
    mimeType: "audio/wav",
    durationSeconds: pcmBytes / (24000 * 2),
    byteLength: wav.length,
    provider: "gemini",
  });
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    providers: { gemini: Boolean(process.env.GEMINI_API_KEY), elevenlabs: Boolean(process.env.ELEVENLABS_API_KEY) },
    ffmpeg: false,
  });
}

export async function POST(request: Request, context: { params: Promise<{ action: string }> }) {
  const { action } = await context.params;
  try {
    const body = await request.json();

    if (action === "enhance") {
      const text = typeof body.text === "string" ? body.text.trim() : "";
      if (!text) return jsonError("Enter text to enhance.", 400);
      if (text.length > 15000) return jsonError("Text is too long to enhance in one pass.", 400);
      const response = await getClient().models.generateContent({
        model: "gemini-2.5-flash",
        contents: text,
        config: { systemInstruction: "You are a speech script copyeditor. Improve punctuation and paragraph spacing for spoken delivery while preserving facts and meaning. Return only the edited text." },
      });
      return NextResponse.json({ enhancedText: (response.text ?? "").trim() });
    }

    if (action === "preview" || action === "generate") {
      const isPreview = action === "preview";
      const text = isPreview ? "" : (typeof body.text === "string" ? body.text.trim() : "");
      if (!isPreview && !text) return jsonError("Please enter some text before generating speech.", 400);
      if (text.length > 15000) return jsonError("Text exceeds the 15,000 character limit.", 400);
      const voice = resolveVoice(String(body.voiceId ?? "aria-us"), body.customVoice);
      const language = String(body.language ?? "English (US)");
      const languageInfo = SUPPORTED_LANGUAGES.find((item) => item.label === language);
      const sourceText = isPreview ? (voice.language === language || !languageInfo ? voice.sampleLine : languageInfo.nativeGreeting) : text;
      const style = String(body.style ?? "Natural");
      const emotion = String(body.emotion ?? "Neutral");
      if (voice.isCloned && voice.elevenLabsVoiceId && process.env.ELEVENLABS_API_KEY) {
        const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice.elevenLabsVoiceId)}?output_format=pcm_24000`, {
          method: "POST",
          headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY, "Content-Type": "application/json" },
          body: JSON.stringify({
            text: sourceText,
            model_id: "eleven_multilingual_v2",
            voice_settings: {
              stability: body.stability === "Low" ? 0.25 : body.stability === "High" ? 0.85 : 0.5,
              similarity_boost: Math.min(1, Math.max(0, Number(body.similarity ?? 75) / 100)),
              speed: Math.min(2, Math.max(0.5, Number(body.speed ?? 1))),
            },
          }),
        });
        if (!response.ok) return jsonError(`ElevenLabs speech generation failed (${response.status}).`, 502);
        return audioJson(audioWav(Buffer.from(await response.arrayBuffer())));
      }
      const directive = `${voice.stylePrompt} Speak fluently in ${language}. Deliver with a ${style.toLowerCase()} style and ${emotion.toLowerCase()} emotion.`;
      const response = await getClient().models.generateContent({
        model: "gemini-3.8-flash-lite-tts",
        contents: [{ role: "user", parts: [{ text: sourceText, speechMetadata: { style: directive } }] }],
        config: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: validVoices.includes(voice.geminiVoice) ? voice.geminiVoice : "Kore" } } } },
      });
      return audioJson(getAudio(response));
    }

    if (action === "multi-speaker") {
      const lines: Array<{ speaker?: string; text: string }> = Array.isArray(body.lines)
        ? body.lines.filter((line: { speaker?: string; text?: unknown }) => line && typeof line.text === "string" && line.text.trim()).map((line: { speaker?: string; text: string }) => line)
        : [];
      if (!lines.length) return jsonError("Add at least one dialogue line to generate conversation audio.", 400);
      if (lines.length > 40) return jsonError("A dialogue can contain up to 40 lines.", 400);
      const speaker1 = resolveVoice(String(body.speaker1VoiceId ?? "liam-us"), body.speaker1Custom);
      const speaker2 = resolveVoice(String(body.speaker2VoiceId ?? "aria-us"), body.speaker2Custom);
      const name1 = String(body.speaker1Name || "Alex").trim().slice(0, 40) || "Alex";
      const name2 = String(body.speaker2Name || "Sam").trim().slice(0, 40) || "Sam";
      const response = await getClient().models.generateContent({
        model: "gemini-3.8-flash-tts",
        contents: [{ role: "user", parts: lines.map((line) => {
          const first = line.speaker === "Speaker 1";
          return { text: `${first ? name1 : name2}: ${line.text.trim()}`, speechMetadata: { speaker: first ? name1 : name2, style: `${first ? speaker1.stylePrompt : speaker2.stylePrompt} Speak naturally in ${String(body.language ?? "English (US)")}.` } };
        }) }],
        config: { responseModalities: ["AUDIO"], speechConfig: { multiSpeakerVoiceConfig: { speakerVoiceConfigs: [
          { speaker: name1, voiceConfig: { prebuiltVoiceConfig: { voiceName: speaker1.geminiVoice } } },
          { speaker: name2, voiceConfig: { prebuiltVoiceConfig: { voiceName: speaker2.geminiVoice } } },
        ] } } },
      });
      return audioJson(getAudio(response));
    }

    if (action === "convert") {
      if (body.format === "wav" && typeof body.audioBase64 === "string" && body.audioBase64.length > 60 && body.startTime === undefined) {
        return new NextResponse(Buffer.from(body.audioBase64, "base64"), { headers: { "Content-Type": "audio/wav" } });
      }
      return jsonError("MP3 conversion and audio trimming require FFmpeg, which is not available in this deployment.", 501);
    }

    return jsonError("Unknown VoxAI action.", 404);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "VoxAI request failed.");
  }
}
