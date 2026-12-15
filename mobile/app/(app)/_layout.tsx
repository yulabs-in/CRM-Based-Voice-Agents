import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { router, Stack } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { membershipsQuery, OrgProvider } from "@/lib/org";
import { COLORS, FONTS } from "@/theme/tokens";

export default function ProtectedAppLayout() {
  const [user, setUser] = useState<{ id: string; email: string } | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      if (!data.user) {
        router.replace("/(auth)/sign-in");
      } else {
        setUser({ id: data.user.id, email: data.user.email ?? "" });
      }
      setCheckingAuth(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        router.replace("/(auth)/sign-in");
      } else {
        setUser({ id: session.user.id, email: session.user.email ?? "" });
      }
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const memberships = useQuery({
    ...membershipsQuery,
    enabled: Boolean(user),
  });

  useEffect(() => {
    if (user && memberships.isSuccess && memberships.data.length === 0) {
      router.replace("/onboarding");
    }
  }, [user, memberships.isSuccess, memberships.data]);

  if (checkingAuth || !user || memberships.isLoading || !memberships.data?.length) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: COLORS.background,
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
        }}
      >
        <ActivityIndicator color={COLORS.primary} />
        <Text style={{ fontFamily: FONTS.sansMedium, fontSize: 13, color: COLORS.mutedForeground }}>
          Verifying workspace access…
        </Text>
      </View>
    );
  }

  return (
    <OrgProvider memberships={memberships.data} userId={user.id} email={user.email}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: COLORS.background },
        }}
      />
    </OrgProvider>
  );
}
