import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { PhoneCall } from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import { useOrg } from "@/lib/org";
import { durationLabel, pct } from "@/lib/call-insights";
import { shortDateTime } from "@/lib/format";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";
import {
  AppScreen,
  Card,
  EmptyState,
  InputField,
  SegmentedTabs,
  SkeletonBox,
  StatusBadge,
  triggerHaptic,
} from "@/components/ui/Primitives";
import { AppTopNav, PageHeading } from "@/components/ui/AppTopNav";
import { LivePulseDot, MotionPressable } from "@/components/motion/RiseIn";
import { WaveformPinPlayer } from "@/components/motion/WaveformPinPlayer";
import { PlaceCallSheet } from "@/components/ui/PlaceCallSheet";

type CallsMode = "live" | "history" | "recordings";

type CallItem = {
  id: string;
  phone: string | null;
  status: string;
  duration_seconds: number;
  outcome: string | null;
  summary: string | null;
  transcript: string | null;
  recording_path: string | null;
  created_at: string;
  contact: { first_name: string; last_name: string | null } | null;
  campaign: { name: string } | null;
};

export default function CallsScreen() {
  const { org } = useOrg();
  const [mode, setMode] = useState<CallsMode>("live");
  const [statusFilter, setStatusFilter] = useState<"all" | "completed" | "failed">("all");
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [callOpen, setCallOpen] = useState(false);
  const [redialTarget, setRedialTarget] = useState<{ phone: string; name?: string } | null>(null);

  const liveQuery = useQuery({
    queryKey: ["mobile-live-calls", org.id],
    refetchInterval: mode === "live" ? 5000 : false,
    queryFn: async () => {
      const [campaigns, calls] = await Promise.all([
        supabase
          .from("call_campaigns")
          .select("id, name, status, target_count, allowed_start_time, allowed_end_time")
          .eq("organization_id", org.id)
          .in("status", ["launching", "scheduled", "running", "paused"])
          .order("created_at", { ascending: false }),
        supabase
          .from("calls")
          .select("id, phone, status, duration_seconds, outcome, summary, transcript, recording_path, created_at, contact:contacts(first_name, last_name), campaign:call_campaigns(name)")
          .eq("organization_id", org.id)
          .order("created_at", { ascending: false })
          .limit(80),
      ]);
      if (campaigns.error) throw campaigns.error;
      if (calls.error) throw calls.error;
      return {
        campaigns: campaigns.data ?? [],
        calls: (calls.data ?? []) as unknown as CallItem[],
      };
    },
  });

  async function loadRecordingUrl(call: CallItem) {
    if (!call.recording_path || signedUrls[call.id]) return;
    if (!call.recording_path.startsWith(`${org.id}/`)) return;
    const { data } = await supabase.storage
      .from("call-recordings")
      .createSignedUrl(call.recording_path, 3600);
    if (data?.signedUrl) {
      setSignedUrls((prev) => ({ ...prev, [call.id]: data.signedUrl }));
    }
  }

  const allCalls = liveQuery.data?.calls ?? [];
  const activeCalls = allCalls.filter((c) => c.status === "queued" || c.status === "in_progress");
  const filteredCalls = allCalls.filter((c) => {
    if (mode === "history" && statusFilter !== "all" && c.status !== statusFilter) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const name = `${c.contact?.first_name ?? ""} ${c.contact?.last_name ?? ""}`.toLowerCase();
    return name.includes(q) || (c.phone ?? "").toLowerCase().includes(q) || (c.outcome ?? "").toLowerCase().includes(q);
  });
  const recordingCalls = filteredCalls.filter((c) => Boolean(c.recording_path));

  const displayName = (c: CallItem) =>
    c.contact ? `${c.contact.first_name} ${c.contact.last_name ?? ""}`.trim() : c.phone ?? "Unknown";

  return (
    <AppScreen refreshing={liveQuery.isRefetching} onRefresh={() => void liveQuery.refetch()}>
      <AppTopNav />

      <PageHeading
        title="Calls"
        subtitle="Live dialing, transcripts & recordings."
        right={
          <MotionPressable
            onPress={() => {
              triggerHaptic();
              setRedialTarget(null);
              setCallOpen(true);
            }}
            style={styles.headerDialBtn}
          >
            <PhoneCall size={14} color={COLORS.primaryForeground} />
          </MotionPressable>
        }
      />

      <SegmentedTabs
        items={[
          { key: "live", label: `Live (${activeCalls.length})` },
          { key: "history", label: `History (${allCalls.length})` },
          { key: "recordings", label: `Recordings (${allCalls.filter((c) => c.recording_path).length})` },
        ]}
        value={mode}
        onChange={setMode}
      />

      {mode !== "live" ? (
        <View style={{ gap: 8 }}>
          <InputField
            placeholder="Search name, number, or outcome…"
            value={query}
            onChangeText={setQuery}
          />
          {mode === "history" ? (
            <View style={{ flexDirection: "row", gap: 6 }}>
              {(["all", "completed", "failed"] as const).map((st) => {
                const active = statusFilter === st;
                return (
                  <Pressable
                    key={st}
                    onPress={() => {
                      triggerHaptic();
                      setStatusFilter(st);
                    }}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                  >
                    <Text style={[styles.filterText, active && { color: COLORS.primaryForeground }]}>
                      {st === "all" ? "All calls" : st}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>
      ) : null}

      {liveQuery.isLoading ? (
        <SkeletonBox height={110} />
      ) : mode === "live" ? (
        <>
          <Card style={{ gap: 10 }}>
            <View style={styles.liveTop}>
              <LivePulseDot />
              <Text style={styles.sectionTitle}>Active campaigns ({liveQuery.data?.campaigns.length ?? 0})</Text>
              <Pressable onPress={() => router.push("/(app)/campaigns")} style={{ marginLeft: "auto" }}>
                <Text style={styles.linkText}>All campaigns →</Text>
              </Pressable>
            </View>
            {!liveQuery.data?.campaigns.length ? (
              <Text style={styles.muted}>No active campaigns right now.</Text>
            ) : (
              liveQuery.data.campaigns.map((camp) => (
                <Pressable
                  key={camp.id}
                  onPress={() => router.push(`/(app)/campaign/${camp.id}`)}
                  style={styles.campaignRow}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>{camp.name}</Text>
                    <Text style={styles.muted}>
                      {camp.target_count ?? 0} targets · {camp.allowed_start_time}–{camp.allowed_end_time}
                    </Text>
                  </View>
                  <StatusBadge value={camp.status} />
                </Pressable>
              ))
            )}
          </Card>

          <Card style={{ gap: 10 }}>
            <Text style={styles.sectionTitle}>Dialing now ({activeCalls.length})</Text>
            {activeCalls.length === 0 ? (
              <EmptyState
                title="No calls in progress"
                description="Tap Dial above to start an outbound AI call with consent confirmation."
              />
            ) : (
              activeCalls.map((c) => (
                <View key={c.id} style={styles.callRow}>
                  <PhoneCall size={16} color={COLORS.warning} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>{displayName(c)}</Text>
                    <Text style={styles.muted}>{c.phone}</Text>
                  </View>
                  <StatusBadge value={c.status} />
                </View>
              ))
            )}
          </Card>
        </>
      ) : mode === "history" ? (
        filteredCalls.length === 0 ? (
          <EmptyState title="No calls match" description="Try clearing the search query." />
        ) : (
          filteredCalls.map((c) => {
            const open = expandedId === c.id;
            return (
              <Pressable key={c.id} onPress={() => setExpandedId(open ? null : c.id)}>
                <Card style={{ gap: 8 }}>
                  <View style={styles.callRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>{displayName(c)}</Text>
                      <Text style={styles.muted}>
                        {shortDateTime(c.created_at)} · {durationLabel(c.duration_seconds)}
                      </Text>
                    </View>
                    <StatusBadge value={c.status} />
                    {c.phone ? (
                      <Pressable
                        onPress={() => {
                          triggerHaptic();
                          setRedialTarget({ phone: c.phone!, name: displayName(c) });
                          setCallOpen(true);
                        }}
                        style={styles.redialBtn}
                      >
                        <PhoneCall size={13} color={COLORS.foreground} />
                      </Pressable>
                    ) : null}
                  </View>
                  {open ? (
                    <View style={styles.transcriptBox}>
                      <Text style={styles.transcriptLabel}>Summary / Transcript</Text>
                      <Text style={styles.transcriptText}>
                        {c.summary || c.transcript || "No transcript stored for this call."}
                      </Text>
                    </View>
                  ) : null}
                </Card>
              </Pressable>
            );
          })
        )
      ) : recordingCalls.length === 0 ? (
        <EmptyState title="No recordings yet" description="Completed calls with audio appear here." />
      ) : (
        recordingCalls.map((c) => {
          const url = signedUrls[c.id];
          return (
            <Card key={c.id} style={{ gap: 10 }}>
              <View style={styles.callRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>{displayName(c)}</Text>
                  <Text style={styles.muted}>
                    {shortDateTime(c.created_at)} · {durationLabel(c.duration_seconds)}
                  </Text>
                </View>
                {!url ? (
                  <Pressable onPress={() => void loadRecordingUrl(c)} style={styles.loadAudioBtn}>
                    <Text style={styles.loadAudioText}>Load audio</Text>
                  </Pressable>
                ) : (
                  <StatusBadge value="ready" />
                )}
              </View>
              <WaveformPinPlayer
                sourceUrl={url}
                seed={c.id}
                durationSeconds={c.duration_seconds}
              />
            </Card>
          );
        })
      )}

      <PlaceCallSheet
        visible={callOpen}
        onClose={() => {
          setCallOpen(false);
          setRedialTarget(null);
        }}
        initialPhone={redialTarget?.phone ?? ""}
        customerName={redialTarget?.name}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: "row", alignItems: "center", gap: 6 },
  filterChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.secondary,
  },
  filterChipActive: { backgroundColor: COLORS.primary },
  filterText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.foreground,
    textTransform: "capitalize",
  },
  redialBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  headerDialBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  liveTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  sectionTitle: { fontFamily: FONTS.sansBold, fontSize: 15, color: COLORS.foreground },
  linkText: { fontFamily: FONTS.sansSemiBold, fontSize: 12.5, color: COLORS.foreground },
  muted: { fontFamily: FONTS.sans, fontSize: 12.5, color: COLORS.mutedForeground },
  itemTitle: { fontFamily: FONTS.sansSemiBold, fontSize: 14, color: COLORS.foreground },
  campaignRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  callRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  transcriptBox: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.md,
    padding: 10,
    gap: 4,
  },
  transcriptLabel: { fontFamily: FONTS.sansSemiBold, fontSize: 11.5, color: COLORS.mutedForeground },
  transcriptText: { fontFamily: FONTS.sans, fontSize: 13, lineHeight: 19, color: COLORS.foreground },
  loadAudioBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primary,
  },
  loadAudioText: { fontFamily: FONTS.sansSemiBold, fontSize: 12, color: COLORS.primaryForeground },
});
