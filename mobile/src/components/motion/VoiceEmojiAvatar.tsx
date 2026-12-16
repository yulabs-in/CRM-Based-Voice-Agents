import { useEffect, useRef } from "react";
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { AudioLines, Mic } from "lucide-react-native";
import { COLORS, SHADOWS } from "@/theme/tokens";
import { triggerHaptic } from "@/components/ui/Primitives";

export type AvatarMood = "asking" | "thinking" | "speaking" | "ready";

const MOOD_EMOJI: Record<AvatarMood, string> = {
  asking: "🎙️",
  thinking: "✨",
  speaking: "🎧",
  ready: "🎉",
};

export function VoiceEmojiAvatar({
  mood = "asking",
  size = 38,
}: {
  mood?: AvatarMood;
  size?: number;
}) {
  const pulse = useRef(new Animated.Value(1)).current;
  const ringOpacity = useRef(new Animated.Value(0)).current;
  const tapScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const useNative = Platform.OS !== "web";
    if (mood === "thinking" || mood === "speaking") {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(pulse, {
              toValue: 1.18,
              duration: 620,
              easing: Easing.out(Easing.ease),
              useNativeDriver: useNative,
            }),
            Animated.timing(ringOpacity, {
              toValue: 0.55,
              duration: 620,
              useNativeDriver: useNative,
            }),
          ]),
          Animated.parallel([
            Animated.timing(pulse, {
              toValue: 1,
              duration: 620,
              easing: Easing.in(Easing.ease),
              useNativeDriver: useNative,
            }),
            Animated.timing(ringOpacity, {
              toValue: 0.15,
              duration: 620,
              useNativeDriver: useNative,
            }),
          ]),
        ]),
      );
      loop.start();
      return () => loop.stop();
    }
    pulse.setValue(1);
    ringOpacity.setValue(0);
    return undefined;
  }, [mood, pulse, ringOpacity]);

  function bounce() {
    triggerHaptic();
    const useNative = Platform.OS !== "web";
    Animated.sequence([
      Animated.spring(tapScale, {
        toValue: 0.88,
        damping: 12,
        stiffness: 350,
        useNativeDriver: useNative,
      }),
      Animated.spring(tapScale, {
        toValue: 1,
        damping: 10,
        stiffness: 260,
        useNativeDriver: useNative,
      }),
    ]).start();
  }

  return (
    <Pressable onPress={bounce} style={{ width: size, height: size }}>
      <Animated.View
        style={[
          styles.halo,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            opacity: ringOpacity,
            transform: [{ scale: pulse }],
          },
          { pointerEvents: "none" },
        ]}
      />
      <Animated.View
        style={[
          styles.avatar,
          SHADOWS.soft,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            transform: [{ scale: tapScale }],
          },
        ]}
      >
        <Text style={[styles.emoji, { fontSize: Math.round(size * 0.46) }]}>{MOOD_EMOJI[mood]}</Text>
        <View style={styles.voiceBadge}>
          {mood === "speaking" || mood === "thinking" ? (
            <AudioLines size={9} color={COLORS.primaryForeground} />
          ) : (
            <Mic size={9} color={COLORS.primaryForeground} />
          )}
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  halo: {
    position: "absolute",
    backgroundColor: COLORS.orbOrange,
  },
  avatar: {
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  emoji: {
    lineHeight: 22,
  },
  voiceBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.primary,
    borderWidth: 1.5,
    borderColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
  },
});
