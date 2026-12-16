import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useOrg } from "@/lib/org";
import { COLORS, FONTS } from "@/theme/tokens";
import { AppScreen, Card, EmptyState, ScreenHeader, SkeletonBox, StatusBadge } from "@/components/ui/Primitives";

export default function CampaignDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { org } = useOrg();

  const detail = useQuery({
    queryKey: ["mobile-campaign-detail", org.id, id],
    enabled: Boolean(id),
    queryFn: async () => {
      const [camp, targets] = await Promise.all([
        supabase
          .from("call_campaigns")
          .select("id, name, status, target_count, allowed_start_time, allowed_end_time")
          .eq("id", id)
          .eq("organization_id", org.id)
          .single(),
        supabase
          .from("campaign_targets")
          .select("id, phone, status, attempt_count, updated_at")
          .eq("campaign_id", id)
          .order("updated_at", { ascending: false })
          .limit(60),
      ]);
      if (camp.error) throw camp.error;
      if (targets.error) throw targets.error;
      return { campaign: camp.data, targets: targets.data ?? [] };
    },
  });

  return (
    <AppScreen refreshing={detail.isRefetching} onRefresh={() => void detail.refetch()}>
      <ScreenHeader
        title={detail.data?.campaign.name ?? "Campaign"}
        subtitle={
          detail.data
            ? `${detail.data.campaign.allowed_start_time}–${detail.data.campaign.allowed_end_time}`
            : undefined
        }
        showBack
      />

      {detail.isLoading ? (
        <SkeletonBox height={100} />
      ) : !detail.data?.targets.length ? (
        <EmptyState title="No targets loaded" description="Targets queued for this campaign will appear here." />
      ) : (
        detail.data.targets.map((t) => (
          <Card key={t.id} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.phone}>{t.phone || "No phone"}</Text>
              <Text style={styles.meta}>Attempts: {t.attempt_count ?? 0}</Text>
            </View>
            <StatusBadge value={t.status} />
          </Card>
        ))
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  phone: { fontFamily: FONTS.monoMedium, fontSize: 13.5, color: COLORS.foreground },
  meta: { fontFamily: FONTS.sans, fontSize: 12, color: COLORS.mutedForeground, marginTop: 2 },
});
