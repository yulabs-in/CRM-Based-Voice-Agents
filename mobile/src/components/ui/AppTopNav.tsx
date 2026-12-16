import { useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { BookOpen, Search } from "lucide-react-native";
import { COLORS, FONTS, RADIUS, SHADOWS } from "@/theme/tokens";
import { triggerHaptic } from "./Primitives";
import { SarvaLogo } from "./SarvaLogo";
import { ModeToggle } from "./ModeToggle";
import { CommandPaletteModal } from "./CommandPaletteModal";
import { MotionPressable } from "@/components/motion/RiseIn";
import type { AppMode } from "@/lib/org";

/**
 * Persistent top navigation bar with the `sarva` (Yulabs-style) logo on the left
 * and Quick Search, Docs, and the Voice/CRM mode toggle on the right.
 */
export function AppTopNav({
  rightExtra,
  onModeSwitch,
}: {
  rightExtra?: ReactNode;
  onModeSwitch?: (next: AppMode) => void;
}) {
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <>
      <View style={[styles.navShell, SHADOWS.soft]}>
        <MotionPressable
          scaleTo={0.96}
          onPress={() => {
            triggerHaptic();
            router.replace("/(app)/(tabs)/dashboard");
          }}
          style={styles.brandTap}
        >
          <SarvaLogo size="sm" />
        </MotionPressable>

        <View style={styles.rightCluster}>
          {rightExtra}
          <MotionPressable
            scaleTo={0.92}
            onPress={() => {
              triggerHaptic();
              router.push("/(app)/docs");
            }}
            style={styles.iconCircle}
          >
            <BookOpen size={15} color={COLORS.foreground} />
          </MotionPressable>
          <MotionPressable
            scaleTo={0.92}
            onPress={() => {
              triggerHaptic();
              setSearchOpen(true);
            }}
            style={styles.iconCircle}
          >
            <Search size={15} color={COLORS.foreground} />
          </MotionPressable>
          <ModeToggle compact onSwitch={onModeSwitch} />
        </View>
      </View>

      <CommandPaletteModal visible={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}

export function PageHeading({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <View style={styles.headingRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  navShell: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 8,
  },
  brandTap: {
    paddingVertical: 2,
    paddingRight: 4,
  },
  rightCluster: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  iconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  headingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 2,
  },
  title: {
    fontFamily: FONTS.sansBold,
    fontSize: 21,
    color: COLORS.foreground,
    letterSpacing: -0.35,
  },
  subtitle: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    color: COLORS.mutedForeground,
    marginTop: 1,
  },
});
