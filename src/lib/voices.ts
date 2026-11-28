import { VOICES, type Voice, type VoiceGender } from "@/lib/voices.generated";

export { VOICES };
export type { Voice, VoiceGender };

export const VOICE_LANGUAGES: { code: string; label: string }[] = [
  { code: "hi-IN", label: "Hindi" },
  { code: "en-IN", label: "English (India)" },
  { code: "ta-IN", label: "Tamil" },
  { code: "te-IN", label: "Telugu" },
  { code: "kn-IN", label: "Kannada" },
  { code: "ml-IN", label: "Malayalam" },
  { code: "mr-IN", label: "Marathi" },
  { code: "bn-IN", label: "Bengali" },
  { code: "gu-IN", label: "Gujarati" },
  { code: "pa-IN", label: "Punjabi" },
  { code: "od-IN", label: "Odia" },
];

export function languageLabel(code: string): string {
  return VOICE_LANGUAGES.find((lang) => lang.code === code)?.label ?? code;
}

export type VoiceFilter = {
  gender?: VoiceGender | "all";
  language?: string;
  query?: string;
  model?: Voice["model"] | "all";
};

export function filterVoices(voices: Voice[], filter: VoiceFilter): Voice[] {
  const query = filter.query?.trim().toLowerCase();
  return voices.filter((voice) => {
    if (filter.gender && filter.gender !== "all" && voice.gender !== filter.gender) return false;
    if (filter.language && filter.language !== "all" && !voice.languages.includes(filter.language))
      return false;
    if (filter.model && filter.model !== "all" && voice.model !== filter.model) return false;
    if (query && !`${voice.speaker} ${voice.id} ${voice.style}`.toLowerCase().includes(query))
      return false;
    return true;
  });
}

export function findVoice(id: string | null | undefined): Voice | undefined {
  return VOICES.find((voice) => voice.id === id);
}

/** Sample line for previews, in the chosen language. */
export const PREVIEW_TEXT: Record<string, string> = {
  "hi-IN": "नमस्ते, मैं आपकी वॉइस असिस्टेंट बोल रही हूँ। बताइए, मैं आपकी क्या मदद कर सकती हूँ?",
  "en-IN": "Hello, this is your AI voice assistant. How can I help you today?",
  "ta-IN": "வணக்கம், நான் உங்கள் குரல் உதவியாளர். நான் எப்படி உதவலாம்?",
  "te-IN": "నమస్కారం, నేను మీ వాయిస్ అసిస్టెంట్‌ని. నేను ఎలా సహాయం చేయగలను?",
  "kn-IN": "ನಮಸ್ಕಾರ, ನಾನು ನಿಮ್ಮ ಧ್ವನಿ ಸಹಾಯಕ. ನಾನು ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?",
  "ml-IN": "നമസ്കാരം, ഞാൻ നിങ്ങളുടെ വോയ്സ് അസിസ്റ്റന്റ് ആണ്. എങ്ങനെ സഹായിക്കാം?",
  "mr-IN": "नमस्कार, मी तुमची व्हॉइस असिस्टंट बोलत आहे. मी कशी मदत करू?",
  "bn-IN": "নমস্কার, আমি আপনার ভয়েস সহকারী। আমি কীভাবে সাহায্য করতে পারি?",
  "gu-IN": "નમસ્તે, હું તમારી વૉઇસ આસિસ્ટન્ટ છું. હું કેવી રીતે મદદ કરી શકું?",
  "pa-IN": "ਸਤ ਸ੍ਰੀ ਅਕਾਲ, ਮੈਂ ਤੁਹਾਡੀ ਵੌਇਸ ਅਸਿਸਟੈਂਟ ਹਾਂ। ਮੈਂ ਕਿਵੇਂ ਮਦਦ ਕਰ ਸਕਦੀ ਹਾਂ?",
  "od-IN": "ନମସ୍କାର, ମୁଁ ଆପଣଙ୍କ ଭଏସ୍ ଆସିଷ୍ଟାଣ୍ଟ। ମୁଁ କିପରି ସାହାଯ୍ୟ କରିପାରିବି?",
};
