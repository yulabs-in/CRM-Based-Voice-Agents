import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Check, Megaphone, ChevronRight, PhoneCall, Plus } from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import { canWrite, useOrg } from "@/lib/org";
import { inr, shortDate } from "@/lib/format";
import { CRM_SECTIONS, crmSingular, isCrmSection, type CrmSection } from "@/lib/crm";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";
import {
  AppScreen,
  Card,
  EmptyState,
  InputField,
  NavRow,
  SegmentedTabs,
  SkeletonBox,
  StatusBadge,
  triggerHaptic,
} from "@/components/ui/Primitives";
import { AppTopNav, PageHeading } from "@/components/ui/AppTopNav";
import { MotionPressable } from "@/components/motion/RiseIn";
import { PlaceCallSheet } from "@/components/ui/PlaceCallSheet";

const SECTIONS = CRM_SECTIONS.map(({ key, label }) => ({ key, label }));

export default function CrmScreen() {
  const { org, role } = useOrg();
  const qc = useQueryClient();
  const writable = canWrite(role);
  const params = useLocalSearchParams<{ section?: string }>();
  const [section, setSection] = useState<CrmSection>(
    isCrmSection(params.section) ? params.section : "contacts",
  );
  // Links from other pages (e.g. a record's "Related" list) can open a specific tab.
  useEffect(() => {
    if (isCrmSection(params.section)) setSection(params.section);
  }, [params.section]);
  const [search, setSearch] = useState("");
  const [callTarget, setCallTarget] = useState<{
    phone: string;
    contactId?: string;
    name?: string;
  } | null>(null);

  function openRecord(id: string) {
    triggerHaptic();
    router.push({ pathname: "/(app)/crm/[section]/[id]", params: { section, id } });
  }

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
                router.push({ pathname: "/(app)/crm/new", params: { section } });
              }}
              style={styles.headerPlusBtn}
            >
              <Plus size={16} color={COLORS.primaryForeground} />
            </MotionPressable>
          ) : undefined
        }
      />

      <SegmentedTabs items={SECTIONS} value={section} onChange={setSection} />

      <InputField placeholder={`Search ${section}…`} value={search} onChangeText={setSearch} />

      {listQuery.isLoading ? (
        <SkeletonBox height={100} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={`No ${section} found`}
          description={
            writable
              ? `Tap + to add a ${crmSingular(section)}.`
              : "Records your team adds will show here."
          }
        />
      ) : section === "pipeline" ? (
        filtered.map((d) => {
          const id = String(d.id);
          return (
            <MotionPressable key={id} scaleTo={0.98} onPress={() => openRecord(id)}>
              <Card style={styles.rowCard}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.itemTitle} numberOfLines={1}>
                    {String(d.title ?? "Untitled deal")}
                  </Text>
                  <Text style={styles.meta}>{inr(d.value)}</Text>
                </View>
                <StatusBadge value={String(d.stage ?? "qualification")} />
                <ChevronRight size={16} color={COLORS.mutedForeground} />
              </Card>
            </MotionPressable>
          );
        })
      ) : (
        filtered.map((row) => {
          const id = String(row.id);
          if (section === "contacts") {
            const full = `${String(row.first_name ?? "")} ${String(row.last_name ?? "")}`.trim();
            const phone = row.phone ? String(row.phone) : "";
            return (
              <MotionPressable key={id} scaleTo={0.98} onPress={() => openRecord(id)}>
                <Card style={styles.rowCard}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.itemTitle} numberOfLines={1}>
                      {full || "Contact"}
                    </Text>
                    <Text style={styles.meta}>
                      {phone || String(row.email ?? "No contact info")}
                    </Text>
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
              </MotionPressable>
            );
          }

          if (section === "leads") {
            const phone = row.phone ? String(row.phone) : "";
            const name = String(row.name ?? "Lead");
            const curStatus = String(row.status ?? "new");
            return (
              <MotionPressable key={id} scaleTo={0.98} onPress={() => openRecord(id)}>
                <Card style={styles.rowCard}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.itemTitle} numberOfLines={1}>
                      {name}
                    </Text>
                    <Text style={styles.meta} numberOfLines={1}>
                      {phone || String(row.email ?? "No phone")} · {String(row.source ?? "CRM")}
                    </Text>
                  </View>
                  <StatusBadge value={curStatus} />
                  {phone ? (
                    <Pressable
                      onPress={() => setCallTarget({ phone, name })}
                      style={styles.callIconBtn}
                    >
                      <PhoneCall size={15} color={COLORS.primaryForeground} />
                    </Pressable>
                  ) : null}
                </Card>
              </MotionPressable>
            );
          }

          const done = row.status === "done";
          return (
            <MotionPressable key={id} scaleTo={0.98} onPress={() => openRecord(id)}>
              <Card style={styles.rowCard}>
                <Pressable
                  hitSlop={8}
                  accessibilityLabel={done ? "Reopen task" : "Mark task done"}
                  onPress={() => writable && toggleTask.mutate({ id, done: !done })}
                  style={[styles.checkBox, done && styles.checkBoxDone]}
                >
                  {done ? <Check size={13} color={COLORS.primaryForeground} /> : null}
                </Pressable>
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
            </MotionPressable>
          );
        })
      )}

      <Card style={{ paddingVertical: 4 }}>
        <NavRow
          icon={Building2}
          title="Projects & companies"
          desc="Extended CRM records"
          href="/(app)/projects"
        />
        <NavRow
          icon={Megaphone}
          title="Campaigns"
          desc="Call lists built from your contacts"
          href="/(app)/campaigns"
          last
        />
      </Card>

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
  headerPlusBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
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
});
