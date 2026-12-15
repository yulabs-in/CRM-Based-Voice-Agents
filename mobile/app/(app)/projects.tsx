import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useOrg } from "@/lib/org";
import { inr, shortDate } from "@/lib/format";
import { COLORS, FONTS } from "@/theme/tokens";
import {
  AppScreen,
  Card,
  EmptyState,
  ScreenHeader,
  SegmentedTabs,
  SkeletonBox,
  StatusBadge,
} from "@/components/ui/Primitives";

type SalesTab = "projects" | "companies" | "orders" | "payments" | "meetings";

export default function ProjectsAndSalesScreen() {
  const { org } = useOrg();
  const [tab, setTab] = useState<SalesTab>("projects");

  const query = useQuery({
    queryKey: ["mobile-sales-ops", org.id, tab],
    queryFn: async () => {
      if (tab === "projects") {
        const { data, error } = await supabase
          .from("projects")
          .select("id, name, contact_count, status, created_at")
          .eq("organization_id", org.id)
          .order("created_at", { ascending: false })
          .limit(60);
        if (error) throw error;
        return data ?? [];
      }
      if (tab === "companies") {
        const { data, error } = await supabase
          .from("companies")
          .select("id, name, industry, city, created_at")
          .eq("organization_id", org.id)
          .order("created_at", { ascending: false })
          .limit(60);
        if (error) throw error;
        return data ?? [];
      }
      if (tab === "meetings") {
        const { data, error } = await supabase
          .from("meetings")
          .select("id, title, status, scheduled_at, location")
          .eq("organization_id", org.id)
          .order("scheduled_at", { ascending: true })
          .limit(60);
        if (error) throw error;
        return data ?? [];
      }
      if (tab === "orders") {
        const { data, error } = await supabase
          .from("sales_orders")
          .select("id, order_number, total_amount, status, created_at")
          .eq("organization_id", org.id)
          .order("created_at", { ascending: false })
          .limit(60);
        if (error) throw error;
        return data ?? [];
      }
      const { data, error } = await supabase
        .from("payments")
        .select("id, amount, method, status, paid_at, created_at")
        .eq("organization_id", org.id)
        .order("created_at", { ascending: false })
        .limit(60);
      if (error) throw error;
      return data ?? [];
    },
  });

  const rows = (query.data ?? []) as Record<string, unknown>[];

  return (
    <AppScreen refreshing={query.isRefetching} onRefresh={() => void query.refetch()}>
      <ScreenHeader
        title="Projects & Sales Ops"
        subtitle="Projects, companies, orders, payments & meetings."
        showBack
      />

      <SegmentedTabs
        items={[
          { key: "projects", label: "Projects" },
          { key: "companies", label: "Companies" },
          { key: "orders", label: "Orders" },
          { key: "payments", label: "Payments" },
          { key: "meetings", label: "Meetings" },
        ]}
        value={tab}
        onChange={setTab}
      />

      {query.isLoading ? (
        <SkeletonBox height={96} />
      ) : !rows.length ? (
        <EmptyState title={`No ${tab} yet`} description="Records synced from your workspace appear here." />
      ) : (
        rows.map((r) => (
          <Card key={String(r.id)} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>
                {tab === "projects" || tab === "companies"
                  ? String(r.name ?? "Item")
                  : tab === "orders"
                    ? String(r.order_number ?? "Order")
                    : tab === "meetings"
                      ? String(r.title ?? "Meeting")
                      : inr(r.amount)}
              </Text>
              <Text style={styles.meta}>
                {tab === "projects"
                  ? `${Number(r.contact_count ?? 0)} contacts · ${shortDate(r.created_at)}`
                  : tab === "companies"
                    ? `${String(r.industry ?? "Company")} · ${String(r.city ?? shortDate(r.created_at))}`
                    : tab === "orders"
                      ? `${inr(r.total_amount)} · ${shortDate(r.created_at)}`
                      : tab === "meetings"
                        ? `${String(r.location ?? "Online")} · ${shortDate(r.scheduled_at)}`
                        : `${String(r.method ?? "payment")} · ${shortDate(r.paid_at ?? r.created_at)}`}
              </Text>
            </View>
            {r.status ? <StatusBadge value={String(r.status)} /> : null}
          </Card>
        ))
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { fontFamily: FONTS.sansBold, fontSize: 15, color: COLORS.foreground },
  meta: { fontFamily: FONTS.sans, fontSize: 12.5, color: COLORS.mutedForeground, marginTop: 2 },
});
