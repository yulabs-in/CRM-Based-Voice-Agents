import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronRight, PhoneCall, Plus, X } from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import { canWrite, useOrg } from "@/lib/org";
import { DEAL_STAGES, inr, shortDate, type DealStage } from "@/lib/format";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";
import {
  ActionButton,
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
import { MotionPressable } from "@/components/motion/RiseIn";
import { triggerDealWonFireworks } from "@/components/motion/PixelFireworks";
import { PlaceCallSheet } from "@/components/ui/PlaceCallSheet";

type CrmSection = "contacts" | "leads" | "pipeline" | "tasks";

const SECTIONS: { key: CrmSection; label: string }[] = [
  { key: "contacts", label: "Contacts" },
  { key: "leads", label: "Leads" },
  { key: "pipeline", label: "Pipeline" },
  { key: "tasks", label: "Tasks" },
];

export default function CrmScreen() {
  const { org, role } = useOrg();
  const qc = useQueryClient();
  const writable = canWrite(role);
  const [section, setSection] = useState<CrmSection>("contacts");
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [callTarget, setCallTarget] = useState<{ phone: string; contactId?: string; name?: string } | null>(null);

  const [f1, setF1] = useState("");
  const [f2, setF2] = useState("");
  const [f3, setF3] = useState("");

  const listQuery = useQuery({
    queryKey: ["mobile-crm", org.id, section],
    queryFn: async () => {
      if (section === "contacts") {
        const { data, error } = await supabase
          .from("contacts")
          .select("id, first_name, last_name, phone, email, status")
          .eq("organization_id", org.id)
          .order("created_at", { ascending: false })
          .limit(80);
        if (error) throw error;
        return data ?? [];
      }
      if (section === "leads") {
        const { data, error } = await supabase
          .from("leads")
          .select("id, name, phone, email, source, status")
          .eq("organization_id", org.id)
          .order("created_at", { ascending: false })
          .limit(80);
        if (error) throw error;
        return data ?? [];
      }
      if (section === "pipeline") {
        const { data, error } = await supabase
          .from("deals")
          .select("id, title, stage, value, created_at")
          .eq("organization_id", org.id)
          .order("created_at", { ascending: false })
          .limit(80);
        if (error) throw error;
        return data ?? [];
      }
      const { data, error } = await supabase
        .from("tasks")
        .select("id, title, status, priority, due_at")
        .eq("organization_id", org.id)
        .order("created_at", { ascending: false })
        .limit(80);
      if (error) throw error;
      return data ?? [];
    },
  });

  const stageMutation = useMutation({
    mutationFn: async ({ id, stage, title }: { id: string; stage: DealStage; title: string }) => {
      const { error } = await supabase
        .from("deals")
        .update({ stage })
        .eq("id", id)
        .eq("organization_id", org.id);
      if (error) throw error;
      return { stage, title };
    },
    onSuccess: ({ stage, title }) => {
      if (stage === "won") triggerDealWonFireworks(title);
      void qc.invalidateQueries({ queryKey: ["mobile-crm", org.id] });
      void qc.invalidateQueries({ queryKey: ["mobile-dashboard", org.id] });
    },
  });

  const toggleTask = useMutation({
    mutationFn: async ({ id, done }: { id: string; done: boolean }) => {
      const { error } = await supabase
        .from("tasks")
        .update({ status: done ? "done" : "open" })
        .eq("id", id)
        .eq("organization_id", org.id);
      if (error) throw error;
    },
    onSuccess: () => {
      triggerHaptic("success");
      void qc.invalidateQueries({ queryKey: ["mobile-crm", org.id, "tasks"] });
    },
  });

  const leadStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from("leads")
        .update({ status })
        .eq("id", id)
        .eq("organization_id", org.id);
      if (error) throw error;
    },
    onSuccess: () => {
      triggerHaptic();
      void qc.invalidateQueries({ queryKey: ["mobile-crm", org.id, "leads"] });
    },
  });

  const addRecord = useMutation({
    mutationFn: async () => {
      if (section === "contacts") {
        const [first_name, ...rest] = f1.trim().split(/\s+/);
        const { error } = await supabase.from("contacts").insert({
          organization_id: org.id,
          first_name: first_name || "Contact",
          last_name: rest.join(" ") || null,
          phone: f2.trim() || null,
          email: f3.trim() || null,
          status: "active",
        });
        if (error) throw error;
      } else if (section === "leads") {
        const { error } = await supabase.from("leads").insert({
          organization_id: org.id,
          name: f1.trim() || "New Lead",
          phone: f2.trim() || null,
          source: f3.trim() || "mobile",
          status: "new",
        });
        if (error) throw error;
      } else if (section === "pipeline") {
        const { error } = await supabase.from("deals").insert({
          organization_id: org.id,
          title: f1.trim() || "New Deal",
          value: Number(f2.replace(/[^0-9.]/g, "")) || 0,
          stage: "qualification",
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.from("tasks").insert({
          organization_id: org.id,
          title: f1.trim() || "Follow up",
          priority: "medium",
          status: "open",
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      triggerHaptic("success");
      setF1("");
      setF2("");
      setF3("");
      setAddOpen(false);
      void qc.invalidateQueries({ queryKey: ["mobile-crm", org.id] });
    },
  });

  const rows = (listQuery.data ?? []) as Record<string, unknown>[];
  const filtered = rows.filter((row) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return JSON.stringify(row).toLowerCase().includes(q);
  });

  return (
    <AppScreen refreshing={listQuery.isRefetching} onRefresh={() => void listQuery.refetch()}>
      <AppTopNav
        onModeSwitch={(next) => {
          if (next === "voice") router.replace("/(app)/(tabs)/agent-builder");
        }}
      />

      <PageHeading
        title="CRM"
        subtitle="Contacts, leads & pipeline."
        right={
          writable ? (
            <MotionPressable
              onPress={() => {
                triggerHaptic();
                setAddOpen(true);
              }}
              style={styles.headerPlusBtn}
            >
              <Plus size={16} color={COLORS.primaryForeground} />
            </MotionPressable>
          ) : undefined
        }
      />

      <SegmentedTabs items={SECTIONS} value={section} onChange={setSection} />

      <InputField
        placeholder={`Search ${section}…`}
        value={search}
        onChangeText={setSearch}
      />

      {listQuery.isLoading ? (
        <SkeletonBox height={100} />
      ) : filtered.length === 0 ? (
        <EmptyState title={`No ${section} found`} description="Tap Add above to create a new record." />
      ) : section === "pipeline" ? (
        <View style={{ gap: 14 }}>
          {filtered.map((d) => {
            const id = String(d.id);
            const title = String(d.title ?? "Untitled deal");
            return (
              <Card key={id} style={{ gap: 12 }}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>{title}</Text>
                    <Text style={styles.meta}>{inr(d.value)}</Text>
                  </View>
                  <StatusBadge value={String(d.stage ?? "qualification")} />
                </View>
                {writable ? (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                    {DEAL_STAGES.map((st) => {
                      const active = d.stage === st.value;
                      return (
                        <Pressable
                          key={st.value}
                          onPress={() => stageMutation.mutate({ id, stage: st.value, title })}
                          style={[styles.stagePill, active && styles.stagePillActive]}
                        >
                          <Text
                            style={[
                              styles.stagePillText,
                              active && { color: COLORS.primaryForeground },
                            ]}
                          >
                            {st.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                ) : null}
              </Card>
            );
          })}
        </View>
      ) : (
        filtered.map((row) => {
          const id = String(row.id);
          if (section === "contacts") {
            const full = `${String(row.first_name ?? "")} ${String(row.last_name ?? "")}`.trim();
            const phone = row.phone ? String(row.phone) : "";
            return (
              <Card key={id} style={styles.rowCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>{full || "Contact"}</Text>
                  <Text style={styles.meta}>{phone || String(row.email ?? "No contact info")}</Text>
                </View>
                <StatusBadge value={String(row.status ?? "active")} />
                {phone ? (
                  <Pressable
                    onPress={() => setCallTarget({ phone, contactId: id, name: full })}
                    style={styles.callIconBtn}
                  >
                    <PhoneCall size={15} color={COLORS.primaryForeground} />
                  </Pressable>
                ) : null}
              </Card>
            );
          }

          if (section === "leads") {
            const phone = row.phone ? String(row.phone) : "";
            const name = String(row.name ?? "Lead");
            const curStatus = String(row.status ?? "new");
            return (
              <Card key={id} style={{ gap: 10 }}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>{name}</Text>
                    <Text style={styles.meta}>
                      {phone || String(row.email ?? "No phone")} · {String(row.source ?? "CRM")}
                    </Text>
                  </View>
                  <View style={styles.headerActions}>
                    <StatusBadge value={curStatus} />
                    {phone ? (
                      <Pressable
                        onPress={() => setCallTarget({ phone, name })}
                        style={styles.callIconBtn}
                      >
                        <PhoneCall size={15} color={COLORS.primaryForeground} />
                      </Pressable>
                    ) : null}
                  </View>
                </View>
                {writable ? (
                  <View style={styles.leadStageRow}>
                    {(["new", "contacted", "qualified"] as const).map((st) => {
                      const active = curStatus === st;
                      return (
                        <Pressable
                          key={st}
                          onPress={() => leadStatusMutation.mutate({ id, status: st })}
                          style={[styles.stagePill, active && styles.stagePillActive]}
                        >
                          <Text
                            style={[
                              styles.stagePillText,
                              { textTransform: "capitalize" },
                              active && { color: COLORS.primaryForeground },
                            ]}
                          >
                            {st}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}
              </Card>
            );
          }

          const done = row.status === "done";
          return (
            <Pressable
              key={id}
              onPress={() => writable && toggleTask.mutate({ id, done: !done })}
            >
              <Card style={styles.rowCard}>
                <View style={[styles.checkBox, done && styles.checkBoxDone]}>
                  {done ? <Check size={13} color={COLORS.primaryForeground} /> : null}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.itemTitle, done && styles.strike]}>
                    {String(row.title ?? "Task")}
                  </Text>
                  <Text style={styles.meta}>
                    {String(row.priority ?? "medium")} · {shortDate(row.due_at)}
                  </Text>
                </View>
                <StatusBadge value={String(row.status ?? "open")} />
              </Card>
            </Pressable>
          );
        })
      )}

      <MotionPressable
        scaleTo={0.98}
        onPress={() => router.push("/(app)/projects")}
      >
        <Card style={styles.rowCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.itemTitle}>Projects, Companies, Orders & Meetings</Text>
            <Text style={styles.meta}>Open extended CRM records cleanly</Text>
          </View>
          <ChevronRight size={17} color={COLORS.mutedForeground} />
        </Card>
      </MotionPressable>

      <Modal visible={addOpen} animationType="slide" transparent onRequestClose={() => setAddOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>New {section.slice(0, -1)}</Text>
              <Pressable onPress={() => setAddOpen(false)}>
                <X size={20} color={COLORS.foreground} />
              </Pressable>
            </View>
            <InputField
              label={section === "pipeline" || section === "tasks" ? "Title" : "Name"}
              value={f1}
              onChangeText={setF1}
              placeholder="Enter value…"
            />
            {section !== "tasks" ? (
              <InputField
                label={section === "pipeline" ? "Value (INR)" : "Phone"}
                value={f2}
                onChangeText={setF2}
                placeholder={section === "pipeline" ? "25000" : "+91 98765 43210"}
              />
            ) : null}
            {section === "contacts" || section === "leads" ? (
              <InputField
                label={section === "contacts" ? "Email" : "Source"}
                value={f3}
                onChangeText={setF3}
                placeholder="Optional"
              />
            ) : null}
            <ActionButton
              label={addRecord.isPending ? "Saving…" : "Save"}
              onPress={() => addRecord.mutate()}
              loading={addRecord.isPending}
            />
          </View>
        </View>
      </Modal>

      <PlaceCallSheet
        visible={Boolean(callTarget)}
        onClose={() => setCallTarget(null)}
        initialPhone={callTarget?.phone ?? ""}
        contactId={callTarget?.contactId}
        customerName={callTarget?.name}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: "row", alignItems: "center", gap: 6 },
  leadStageRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  headerPlusBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardTitle: { fontFamily: FONTS.sansBold, fontSize: 16, color: COLORS.foreground },
  itemTitle: { fontFamily: FONTS.sansSemiBold, fontSize: 14.5, color: COLORS.foreground },
  meta: { fontFamily: FONTS.sans, fontSize: 12.5, color: COLORS.mutedForeground, marginTop: 2 },
  rowCard: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  callIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  stagePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.secondary,
  },
  stagePillActive: { backgroundColor: COLORS.primary },
  stagePillText: { fontFamily: FONTS.sansMedium, fontSize: 12, color: COLORS.foreground },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  checkBoxDone: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  strike: { textDecorationLine: "line-through", color: COLORS.mutedForeground },
  backdrop: { flex: 1, backgroundColor: "rgba(10,10,10,0.45)", justifyContent: "flex-end" },
  sheet: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: 20,
    gap: 12,
  },
});
