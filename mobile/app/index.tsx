import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { COLORS, FONTS } from "@/theme/tokens";
import { SarvaLogo } from "@/components/ui/SarvaLogo";

export default function EntryGate() {
  useEffect(() => {
    let active = true;

    async function routeUser() {
      if (!isSupabaseConfigured) {
        router.replace("/(auth)/sign-in");
        return;
      }
      const { data } = await supabase.auth.getSession();
      if (!active) return;

      if (!data.session?.user) {
        router.replace("/(auth)/sign-in");
        return;
      }

      const { data: memberships } = await supabase
        .from("memberships")
        .select("organization_id")
        .eq("user_id", data.session.user.id)
        .limit(1);

      if (!active) return;
      if (!memberships?.length) {
        router.replace("/onboarding");
      } else {
        router.replace("/(app)/(tabs)/dashboard");
      }
    }

    void routeUser();
    return () => {
      active = false;
    };
  }, []);

  return (
    <View style={styles.wrap}>
      <SarvaLogo size="lg" />
      <ActivityIndicator color={COLORS.primary} style={{ marginTop: 22 }} />
      <Text style={styles.caption}>Loading workspace…</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  logo: { width: 132, height: 36 },
  caption: {
    marginTop: 12,
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    color: COLORS.mutedForeground,
  },
});
