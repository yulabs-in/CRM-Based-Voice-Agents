import { Platform } from "react-native";

export const COLORS = {
  background: "#f7f7f4",
  foreground: "#0a0a0a",
  card: "#ffffff",
  cardForeground: "#0a0a0a",
  secondary: "#ecece8",
  secondaryForeground: "#0a0a0a",
  muted: "#ecece8",
  mutedForeground: "#5c5c5c",
  subtleForeground: "#8a8a8a",
  primary: "#0a0a0a",
  primaryGlow: "#26251e",
  primaryForeground: "#ffffff",
  destructive: "#dc2626",
  destructiveForeground: "#ffffff",
  dangerSoft: "#fee2e2",
  success: "#166534",
  successSoft: "#dcfce7",
  warning: "#a16207",
  warningSoft: "#fef9c3",
  border: "rgba(10, 10, 10, 0.12)",
  borderStrong: "rgba(10, 10, 10, 0.22)",
  input: "rgba(10, 10, 10, 0.14)",
  glass: "rgba(247, 247, 244, 0.92)",
  orbOrange: "#f06a2c",
  orbViolet: "#7c5cff",
  orbTeal: "#1ca39e",
  orbBlue: "#3b82f6",
  chartPalette: ["#0a0a0a", "#26251e", "#5c5c5c", "#8a8a8a", "#b85d38"],
} as const;

export const FONTS = {
  sans: "Manrope_400Regular",
  sansMedium: "Manrope_500Medium",
  sansSemiBold: "Manrope_600SemiBold",
  sansBold: "Manrope_700Bold",
  mono: Platform.select({
    web: "FiraCode_400Regular, ui-monospace, monospace",
    default: "FiraCode_400Regular",
  }) as string,
  monoMedium: "FiraCode_500Medium",
  serifAccent: "EBGaramond_500Medium",
} as const;

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const SHADOWS = {
  soft: Platform.select({
    web: {
      boxShadow: "0 1px 2px rgba(10, 10, 10, 0.04), 0 6px 20px -12px rgba(10, 10, 10, 0.08)",
    },
    default: {
      shadowColor: "#0a0a0a",
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.06,
      shadowRadius: 10,
      elevation: 2,
    },
  }),
  float: Platform.select({
    web: {
      boxShadow: "0 2px 8px rgba(10, 10, 10, 0.05), 0 20px 44px -16px rgba(10, 10, 10, 0.16)",
    },
    default: {
      shadowColor: "#0a0a0a",
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.12,
      shadowRadius: 20,
      elevation: 6,
    },
  }),
} as const;
