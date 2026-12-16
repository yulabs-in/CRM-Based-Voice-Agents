import { useRef, type ReactNode } from "react";
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react-native";
import { COLORS, FONTS, RADIUS, SHADOWS } from "@/theme/tokens";
import { useResponsiveLayout } from "@/theme/responsive";
import { statusTone } from "@/lib/format";

export function triggerHaptic(kind: "light" | "success" = "light") {
  if (Platform.OS === "web") return;
  if (kind === "success") {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } else {
    void Haptics.selectionAsync();
  }
}

export function AppScreen({
  children,
  scrollable = true,
  refreshing = false,
  onRefresh,
  contentStyle,
  hasTabBar = true,
}: {
  children: ReactNode;
  scrollable?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  contentStyle?: StyleProp<ViewStyle>;
  hasTabBar?: boolean;
}) {
  const { horizontalPadding, contentMaxWidth, isTablet } = useResponsiveLayout();
  const maxWidthStyle = isTablet
    ? { maxWidth: contentMaxWidth, width: "100%" as const, alignSelf: "center" as const }
    : undefined;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {scrollable ? (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingHorizontal: horizontalPadding, paddingBottom: hasTabBar ? 106 : 36 },
              maxWidthStyle,
              contentStyle,
            ]}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              onRefresh ? (
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  tintColor={COLORS.primary}
                />
              ) : undefined
            }
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.flex, maxWidthStyle, contentStyle]}>{children}</View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function ScreenHeader({
  title,
  subtitle,
  showBack = false,
  right,
}: {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  right?: ReactNode;
}) {
  return (
    <View style={styles.headerRow}>
      <View style={styles.headerLeft}>
        {showBack ? (
          <Pressable
            onPress={() => {
              triggerHaptic();
              router.back();
            }}
            style={styles.backBtn}
            accessibilityLabel="Go back"
          >
            <ChevronLeft size={18} color={COLORS.foreground} />
          </Pressable>
        ) : null}
        <View style={styles.headerTextWrap}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.headerSubtitle} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      {right ? <View style={styles.headerRight}>{right}</View> : null}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, SHADOWS.soft, style]}>{children}</View>;
}

/** A tappable row that opens a sub-page. Use inside a Card, one per linked page. */
export function NavRow({
  icon: Icon,
  title,
  desc,
  value,
  href,
  last,
}: {
  icon?: LucideIcon;
  title: string;
  desc?: string;
  value?: string;
  href: Parameters<typeof router.push>[0];
  last?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => {
        triggerHaptic();
        router.push(href);
      }}
      style={({ pressed }) => [
        styles.navRow,
        !last && styles.navRowDivider,
        pressed && { opacity: 0.6 },
      ]}
    >
      {Icon ? (
        <View style={styles.navIcon}>
          <Icon size={16} color={COLORS.foreground} />
        </View>
      ) : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.navTitle} numberOfLines={1}>
          {title}
        </Text>
        {desc ? (
          <Text style={styles.navDesc} numberOfLines={2}>
            {desc}
          </Text>
        ) : null}
      </View>
      {value ? <Text style={styles.navValue}>{value}</Text> : null}
      <ChevronRight size={16} color={COLORS.mutedForeground} />
    </Pressable>
  );
}

export function ActionButton({
  label,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
  icon,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: "primary" | "outline" | "danger" | "ghost";
  disabled?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const isDisabled = disabled || loading;
  const scale = useRef(new Animated.Value(1)).current;
  const bg =
    variant === "primary"
      ? COLORS.primary
      : variant === "danger"
        ? COLORS.destructive
        : variant === "outline"
          ? COLORS.card
          : "transparent";
  const fg =
    variant === "primary" || variant === "danger" ? COLORS.primaryForeground : COLORS.foreground;
  const showGloss = variant === "primary" || variant === "danger";

  function pressSpring(toValue: number) {
    Animated.spring(scale, {
      toValue,
      damping: 15,
      stiffness: 340,
      mass: 0.55,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }

  return (
    <Pressable
      disabled={isDisabled}
      onPressIn={() => !isDisabled && pressSpring(0.955)}
      onPressOut={() => pressSpring(1)}
      onPress={() => {
        if (isDisabled) return;
        triggerHaptic();
        onPress();
      }}
    >
      <Animated.View
        style={[
          styles.buttonBase,
          showGloss && SHADOWS.soft,
          {
            backgroundColor: bg,
            borderColor: variant === "outline" ? COLORS.borderStrong : "transparent",
            borderWidth: variant === "outline" ? 1 : 0,
            opacity: isDisabled ? 0.5 : 1,
            transform: [{ scale }],
          },
          style,
        ]}
      >
        {showGloss ? <View style={[styles.buttonGloss, { pointerEvents: "none" }]} /> : null}
        {loading ? (
          <ActivityIndicator size="small" color={fg} />
        ) : (
          <>
            {icon}
            <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
          </>
        )}
      </Animated.View>
    </Pressable>
  );
}

export function StatusBadge({ label, value }: { label?: string; value?: string | null }) {
  const text = label ?? value ?? "unknown";
  const tone = statusTone(value ?? text);
  const bg =
    tone === "success"
      ? COLORS.successSoft
      : tone === "warning"
        ? COLORS.warningSoft
        : tone === "danger"
          ? COLORS.dangerSoft
          : COLORS.secondary;
  const fg =
    tone === "success"
      ? COLORS.success
      : tone === "warning"
        ? COLORS.warning
        : tone === "danger"
          ? COLORS.destructive
          : COLORS.mutedForeground;

  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color: fg }]} numberOfLines={1}>
        {text.replace(/_/g, " ")}
      </Text>
    </View>
  );
}

