import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import { ROLE_LABELS, useOrg } from "@/lib/org";
import { shortDateTime } from "@/lib/format";
import { COLORS, FONTS } from "@/theme/tokens";
import { ActionButton, AppScreen, Card, ScreenHeader, SkeletonBox, StatusBadge } from "@/components/ui/Primitives";

export default function SettingsScreen() {
  const { org, role, email } = useOrg();

  const teamQuery = useQuery({
    queryKey: ["mobile-team-notif", org.id],
    queryFn: async () => {
      const [members, notifications] = await Promise.all([
        supabase.from("memberships").select("id, role, user_id").eq("organization_id", org.id).limit(40),
        supabase
          .from("notifications")
          .select("id, title, body, read_at, created_at")
          .eq("organization_id", org.id)
          .order("created_at", { ascending: false })
          .limit(12),
      ]);
      return {
        members: members.data ?? [],
        notifications: notifications.data ?? [],
      };
    },
  });

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/(auth)/sign-in");
  }

  return (
    <AppScreen refreshing={teamQuery.isRefetching} onRefresh={() => void teamQuery.refetch()}>
      <ScreenHeader title="Settings & Team" subtitle={org.name} showBack />

      <Card style={{ gap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <ShieldCheck size={18} color={COLORS.success} />
          <Text style={styles.title}>Session Security</Text>
        </View>
        <Text style={styles.meta}>Signed in as {email} ({ROLE_LABELS[role]})</Text>
        <Text style={styles.meta}>
          Auth tokens are stored with device Keychain / Keystore encryption (`expo-secure-store`) with Android cloud backup disabled.
        </Text>
      </Card>

      {teamQuery.isLoading ? (
        <SkeletonBox height={100} />
      ) : (
        <>
          <Card style={{ gap: 8 }}>
            <Text style={styles.title}>Workspace Members ({teamQuery.data?.members.length ?? 0})</Text>
            {teamQuery.data?.members.map((m) => (
              <View key={m.id} style={styles.row}>
                <Text style={styles.monoId}>{m.user_id.slice(0, 8)}…</Text>
                <StatusBadge value={m.role} />
              </View>
            ))}
          </Card>

          <Card style={{ gap: 8 }}>
            <Text style={styles.title}>Recent Notifications</Text>
            {!teamQuery.data?.notifications.length ? (
              <Text style={styles.meta}>All caught up.</Text>
            ) : (
              teamQuery.data.notifications.map((n) => (
                <View key={n.id} style={styles.notifRow}>
                  <Text style={styles.notifTitle}>{n.title}</Text>
                  <Text style={styles.meta}>
                    {n.body} · {shortDateTime(n.created_at)}
                  </Text>
                </View>
              ))
            )}
          </Card>
        </>
      )}

      <ActionButton label="Sign out" variant="danger" onPress={() => void signOut()} />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: FONTS.sansBold, fontSize: 15, color: COLORS.foreground },
  meta: { fontFamily: FONTS.sans, fontSize: 12.5, color: COLORS.mutedForeground, lineHeight: 18 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  monoId: { fontFamily: FONTS.mono, fontSize: 12.5, color: COLORS.foreground },
  notifRow: { paddingTop: 8, borderTopWidth: 1, borderTopColor: COLORS.border },
  notifTitle: { fontFamily: FONTS.sansSemiBold, fontSize: 13.5, color: COLORS.foreground },
});
