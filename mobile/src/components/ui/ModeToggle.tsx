import { StyleSheet, Text, View } from "react-native";
import { COLORS, FONTS, RADIUS, SHADOWS } from "@/theme/tokens";
import { useAppMode, type AppMode } from "@/lib/org";
import { triggerHaptic } from "@/components/ui/Primitives";
import { MotionPressable } from "@/components/motion/RiseIn";

const OPTIONS: { key: AppMode; label: string; shortLabel: string; dotColor: string }[] = [
  { key: "voice", label: "Voice Agents", shortLabel: "Voice", dotColor: COLORS.orbOrange },
  { key: "crm", label: "CRM Workspace", shortLabel: "CRM", dotColor: COLORS.orbTeal },
];

export function ModeToggle({
  compact = false,
  onSwitch,
}: {
  compact?: boolean;
  onSwitch?: (next: AppMode) => void;
}) {
  const { appMode, setAppMode } = useAppMode();

  return (
    <View style={[styles.track, compact && styles.trackCompact]}>
      {OPTIONS.map((opt) => {
        const active = appMode === opt.key;
        return (
          <MotionPressable
            key={opt.key}
            scaleTo={0.95}
            containerStyle={compact ? undefined : { flex: 1 }}
            style={[
              styles.pill,
              compact && styles.pillCompact,
              active && [styles.pillActive, SHADOWS.soft],
            ]}
            onPress={() => {
              if (appMode === opt.key) return;
              triggerHaptic();
              setAppMode(opt.key);
              onSwitch?.(opt.key);
            }}
          >
            <View
              style={[
                styles.dot,
                compact && styles.dotCompact,
                { backgroundColor: opt.dotColor, opacity: active ? 1 : 0.45 },
              ]}
            />
            <Text
              style={[
                styles.label,
                compact && styles.labelCompact,
                active && styles.labelActive,
              ]}
              numberOfLines={1}
            >
              {compact ? opt.shortLabel : opt.label}
            </Text>
          </MotionPressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.pill,
    padding: 4,
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  trackCompact: {
    padding: 3,
    gap: 2,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: RADIUS.pill,
  },
  pillCompact: {
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  pillActive: {
    backgroundColor: COLORS.card,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotCompact: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    color: COLORS.mutedForeground,
  },
  labelCompact: {
    fontSize: 12,
  },
  labelActive: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.foreground,
  },
});
