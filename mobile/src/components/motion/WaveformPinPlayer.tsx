import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { Pause, Play } from "lucide-react-native";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";
import { triggerHaptic } from "@/components/ui/Primitives";
import { durationLabel } from "@/lib/call-insights";

const BAR_COUNT = 52;

function buildBars(seed: string): number[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Array.from({ length: BAR_COUNT }, (_, idx) => {
    h ^= idx * 2654435761;
    h = Math.imul(h, 1597334677);
    return 0.25 + ((h >>> 0) % 75) / 100;
  });
}

export function WaveformPinPlayer({
  sourceUrl,
  seed,
  durationSeconds = 0,
}: {
  sourceUrl?: string | null;
  seed: string;
  durationSeconds?: number;
}) {
  const player = useAudioPlayer(sourceUrl ? { uri: sourceUrl } : null);
  const status = useAudioPlayerStatus(player);
  const [fallbackRatio, setFallbackRatio] = useState(0);

  const bars = useMemo(() => buildBars(seed), [seed]);
  const totalSec = status.duration > 0 ? status.duration : durationSeconds;
  const currentSec = status.duration > 0 ? status.currentTime : totalSec * fallbackRatio;
  const ratio = totalSec > 0 ? Math.min(1, Math.max(0, currentSec / totalSec)) : fallbackRatio;

  useEffect(() => {
    return () => {
      try {
        player.pause();
      } catch {
        // Ignore cleanup failures if audio was never initialized.
      }
    };
  }, [player]);

  function togglePlay() {
    triggerHaptic();
    if (!sourceUrl) return;
    if (status.playing) {
      player.pause();
    } else {
      player.play();
    }
  }

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={togglePlay}
        disabled={!sourceUrl}
        style={[styles.playBtn, !sourceUrl && { opacity: 0.45 }]}
      >
        {status.playing ? (
          <Pause size={14} color={COLORS.primaryForeground} />
        ) : (
          <Play size={14} color={COLORS.primaryForeground} />
        )}
      </Pressable>

      <View style={styles.barsRow}>
        {bars.map((heightRatio, idx) => {
          const played = idx / BAR_COUNT <= ratio;
          return (
            <Pressable
              key={idx}
              onPress={() => {
                triggerHaptic();
                const next = (idx + 1) / BAR_COUNT;
                setFallbackRatio(next);
                if (sourceUrl && totalSec > 0) {
                  void player.seekTo(next * totalSec);
                }
              }}
              style={styles.barHit}
            >
              <View
                style={[
                  styles.bar,
                  {
                    height: 8 + Math.round(heightRatio * 20),
                    backgroundColor: played ? COLORS.foreground : COLORS.borderStrong,
                  },
                ]}
              />
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.timeText}>{durationLabel(totalSec - currentSec > 0 ? currentSec : totalSec)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  playBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  barsRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 30,
  },
  barHit: {
    flex: 1,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  bar: {
    width: 2.2,
    borderRadius: 2,
  },
  timeText: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.mutedForeground,
    minWidth: 36,
    textAlign: "right",
  },
});
