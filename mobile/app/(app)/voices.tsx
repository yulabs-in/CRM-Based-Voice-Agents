import { useResponsiveLayout } from "@/theme/responsive";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useAudioPlayer } from "expo-audio";
import { Pause, Play } from "lucide-react-native";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";
import {
  AppScreen,
  Card,
  InputField,
  ScreenHeader,
  StatusBadge,
  triggerHaptic,
} from "@/components/ui/Primitives";
import { VoiceOrb, type OrbTone } from "@/components/ui/VoiceOrb";
import { VOICES, VOICE_LANGUAGES, filterVoices, type VoiceGender } from "@/lib/voices";
import { callMobileBridge } from "@/lib/api";

const TONES: OrbTone[] = ["orange", "violet", "teal", "blue"];

export default function VoicesScreen() {
  const { isTablet, gridItemPercent } = useResponsiveLayout();
  const [language, setLanguage] = useState("hi-IN");
  const [gender, setGender] = useState<VoiceGender | "all">("all");
  const [query, setQuery] = useState("");
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const player = useAudioPlayer(audioUri ? { uri: audioUri } : null);
  const list = filterVoices(VOICES, { language, gender, query }).slice(0, 40);

  async function togglePreview(voiceId: string) {
    setError(null);
    triggerHaptic();
    if (playingId === voiceId) {
      player.pause();
      setPlayingId(null);
      return;
    }
    try {
      setPlayingId(voiceId);
      const res = await callMobileBridge<{ url: string }>("preview_voice", {
        voiceId,
        languageCode: language,
      });
      setAudioUri(res.url);
      setTimeout(() => player.play(), 120);
    } catch (e) {
      setPlayingId(null);
      setError(e instanceof Error ? e.message : "Could not load voice sample");
    }
  }

  return (
    <AppScreen>
      <ScreenHeader
        title="Voice Library"
        subtitle={`${VOICES.length} Sarvam voices across 11 Indian languages.`}
        showBack
      />

      <InputField placeholder="Search speaker or style…" value={query} onChangeText={setQuery} />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 6 }}
      >
        {VOICE_LANGUAGES.map((lang) => {
          const active = language === lang.code;
          return (
            <Pressable
              key={lang.code}
              onPress={() => setLanguage(lang.code)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && { color: COLORS.primaryForeground }]}>
                {lang.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.genderRow}>
        {(["all", "female", "male"] as const).map((g) => (
          <Pressable
            key={g}
            onPress={() => setGender(g)}
            style={[styles.chip, gender === g && styles.chipActive]}
          >
            <Text style={[styles.chipText, gender === g && { color: COLORS.primaryForeground }]}>
              {g === "all" ? "All genders" : g}
            </Text>
          </Pressable>
        ))}
      </View>

      {error ? <Text style={styles.errText}>{error}</Text> : null}

      <View style={isTablet ? styles.gridRow : styles.stack}>
        {list.map((v, idx) => {
          const playing = playingId === v.id;
          return (
            <Card
              key={v.id}
              style={[styles.voiceCard, isTablet && { width: gridItemPercent(2, 10) }]}
            >
              <VoiceOrb tone={TONES[idx % TONES.length]!} size={38} pulse={playing} />
              <View style={{ flex: 1 }}>
                <Text style={styles.voiceName}>{v.speaker}</Text>
                <Text style={styles.voiceMeta}>
                  {v.style} · {v.model}
                </Text>
              </View>
              <StatusBadge value={v.gender} />
              <Pressable onPress={() => void togglePreview(v.id)} style={styles.playBtn}>
                {playing ? (
                  <Pause size={15} color={COLORS.primaryForeground} />
                ) : (
                  <Play size={15} color={COLORS.primaryForeground} />
                )}
              </Pressable>
            </Card>
          );
        })}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  gridRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  stack: { gap: 10 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.foreground,
    textTransform: "capitalize",
  },
  genderRow: { flexDirection: "row", gap: 8 },
  errText: { fontFamily: FONTS.sansMedium, fontSize: 12.5, color: COLORS.destructive },
  voiceCard: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  voiceName: { fontFamily: FONTS.sansBold, fontSize: 14.5, color: COLORS.foreground },
  voiceMeta: { fontFamily: FONTS.sans, fontSize: 12, color: COLORS.mutedForeground },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
});
