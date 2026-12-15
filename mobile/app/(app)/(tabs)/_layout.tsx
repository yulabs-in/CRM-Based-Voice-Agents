import { useRef, type ComponentProps, type ReactNode } from "react";
import { Animated, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Tabs } from "expo-router";
import { BlurView } from "expo-blur";
import { LayoutDashboard, Menu, Radio, Sparkles, Users } from "lucide-react-native";
import { COLORS, FONTS, RADIUS, SHADOWS } from "@/theme/tokens";
import { useAppMode } from "@/lib/org";
import { triggerHaptic } from "@/components/ui/Primitives";

type GlossyBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

function TabItemButton({
  label,
  focused,
  icon,
  onPress,
}: {
  label: string;
  focused: boolean;
  icon: (color: string) => ReactNode;
  onPress: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  function bump(to: number) {
    Animated.spring(scale, {
      toValue: to,
      damping: 14,
      stiffness: 320,
      mass: 0.55,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }

  return (
    <Pressable
      onPress={() => {
        triggerHaptic();
        onPress();
      }}
      onPressIn={() => bump(0.92)}
      onPressOut={() => bump(1)}
      style={styles.tabPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
    >
      <Animated.View
        style={[
          styles.tabInner,
          focused && styles.tabInnerActive,
          { transform: [{ scale }] },
        ]}
      >
        {focused ? <View style={[styles.activeSheen, { pointerEvents: "none" }]} /> : null}
        {icon(focused ? COLORS.primaryForeground : COLORS.mutedForeground)}
        <Text
          style={[
            styles.tabLabel,
            { color: focused ? COLORS.primaryForeground : COLORS.mutedForeground },
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

function GlossyTabBar({ state, descriptors, emitter, navigateToTab, insets }: GlossyBarProps) {
  const { width } = useWindowDimensions();
  const { appMode } = useAppMode();
  const bottomOffset = Math.max(12, insets.bottom > 0 ? insets.bottom : 12);
  const barWidth = width >= 580 ? Math.min(480, width - 48) : width - 28;

  const hiddenRoute = appMode === "voice" ? "crm" : "agent-builder";
  const visibleRoutes = state.routes.filter((r) => r.name !== hiddenRoute);

  return (
    <View style={[styles.floatingDockOuter, { bottom: bottomOffset, pointerEvents: "box-none" }]}>
      <View style={[styles.floatingShell, SHADOWS.float, { width: barWidth }]}>
        <BlurView
          intensity={78}
          tint="light"
          style={[
            styles.blurWrap,
            Platform.OS === "web" ? ({ backdropFilter: "blur(22px) saturate(180%)" } as object) : null,
          ]}
        >
          <View style={[styles.glossTopStrip, { pointerEvents: "none" }]} />
          <View style={[styles.glassOverlay, { pointerEvents: "none" }]} />
          <View style={styles.tabRow}>
            {visibleRoutes.map((route) => {
              const { options } = descriptors[route.key]!;
              const label =
                typeof options.tabBarLabel === "string"
                  ? options.tabBarLabel
                  : options.title ?? route.name;
              const activeRoute = state.routes[state.index];
              const focused = activeRoute?.key === route.key;

              const renderIcon = (color: string) => {
                if (route.name === "dashboard") return <LayoutDashboard size={18} color={color} />;
                if (route.name === "agent-builder") return <Sparkles size={18} color={color} />;
                if (route.name === "calls") return <Radio size={18} color={color} />;
                if (route.name === "crm") return <Users size={18} color={color} />;
                return <Menu size={18} color={color} />;
              };

              return (
                <TabItemButton
                  key={route.key}
                  label={label}
                  focused={focused}
                  icon={renderIcon}
                  onPress={() => {
                    const event = emitter.emit({
                      type: "tabPress",
                      target: route.key,
                      canPreventDefault: true,
                    });
                    if (!focused && !event.defaultPrevented) {
                      navigateToTab(route.key);
                    }
                  }}
                />
              );
            })}
          </View>
        </BlurView>
      </View>
    </View>
  );
}

export default function AppTabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <GlossyTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: COLORS.background },
      }}
    >
      <Tabs.Screen name="dashboard" options={{ title: "Overview" }} />
      <Tabs.Screen name="agent-builder" options={{ title: "Builder" }} />
      <Tabs.Screen name="crm" options={{ title: "CRM" }} />
      <Tabs.Screen name="calls" options={{ title: "Calls" }} />
      <Tabs.Screen name="more" options={{ title: "More" }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  floatingDockOuter: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  floatingShell: {
    borderRadius: 30,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.85)",
    backgroundColor: "rgba(247, 247, 244, 0.78)",
  },
  blurWrap: {
    borderRadius: 30,
    overflow: "hidden",
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  glossTopStrip: {
    position: "absolute",
    top: 0,
    left: 14,
    right: 14,
    height: 18,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: "rgba(255, 255, 255, 0.62)",
  },
  glassOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: "rgba(10, 10, 10, 0.08)",
    backgroundColor: "rgba(236, 236, 232, 0.34)",
  },
  tabRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 4,
  },
  tabPress: {
    flex: 1,
    alignItems: "center",
  },
  tabInner: {
    width: "100%",
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    overflow: "hidden",
  },
  tabInnerActive: {
    backgroundColor: COLORS.primary,
  },
  activeSheen: {
    position: "absolute",
    top: 0,
    left: 6,
    right: 6,
    height: "45%",
    borderRadius: RADIUS.pill,
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  tabLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11,
    letterSpacing: -0.1,
  },
});
