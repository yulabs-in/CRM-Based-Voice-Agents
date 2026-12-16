import { StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { COLORS, FONTS } from "@/theme/tokens";

export const YULABS_BLUE = "#0245F5";

/**
 * Vector geometric `s` mark in `#0245F5`,
 * matching the stroke weight and rounded terminals of the wordmark.
 */
export function SarvaMark({ size = 24, color = YULABS_BLUE }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <Path
        d="M23.5 10.6C22.2 8.2 19.6 7 16.1 7C11.4 7 8.3 9.4 8.3 13.1C8.3 16.5 10.8 18.1 15.3 19L17.2 19.4C19.9 19.9 20.9 20.7 20.9 22.1C20.9 23.7 19.1 24.8 16.2 24.8C13.3 24.8 11.4 23.8 10.2 21.8L6.8 24.2C8.5 27.2 11.8 28.8 16.2 28.8C21.6 28.8 25.2 26.1 25.2 21.9C25.2 18.2 22.6 16.3 17.8 15.3L16 14.9C13.6 14.4 12.6 13.8 12.6 12.6C12.6 11.3 14.1 10.5 16.2 10.5C18.3 10.5 19.7 11.2 20.6 12.6L23.5 10.6Z"
        fill={color}
      />
    </Svg>
  );
}

/** `sarva` wordmark: cobalt-blue `s` mark + tight geometric black `arva`. */
export function SarvaLogo({ size = "sm" }: { size?: "sm" | "md" | "lg" }) {
  const dims =
    size === "lg"
      ? { mark: 34, fontSize: 32, lineHeight: 35, letterSpacing: -1.6 }
      : size === "md"
        ? { mark: 26, fontSize: 25, lineHeight: 28, letterSpacing: -1.2 }
        : { mark: 21, fontSize: 20, lineHeight: 23, letterSpacing: -0.9 };

  return (
    <View style={styles.wordmarkRow}>
      <SarvaMark size={dims.mark} />
      <Text
        style={[
          styles.wordmarkRest,
          {
            fontSize: dims.fontSize,
            lineHeight: dims.lineHeight,
            letterSpacing: dims.letterSpacing,
          },
        ]}
      >
        arva
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wordmarkRow: { flexDirection: "row", alignItems: "center" },
  wordmarkRest: {
    fontFamily: FONTS.sansBold,
    color: COLORS.foreground,
    marginLeft: -2,
    includeFontPadding: false,
  },
});