export function SegmentedTabs<T extends string>({
  items,
  value,
  onChange,
}: {
  items: readonly { key: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.segmentTrack}
    >
      {items.map((item) => {
        const active = item.key === value;
        return (
          <Pressable
            key={item.key}
            onPress={() => {
              triggerHaptic();
              onChange(item.key);
            }}
            style={({ pressed }) => [
              styles.segmentItem,
              active && [styles.segmentItemActive, SHADOWS.soft],
              pressed && { opacity: 0.86 },
            ]}
          >
            <Text style={[styles.segmentLabel, active && styles.segmentLabelActive]}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function InputField({
  label,
  error,
  mono = false,
  ...props
}: TextInputProps & { label?: string; error?: string | null; mono?: boolean }) {
  return (
    <View style={styles.fieldWrap}>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={COLORS.subtleForeground}
        {...props}
        style={[
          styles.input,
          mono && { fontFamily: FONTS.mono, fontSize: 13 },
          error ? { borderColor: COLORS.destructive } : null,
          props.style,
        ]}
      />
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <View style={styles.emptyWrap}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyDesc}>{description}</Text>
      {action ? <View style={{ marginTop: 12 }}>{action}</View> : null}
    </View>
  );
}

export function SkeletonBox({ height = 72 }: { height?: number }) {
  return <View style={[styles.skeleton, { height }]} />;
}

const styles = StyleSheet.create({
  navRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  navRowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.border },
  navIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.muted,
  },
  navTitle: { fontFamily: FONTS.sansSemiBold, fontSize: 14.5, color: COLORS.foreground },
  navDesc: { fontFamily: FONTS.sans, fontSize: 12.5, color: COLORS.mutedForeground, marginTop: 2 },
  navValue: { fontFamily: FONTS.sansSemiBold, fontSize: 13, color: COLORS.mutedForeground },
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  scrollContent: { padding: 16, gap: 14 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  headerLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  headerTextWrap: { flex: 1 },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 22,
    lineHeight: 28,
    color: COLORS.foreground,
    letterSpacing: -0.4,
  },
  headerSubtitle: {
    fontFamily: FONTS.sans,
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.mutedForeground,
    marginTop: 2,
  },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
  buttonBase: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: RADIUS.pill,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    overflow: "hidden",
  },
  buttonGloss: {
    position: "absolute",
    top: 0,
    left: 6,
    right: 6,
    height: "46%",
    borderRadius: RADIUS.pill,
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  buttonText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
  },
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    alignSelf: "flex-start",
  },
  badgeText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11,
    textTransform: "capitalize",
  },
  segmentTrack: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.pill,
    padding: 4,
    gap: 4,
    flexDirection: "row",
    alignItems: "center",
  },
  segmentItem: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  segmentItemActive: {
    backgroundColor: COLORS.card,
  },
  segmentLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    color: COLORS.mutedForeground,
  },
  segmentLabelActive: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.foreground,
  },
  fieldWrap: { gap: 6 },
  fieldLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.foreground,
  },
  input: {
    minHeight: 44,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: FONTS.sans,
    fontSize: 14,
    color: COLORS.foreground,
  },
  fieldError: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    color: COLORS.destructive,
  },
  emptyWrap: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.card,
    padding: 24,
    alignItems: "center",
  },
  emptyTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 15,
    color: COLORS.foreground,
  },
  emptyDesc: {
    fontFamily: FONTS.sans,
    fontSize: 13,
    color: COLORS.mutedForeground,
    textAlign: "center",
    marginTop: 4,
  },
  skeleton: {
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.secondary,
  },
});
