import { useEffect, useRef } from "react";
import { Animated, Easing, Platform, StyleSheet, View } from "react-native";
import { COLORS } from "@/theme/tokens";

export type OrbTone = "orange" | "violet" | "teal" | "blue";

const TONE_COLORS: Record<OrbTone, { main: string; core: string }> = {
  orange: { main: COLORS.orbOrange, core: "#f59e0b" },
  violet: { main: COLORS.orbViolet, core: "#ec4899" },
  teal: { main: COLORS.orbTeal, core: "#10b981" },
  blue: { main: COLORS.orbBlue, core: "#6366f1" },
};

export function VoiceOrb({
  tone = "orange",
  size = 24,
  pulse = false,
}: {
  tone?: OrbTone;
  size?: number;
  pulse?: boolean;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!pulse) {
      scale.setValue(1);
      return;
    }
    const useNative = Platform.OS !== "web";
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.12,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: useNative,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: useNative,
        }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [pulse, scale]);

  const palette = TONE_COLORS[tone];
  return (
    <Animated.View
      style={[
        styles.orb,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: palette.main,
          transform: [{ scale }],
        },
      ]}
    >
      <View
        style={{
          width: size * 0.56,
          height: size * 0.56,
          borderRadius: size,
          backgroundColor: palette.core,
          opacity: 0.72,
          transform: [{ translateX: -size * 0.08 }, { translateY: -size * 0.08 }],
        }}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  orb: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
});
