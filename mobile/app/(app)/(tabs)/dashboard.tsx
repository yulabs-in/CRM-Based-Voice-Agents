import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { AudioLines, FolderKanban, KanbanSquare, PhoneCall, Sparkles, Users } from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import { SecureStorageAdapter } from "@/lib/secure-storage";
import { useAppMode, useOrg } from "@/lib/org";
import { DEAL_STAGES, inr } from "@/lib/format";
import { callKpis, pct, type CallRow } from "@/lib/call-insights";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";
import { useResponsiveLayout } from "@/theme/responsive";
import {
  AppScreen,
  Card,
  SegmentedTabs,
  SkeletonBox,
  StatusBadge,
} from "@/components/ui/Primitives";
import { AppTopNav, PageHeading } from "@/components/ui/AppTopNav";
import { RiseIn, MotionPressable } from "@/components/motion/RiseIn";
import { PlaceCallSheet } from "@/components/ui/PlaceCallSheet";
import { VoiceIntroModal } from "@/components/motion/VoiceIntroModal";

type RangeKey = "7d" | "30d" | "90d";

function rangeDays(key: RangeKey): number {
  return key === "7d" ? 7 : key === "30d" ? 30 : 90;
}

export default function DashboardScreen() {
  const { org } = useOrg();
  const { appMode } = useAppMode();
  const { kpiColumns, gridItemPercent } = useResponsiveLayout();
  const [range, setRange] = useState<RangeKey>("30d");
  const [callOpen, setCallOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);

  useEffect(() => {
    void SecureStorageAdapter.getItem("yulabs.show_v4_intro").then((v) => {
      if (v === "1") setIntroOpen(true);
    });
  }, []);

  const stats = useQuery({
    queryKey: ["mobile-dashboard", org.id],
    queryFn: async () => {
      const [contacts, leads, deals, tasks, agents, calls] = await Promise.all([
        supabase.from("contacts").select("id, created_at").eq("organization_id", org.id).limit(2000),
        supabase.from("leads").select("id, created_at, status").eq("organization_id", org.id).limit(2000),
        supabase.from("deals").select("id, created_at, stage, value").eq("organization_id", org.id).limit(2000),
        supabase.from("tasks").select("id, due_at, status").eq("organization_id", org.id).limit(2000),
        supabase.from("voice_agents").select("id, name, status").eq("organization_id", org.id).limit(100),
        supabase
          .from("calls")
          .select("id, status, duration_seconds, sentiment, outcome, started_at, created_at, answers, recording_path")
          .eq("organization_id", org.id)
          .order("created_at", { ascending: false })
          .limit(300),
      ]);
      for (const r of [contacts, leads, deals, tasks, agents, calls]) if (r.error) throw r.error;
      return {
        contacts: contacts.data ?? [],
        leads: leads.data ?? [],
        deals: deals.data ?? [],
        tasks: tasks.data ?? [],
        agents: agents.data ?? [],
        calls: (calls.data ?? []) as CallRow[],
      };
    },
  });

  const view = useMemo(() => {
    if (!stats.data) return null;
    const cutoff = new Date(Date.now() - rangeDays(range) * 864e5);
    const { contacts, leads, deals, tasks, agents, calls } = stats.data;
    const activeDeals = deals.filter((d) => d.stage !== "won" && d.stage !== "lost");
    const wonDeals = deals.filter((d) => d.stage === "won");
    const dueSoon = tasks.filter(
      (t) => t.status !== "done" && t.due_at && new Date(t.due_at) <= new Date(Date.now() + 864e5),
    ).length;

    const rangedCalls = calls.filter((c) => new Date(c.created_at) >= cutoff);
    const kpis = callKpis(rangedCalls);
    const activeAgents = agents.filter((a) => a.status === "active").length;

    const totalStageVal = deals.reduce((s, d) => s + Number(d.value ?? 0), 0);
    const stages = DEAL_STAGES.map((stage) => {
      const subset = deals.filter((d) => d.stage === stage.value);
      const amount = subset.reduce((s, d) => s + Number(d.value ?? 0), 0);
      return {
        stageKey: stage.value,
        label: stage.label,
        count: subset.length,
        amount,
        share: pct(amount, totalStageVal),
      };
    });

    const positiveCalls = rangedCalls.filter((c) => c.sentiment === "positive").length;
    const neutralCalls = rangedCalls.filter((c) => c.sentiment === "neutral").length;
    const negativeCalls = rangedCalls.filter((c) => c.sentiment === "negative").length;
    const openTasksCount = tasks.filter((t) => t.status !== "done").length;

    const voiceKpis = [
      { label: "Active Agents", value: String(activeAgents), hint: `${agents.length} total` },
      { label: "AI Calls", value: String(kpis.total), hint: `${kpis.connected} connected` },
      { label: "Connect Rate", value: kpis.connectRate },
      { label: "Talk Minutes", value: `${kpis.talkMinutes} min` },
    ];

    const crmKpis = [
      { label: "Contacts", value: String(contacts.length), hint: `${leads.length} leads` },
      { label: "Pipeline Value", value: inr(activeDeals.reduce((s, d) => s + Number(d.value ?? 0), 0)) },
      { label: "Won Deals", value: String(wonDeals.length), hint: inr(wonDeals.reduce((s, d) => s + Number(d.value ?? 0), 0)) },
      { label: "Follow-ups Due", value: String(dueSoon), hint: `${openTasksCount} open total` },
    ];

    return {
      voiceKpis,
      crmKpis,
      stages,
      recentCalls: calls.slice(0, 4),
      sentimentBars: [
        { label: "Positive", count: positiveCalls, color: COLORS.success, share: pct(positiveCalls, rangedCalls.length) },
        { label: "Neutral", count: neutralCalls, color: COLORS.mutedForeground, share: pct(neutralCalls, rangedCalls.length) },
        { label: "Follow-up / Negative", count: negativeCalls, color: COLORS.orbOrange, share: pct(negativeCalls, rangedCalls.length) },
      ],
      openTasksCount,
      dueSoon,
    };
  }, [stats.data, range]);

  const quickActions =
    appMode === "voice"
      ? [
          { label: "Build Agent", icon: Sparkles, onPress: () => router.push("/(app)/(tabs)/agent-builder") },
          { label: "Place Call", icon: PhoneCall, onPress: () => setCallOpen(true) },
          { label: "Voices", icon: AudioLines, onPress: () => router.push("/(app)/voices") },
        ]
      : [
          { label: "Contacts", icon: Users, onPress: () => router.push("/(app)/(tabs)/crm") },
          { label: "Pipeline", icon: KanbanSquare, onPress: () => router.push("/(app)/(tabs)/crm") },
          { label: "Sales Ops", icon: FolderKanban, onPress: () => router.push("/(app)/projects") },
        ];

  const primaryKpis = view ? (appMode === "voice" ? view.voiceKpis : view.crmKpis) : [];

  return (
    <AppScreen refreshing={stats.isRefetching} onRefresh={() => void stats.refetch()}>
      <AppTopNav />

      <RiseIn>
        <PageHeading
          title={org.name}
          subtitle={appMode === "voice" ? "AI Voice Agents workspace" : "CRM & Revenue Pipeline"}
        />
      </RiseIn>

      <View style={styles.quickGrid}>
        {quickActions.map((item) => {
          const Icon = item.icon;
          return (
            <MotionPressable
              key={item.label}
              onPress={item.onPress}
              containerStyle={{ flex: 1 }}
              style={styles.quickBtn}
            >
              <Icon size={18} color={COLORS.foreground} />
              <Text style={styles.quickLabel}>{item.label}</Text>
            </MotionPressable>
          );
        })}
      </View>

      <SegmentedTabs
        items={[
          { key: "7d", label: "7 days" },
          { key: "30d", label: "30 days" },
          { key: "90d", label: "90 days" },
        ]}
        value={range}
        onChange={setRange}
      />

      {stats.isLoading ? (
        <View style={{ gap: 10 }}>
          <SkeletonBox height={96} />
          <SkeletonBox height={96} />
        </View>
      ) : view ? (
        <>
          <View style={styles.kpiGrid}>
            {primaryKpis.map((item) => (
              <Card
                key={item.label}
                style={[styles.kpiCard, { width: gridItemPercent(kpiColumns, 12) }]}
              >
                <Text style={styles.kpiLabel}>{item.label}</Text>
                <Text style={styles.kpiValue}>{item.value}</Text>
                {item.hint ? <Text style={styles.kpiHint}>{item.hint}</Text> : null}
              </Card>
            ))}
          </View>

          {appMode === "crm" ? (
            <Card style={{ gap: 14 }}>
              <View style={styles.stageRow}>
                <Text style={styles.sectionTitle}>Pipeline stages</Text>
                <Pressable onPress={() => router.push("/(app)/(tabs)/crm")}>
                  <Text style={styles.linkText}>Manage →</Text>
                </Pressable>
              </View>
              {view.stages.map((s) => (
                <View key={s.stageKey} style={{ gap: 6 }}>
                  <View style={styles.stageRow}>
                    <Text style={styles.stageName}>
                      {s.label} ({s.count})
                    </Text>
                    <Text style={styles.stageVal}>{inr(s.amount)}</Text>
                  </View>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { width: `${Math.max(4, s.share)}%` }]} />
                  </View>
                </View>
              ))}
              <View style={styles.insightFooterRow}>
                <Text style={styles.callTime}>
                  {view.dueSoon} due within 24h · {view.openTasksCount} open tasks
                </Text>
                <Pressable onPress={() => router.push("/(app)/analytics")}>
                  <Text style={styles.linkText}>Analytics →</Text>
                </Pressable>
              </View>
            </Card>
          ) : (
            <>
              <Card style={{ gap: 12 }}>
                <View style={styles.stageRow}>
                  <Text style={styles.sectionTitle}>Call sentiment</Text>
                  <Pressable onPress={() => router.push("/(app)/analytics")}>
                    <Text style={styles.linkText}>Full analytics →</Text>
                  </Pressable>
                </View>
                {view.sentimentBars.map((b) => (
                  <View key={b.label} style={{ gap: 5 }}>
                    <View style={styles.stageRow}>
                      <Text style={styles.stageName}>{b.label}</Text>
                      <Text style={styles.stageVal}>{b.count}</Text>
                    </View>
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.barFill,
                          { width: `${Math.max(4, b.share)}%`, backgroundColor: b.color },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </Card>

              <Card style={{ gap: 12 }}>
                <View style={styles.stageRow}>
                  <Text style={styles.sectionTitle}>Recent AI calls</Text>
                  <Pressable onPress={() => router.push("/(app)/(tabs)/calls")}>
                    <Text style={styles.linkText}>View all →</Text>
                  </Pressable>
                </View>
                {view.recentCalls.length === 0 ? (
                  <Text style={styles.emptySmall}>No calls yet. Tap Place Call above to test an agent.</Text>
                ) : (
                  view.recentCalls.map((call) => (
                    <View key={call.id} style={styles.callRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.callOutcome}>{call.outcome || "Outbound AI call"}</Text>
                        <Text style={styles.callTime}>
                          {new Date(call.created_at).toLocaleString("en-IN", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </Text>
                      </View>
                      <StatusBadge value={call.status} />
                    </View>
                  ))
                )}
              </Card>
            </>
          )}
        </>
      ) : null}

      <PlaceCallSheet visible={callOpen} onClose={() => setCallOpen(false)} />
      <VoiceIntroModal
        visible={introOpen}
        onDismiss={() => {
          setIntroOpen(false);
          void SecureStorageAdapter.removeItem("yulabs.show_v4_intro");
        }}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  quickGrid: { flexDirection: "row", gap: 10 },
  quickBtn: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    paddingVertical: 14,
    alignItems: "center",
    gap: 7,
  },
  quickLabel: { fontFamily: FONTS.sansSemiBold, fontSize: 12.5, color: COLORS.foreground },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  kpiCard: { padding: 16 },
  kpiLabel: { fontFamily: FONTS.sansMedium, fontSize: 12.5, color: COLORS.mutedForeground },
  kpiValue: { fontFamily: FONTS.sansBold, fontSize: 23, color: COLORS.foreground, marginTop: 6 },
  kpiHint: { fontFamily: FONTS.sans, fontSize: 12, color: COLORS.subtleForeground, marginTop: 3 },
  sectionTitle: { fontFamily: FONTS.sansBold, fontSize: 16, color: COLORS.foreground },
  stageRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  stageName: { fontFamily: FONTS.sansMedium, fontSize: 13.5, color: COLORS.foreground },
  stageVal: { fontFamily: FONTS.sansSemiBold, fontSize: 13.5, color: COLORS.foreground },
  barTrack: { height: 7, borderRadius: 4, backgroundColor: COLORS.secondary, overflow: "hidden" },
  barFill: { height: 7, borderRadius: 4, backgroundColor: COLORS.primary },
  linkText: { fontFamily: FONTS.sansSemiBold, fontSize: 13, color: COLORS.foreground },
  insightFooterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  emptySmall: { fontFamily: FONTS.sans, fontSize: 13, color: COLORS.mutedForeground },
  callRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  callOutcome: { fontFamily: FONTS.sansMedium, fontSize: 14, color: COLORS.foreground },
  callTime: { fontFamily: FONTS.sans, fontSize: 12, color: COLORS.mutedForeground, marginTop: 2 },
});
