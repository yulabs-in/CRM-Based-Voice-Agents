import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { findVoice, PREVIEW_TEXT } from "@/lib/voices";

// Short, per-user throttle so the preview button cannot run up the Sarvam TTS bill (billed per 1,000 characters).
const recent = new Map<string, number[]>();
const MAX_PER_MINUTE = 12;

function throttled(userId: string): boolean {
  const now = Date.now();
  const hits = (recent.get(userId) ?? []).filter((time) => now - time < 60_000);
  if (hits.length >= MAX_PER_MINUTE) {
    recent.set(userId, hits);
    return true;
  }
  hits.push(now);
  recent.set(userId, hits);
  return false;
}

/** Synthesises a short sample with Sarvam Bulbul and returns it as a base64 MP3 for an <audio> element. */
export const previewVoice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        voiceId: z.string().min(2).max(80),
        languageCode: z.string().regex(/^[a-z]{2}-IN$/),
        text: z.string().trim().max(240).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const voice = findVoice(data.voiceId);
    if (!voice) throw new Error("Unknown voice");
    if (!voice.languages.includes(data.languageCode))
      throw new Error("That voice does not support this language");

    // Already generated once? Serve the stored file: instant, free, and CDN-cached for every user.
    const { supabaseAdmin } = await import("@/lib/supabase-admin.server");
    const bucket = supabaseAdmin.storage.from("voice-previews");
    const path = `${voice.model.replace(":", "-")}/${data.languageCode}/${voice.id}.mp3`;
    const publicUrl = bucket.getPublicUrl(path).data.publicUrl;
    const stored = await fetch(publicUrl, { method: "HEAD" }).catch(() => null);
    if (stored?.ok) return { url: publicUrl, cached: true };

    if (throttled(context.userId))
      throw new Error("Too many previews. Wait a moment and try again.");
    const key =
      process.env["SARVAM_PLATFORM_API_KEY"]?.trim() || process.env["SARVAM_API_KEY"]?.trim();
    if (!key) throw new Error("Voice previews need SARVAM_PLATFORM_API_KEY on the server.");

    const text = PREVIEW_TEXT[data.languageCode] || PREVIEW_TEXT["en-IN"]!;
    let response: Response;
    try {
      response = await fetch("https://api.sarvam.ai/text-to-speech", {
        method: "POST",
        headers: { "Content-Type": "application/json", "api-subscription-key": key },
        body: JSON.stringify({
          text,
          target_language_code: data.languageCode,
          language_code: data.languageCode,
          speaker: voice.id,
          model: voice.model,
          output_audio_codec: "mp3",
          speech_sample_rate: 24000,
        }),
      });
    } catch {
      throw new Error("Could not reach Sarvam. Try again.");
    }
    const body = (await response.json().catch(() => null)) as {
      audios?: string[];
      error?: { message?: string };
      message?: string;
    } | null;
    if (!response.ok || !body?.audios?.[0]) {
      throw new Error(
        body?.error?.message ??
          body?.message ??
          `Sarvam could not generate this preview (HTTP ${response.status})`,
      );
    }
    const audioBase64 = body.audios[0];
    const upload = await bucket.upload(path, Buffer.from(audioBase64, "base64"), {
      contentType: "audio/mpeg",
      cacheControl: "31536000",
      upsert: true,
    });
    // If storage is unavailable, still play the sample (as an inline data URL) rather than failing.
    return {
      url: upload.error ? `data:audio/mpeg;base64,${audioBase64}` : publicUrl,
      cached: false,
    };
  });
