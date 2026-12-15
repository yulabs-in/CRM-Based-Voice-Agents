import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useOrg } from "@/lib/org";
import { shortDate } from "@/lib/format";
import { COLORS, FONTS } from "@/theme/tokens";
import { AppScreen, Card, EmptyState, ScreenHeader, SkeletonBox, StatusBadge } from "@/components/ui/Primitives";

export default function CampaignsScreen() {
  const { org } = useOrg();

  const q = useQuery({
    queryKey: ["mobile-campaigns", org.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("call_campaigns")
        .select("id, name, status, target_count, allowed_start_time, allowed_end_time, created_at")
        .eq("organization_id", org.id)
        .order("created_at", { ascending: false })
        .limit(60);
      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <AppScreen refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      <ScreenHeader title="Call Campaigns" subtitle="Scheduled outbound calling cohorts." showBack />

      {q.isLoading ? (
        <SkeletonBox height={96} />
      ) : !q.data?.length ? (
        <EmptyState title="No campaigns yet" description="Launch a campaign from any project on web or desktop." />
      ) : (
        q.data.map((c) => (
          <Pressable key={c.id} onPress={() => router.push(`/(app)/campaign/${c.id}`)}>
            <Card style={{ gap: 6 }}>
              <View style={styles.rowBetween}>
                <Text style={styles.title}>{c.name}</Text>
                <StatusBadge value={c.status} />
              </View>
              <Text style={styles.meta}>
                {c.target_count ?? 0} targets · {c.allowed_start_time}–{c.allowed_end_time} · {shortDate(c.created_at)}
              </Text>
            </Card>
          </Pressable>
        ))
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  title: { flex: 1, fontFamily: FONTS.sansBold, fontSize: 15, color: COLORS.foreground },
  meta: { fontFamily: FONTS.sans, fontSize: 12.5, color: COLORS.mutedForeground },
});
