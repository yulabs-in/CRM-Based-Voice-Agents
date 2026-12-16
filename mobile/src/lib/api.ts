import { supabase } from "./supabase";
import { API_BASE_URL, VOICE_PREVIEWS_PUBLIC_URL } from "./config";
import { findVoice } from "./voices";

async function cachedVoicePreviewUrl(voiceId: string, languageCode: string): Promise<string | null> {
  const voice = findVoice(voiceId);
  if (!voice) return null;
  const path = `${voice.model.replace(":", "-")}/${languageCode}/${voice.id}.mp3`;
  const url = `${VOICE_PREVIEWS_PUBLIC_URL}/${path}`;
  const probe = await fetch(url, { method: "HEAD" }).catch(() => null);
  return probe?.ok ? url : null;
}

export async function callMobileBridge<T = unknown>(
  action: string,
  payload: Record<string, unknown>,
): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Please sign in again to continue.");

  try {
    const res = await fetch(`${API_BASE_URL}/api/mobile/bridge`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action, payload }),
    });

    const body = (await res.json().catch(() => null)) as { error?: string; data?: T } | null;
    if (!res.ok) {
      if (action === "preview_voice") {
        const cached = await cachedVoicePreviewUrl(
          String(payload.voiceId ?? ""),
          String(payload.languageCode ?? "en-IN"),
        );
        if (cached) return { url: cached, cached: true } as T;
      }
      throw new Error(body?.error || `Request failed (${res.status})`);
    }
    return (body?.data ?? body) as T;
  } catch (err) {
    if (action === "preview_voice") {
      const cached = await cachedVoicePreviewUrl(
        String(payload.voiceId ?? ""),
        String(payload.languageCode ?? "en-IN"),
      );
      if (cached) return { url: cached, cached: true } as T;
    }
    throw err instanceof Error ? err : new Error("Service temporarily unavailable. Please try again.");
  }
}
