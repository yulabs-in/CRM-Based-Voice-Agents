import { StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useOrg } from "@/lib/org";
import { callKpis, pct, type CallRow } from "@/lib/call-insights";
import { COLORS, FONTS } from "@/theme/tokens";
import { useResponsiveLayout } from "@/theme/responsive";
import { AppScreen, Card, ScreenHeader, SkeletonBox } from "@/components/ui/Primitives";

export default function AnalyticsScreen() {
  const { org } = useOrg();
  const { kpiColumns, gridItemPercent } = useResponsiveLayout();

  const analytics = useQuery({
    queryKey: ["mobile-analytics", org.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("calls")
        .select("id, status, duration_seconds, sentiment, outcome, started_at, created_at, answers, recording_path")
        .eq("organization_id", org.id)
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return callKpis((data ?? []) as CallRow[]);
    },
  });

  const k = analytics.data;

  return (
    <AppScreen refreshing={analytics.isRefetching} onRefresh={() => void analytics.refetch()}>
      <ScreenHeader
        title="Analytics & Usage"
        subtitle="Call outcomes, talk minutes, and recordings summary."
        showBack
      />

      {analytics.isLoading ? (
        <SkeletonBox height={140} />
      ) : k ? (
        <View style={styles.grid}>
          {[
            { label: "Total calls", value: String(k.total) },
            { label: "Connected", value: String(k.connected), hint: k.connectRate },
            { label: "Talk minutes", value: `${k.talkMinutes} min` },
            { label: "Avg duration", value: `${k.avgDuration}s` },
            { label: "Positive outcome", value: String(k.positive), hint: `${pct(k.positive, k.connected)}% of connected` },
            { label: "Recordings stored", value: String(k.recordings) },
          ].map((item) => (
            <Card key={item.label} style={[styles.kpiCard, { width: gridItemPercent(kpiColumns, 10) }]}>
              <Text style={styles.label}>{item.label}</Text>
              <Text style={styles.val}>{item.value}</Text>
              {item.hint ? <Text style={styles.hint}>{item.hint}</Text> : null}
            </Card>
          ))}
        </View>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  kpiCard: { width: "48.4%", padding: 14 },
  label: { fontFamily: FONTS.sansMedium, fontSize: 12, color: COLORS.mutedForeground },
  val: { fontFamily: FONTS.sansBold, fontSize: 22, color: COLORS.foreground, marginTop: 6 },
  hint: { fontFamily: FONTS.sans, fontSize: 11.5, color: COLORS.subtleForeground, marginTop: 3 },
});
