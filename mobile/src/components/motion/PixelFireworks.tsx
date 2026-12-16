import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Dimensions, Easing, Platform, StyleSheet, Text, View } from "react-native";
import { Trophy } from "lucide-react-native";
import { COLORS, FONTS, RADIUS, SHADOWS } from "@/theme/tokens";
import { triggerHaptic } from "@/components/ui/Primitives";

type Listener = (dealLabel?: string) => void;
const listeners = new Set<Listener>();

export function triggerDealWonFireworks(dealLabel?: string) {
  listeners.forEach((fn) => fn(dealLabel));
}

const DOT_COLORS = ["#16a34a", "#2563eb", "#dc2626"];

function Burst({ x, y, radius }: { x: number; y: number; radius: number }) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 1050,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [progress]);

  const particles = Array.from({ length: 18 }, (_, i) => {
    const angle = (i / 18) * Math.PI * 2;
    const tx = progress.interpolate({
      inputRange: [0, 1],
      outputRange: [0, Math.cos(angle) * radius],
    });
    const ty = progress.interpolate({
      inputRange: [0, 1],
      outputRange: [0, Math.sin(angle) * radius + 16],
    });
    const opacity = progress.interpolate({
      inputRange: [0, 0.7, 1],
      outputRange: [1, 0.85, 0],
    });
    return (
      <Animated.View
        key={i}
        style={{
          position: "absolute",
          left: x,
          top: y,
          width: 6,
          height: 6,
          borderRadius: 2,
          backgroundColor: DOT_COLORS[i % DOT_COLORS.length],
          opacity,
          transform: [{ translateX: tx }, { translateY: ty }],
        }}
      />
    );
  });

  return <>{particles}</>;
}

export function PixelFireworksHost() {
  const [bursts, setBursts] = useState<{ id: number; x: number; y: number; r: number }[]>([]);
  const [toastLabel, setToastLabel] = useState<string | null>(null);
  const seqRef = useRef(0);

  const launch = useCallback((dealLabel?: string) => {
    triggerHaptic("success");
    const { width, height } = Dimensions.get("window");
    const base = ++seqRef.current;
    setToastLabel(dealLabel ? `Deal won: ${dealLabel}` : "Deal won!");
    setBursts([
      { id: base * 10 + 1, x: width * 0.5, y: height * 0.38, r: 120 },
      { id: base * 10 + 2, x: width * 0.25, y: height * 0.3, r: 85 },
      { id: base * 10 + 3, x: width * 0.76, y: height * 0.34, r: 90 },
    ]);
    setTimeout(() => setBursts([]), 1250);
    setTimeout(() => setToastLabel(null), 2800);
  }, []);

  useEffect(() => {
    listeners.add(launch);
    return () => {
      listeners.delete(launch);
    };
  }, [launch]);

  if (!bursts.length && !toastLabel) return null;

  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: "none" }]}>
      {bursts.map((b) => (
        <Burst key={b.id} x={b.x} y={b.y} radius={b.r} />
      ))}
      {toastLabel ? (
        <View style={[styles.toastWrap, SHADOWS.float]}>
          <Trophy size={16} color="#16a34a" />
          <Text style={styles.toastText}>{toastLabel}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  toastWrap: {
    position: "absolute",
    top: 64,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
  },
  toastText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.primaryForeground,
  },
});
