import { useEffect, useRef } from "react";
import { Animated, Easing, Platform, StyleSheet, Text, View } from "react-native";
import { CheckCircle2 } from "lucide-react-native";
import { COLORS, FONTS, RADIUS, SHADOWS } from "@/theme/tokens";
import { triggerHaptic } from "@/components/ui/Primitives";

const CONFETTI_COLORS = ["#16a34a", "#0a0a0a", "#f06a2c", "#7c5cff", "#2563eb"];

export function PaymentReceiptCelebration({
  title,
  amountText,
  reference,
}: {
  title: string;
  amountText: string;
  reference: string;
}) {
  const scale = useRef(new Animated.Value(0.86)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const confetti = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    triggerHaptic("success");
    const useNative = Platform.OS !== "web";
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, useNativeDriver: useNative }),
      Animated.timing(opacity, { toValue: 1, duration: 280, useNativeDriver: useNative }),
      Animated.timing(confetti, {
        toValue: 1,
        duration: 1200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: useNative,
      }),
    ]).start();
  }, [confetti, opacity, scale]);

  return (
    <Animated.View style={[styles.receiptCard, SHADOWS.float, { opacity, transform: [{ scale }] }]}>
      <View style={[styles.confettiRow, { pointerEvents: "none" }]}>
        {Array.from({ length: 12 }, (_, idx) => {
          const translateY = confetti.interpolate({
            inputRange: [0, 1],
            outputRange: [-8, 38 + (idx % 3) * 14],
          });
          const pieceOpacity = confetti.interpolate({
            inputRange: [0, 0.7, 1],
            outputRange: [1, 0.9, 0],
          });
          return (
            <Animated.View
              key={idx}
              style={{
                width: 6,
                height: 6,
                borderRadius: 2,
                backgroundColor: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
                opacity: pieceOpacity,
                transform: [{ translateY }, { rotate: `${(idx * 37) % 180}deg` }],
              }}
            />
          );
        })}
      </View>
      <View style={styles.iconCircle}>
        <CheckCircle2 size={28} color={COLORS.success} />
      </View>
      <Text style={styles.receiptTitle}>{title}</Text>
      <Text style={styles.receiptAmount}>{amountText}</Text>
      <Text style={styles.receiptRef}>Ref: {reference}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  receiptCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    alignItems: "center",
    overflow: "hidden",
  },
  confettiRow: {
    position: "absolute",
    top: 6,
    left: 20,
    right: 20,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.successSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  receiptTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 16,
    color: COLORS.foreground,
  },
  receiptAmount: {
    fontFamily: FONTS.sansBold,
    fontSize: 26,
    color: COLORS.foreground,
    marginTop: 4,
  },
  receiptRef: {
    fontFamily: FONTS.mono,
    fontSize: 11.5,
    color: COLORS.mutedForeground,
    marginTop: 6,
  },
});
