import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, CheckSquare, FolderKanban, History, UserPlus } from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import { canWrite, useOrg } from "@/lib/org";
import { DEAL_STAGES, inr, shortDate, shortDateTime, type DealStage } from "@/lib/format";
import {
  CRM_COLUMNS,
  CRM_TABLE,
  LEAD_STATUSES,
  crmRowLabel,
  crmSingular,
  isCrmSection,
  type CrmSection,
} from "@/lib/crm";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";
import {
  ActionButton,
  AppScreen,
  Card,
  EmptyState,
  NavRow,
  ScreenHeader,
  SkeletonBox,
  StatusBadge,
  triggerHaptic,
} from "@/components/ui/Primitives";
import { triggerDealWonFireworks } from "@/components/motion/PixelFireworks";
import { PlaceCallSheet } from "@/components/ui/PlaceCallSheet";

export default function CrmRecordScreen() {
  const params = useLocalSearchParams<{ section?: string; id?: string }>();
  const section: CrmSection = isCrmSection(params.section) ? params.section : "contacts";
  const id = String(params.id ?? "");
  const { org, role } = useOrg();
  const writable = canWrite(role);
  const qc = useQueryClient();
  const [calling, setCalling] = useState(false);

  const record = useQuery({
    queryKey: ["mobile-crm", org.id, section, id],
    enabled: Boolean(id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from(CRM_TABLE[section])
        .select(CRM_COLUMNS[section])
        .eq("organization_id", org.id)
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as Record<string, unknown> | null;
    },
  });

  const update = useMutation({
    mutationFn: async (patch: Record<string, unknown>) => {
      const { error } = await supabase
        .from(CRM_TABLE[section])
        .update(patch)
        .eq("id", id)
        .eq("organization_id", org.id);
      if (error) throw error;
      return patch;
    },
    onSuccess: (patch) => {
      triggerHaptic(patch.stage === "won" || patch.status === "done" ? "success" : "light");
      if (patch.stage === "won") triggerDealWonFireworks(String(record.data?.title ?? "Deal"));
      void qc.invalidateQueries({ queryKey: ["mobile-crm", org.id] });
      void qc.invalidateQueries({ queryKey: ["mobile-dashboard", org.id] });
    },
  });

  const row = record.data;
  const noun = crmSingular(section);
  const label = row ? crmRowLabel(section, row) : null;
  const phone = row?.phone ? String(row.phone) : "";

  return (
    <AppScreen refreshing={record.isRefetching} onRefresh={() => void record.refetch()}>
      <ScreenHeader
        title={label?.title ?? noun[0]!.toUpperCase() + noun.slice(1)}
        subtitle={label?.sub || undefined}
        showBack
      />

      {record.isLoading ? (
        <SkeletonBox height={160} />
      ) : !row ? (
        <EmptyState
          title={`This ${noun} was not found`}
          description="It may have been deleted or moved to another workspace."
        />
      ) : (
        <>
          <Card style={{ gap: 10 }}>
            {section === "contacts" ? (
              <>
                <Field label="Phone" value={phone || "—"} />
                <Field label="Email" value={String(row.email ?? "—")} />
                <Field label="Status" badge={String(row.status ?? "active")} />
              </>
            ) : section === "leads" ? (
              <>
                <Field label="Phone" value={phone || "—"} />
                <Field label="Email" value={String(row.email ?? "—")} />
                <Field label="Source" value={String(row.source ?? "CRM")} />
                <Field label="Status" badge={String(row.status ?? "new")} />
              </>
            ) : section === "pipeline" ? (
              <>
                <Field label="Value" value={inr(row.value)} />
                <Field label="Stage" badge={String(row.stage ?? "qualification")} />
              </>
            ) : (
              <>
                <Field label="Priority" value={String(row.priority ?? "medium")} />
                <Field label="Due" value={shortDate(row.due_at)} />
                <Field label="Status" badge={String(row.status ?? "open")} />
              </>
            )}
            <Field label="Created" value={shortDateTime(row.created_at)} />
          </Card>

          {phone ? (
            <ActionButton
              label={`Call ${label?.title ?? ""}`.trim()}
              onPress={() => setCalling(true)}
            />
          ) : null}

          {writable && section === "pipeline" ? (
            <Card style={{ gap: 10 }}>
              <Text style={styles.cardTitle}>Move to stage</Text>
              <View style={styles.pillWrap}>
                {DEAL_STAGES.map((st) => (
                  <Pill
                    key={st.value}
                    label={st.label}
                    active={row.stage === st.value}
                    onPress={() => update.mutate({ stage: st.value as DealStage })}
                  />
                ))}
              </View>
            </Card>
          ) : null}

          {writable && section === "leads" ? (
            <Card style={{ gap: 10 }}>
              <Text style={styles.cardTitle}>Lead status</Text>
              <View style={styles.pillWrap}>
                {LEAD_STATUSES.map((st) => (
                  <Pill
                    key={st}
                    label={st}
                    active={row.status === st}
                    onPress={() => update.mutate({ status: st })}
                  />
                ))}
              </View>
            </Card>
          ) : null}

          {writable && section === "tasks" ? (
            <ActionButton
              variant="outline"
              label={row.status === "done" ? "Reopen task" : "Mark as done"}
              onPress={() => update.mutate({ status: row.status === "done" ? "open" : "done" })}
            />
          ) : null}

          <Card style={{ paddingVertical: 4 }}>
            <Text style={[styles.cardTitle, { paddingTop: 10 }]}>Related</Text>
            {section === "contacts" || section === "leads" ? (
              <NavRow
                icon={History}
                title="Call history"
                desc="Past AI calls and transcripts"
                href="/(app)/(tabs)/calls"
              />
            ) : null}
            {section !== "pipeline" ? (
              <NavRow
                icon={FolderKanban}
                title="Pipeline"
                desc="All open deals by stage"
                href={{ pathname: "/(app)/(tabs)/crm", params: { section: "pipeline" } }}
              />
            ) : null}
            {section !== "tasks" ? (
              <NavRow
                icon={CheckSquare}
                title="Tasks"
                desc="Follow-ups for your team"
                href={{ pathname: "/(app)/(tabs)/crm", params: { section: "tasks" } }}
              />
            ) : null}
            {writable ? (
              <NavRow
                icon={UserPlus}
                title={`New ${noun}`}
                href={{ pathname: "/(app)/crm/new", params: { section } }}
              />
            ) : null}
            <NavRow
              icon={Building2}
              title="Projects, companies & meetings"
              desc="Extended CRM records"
              href="/(app)/projects"
              last
            />
          </Card>
        </>
      )}

      <PlaceCallSheet
        visible={calling}
        onClose={() => setCalling(false)}
        initialPhone={phone}
        contactId={section === "contacts" ? id : undefined}
        customerName={label?.title}
      />
    </AppScreen>
  );
}

function Field({ label, value, badge }: { label: string; value?: string; badge?: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {badge ? (
        <StatusBadge value={badge} />
      ) : (
        <Text style={styles.fieldValue} numberOfLines={2}>
          {value}
        </Text>
      )}
    </View>
  );
}

function Pill({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.pill, active && styles.pillActive]}>
      <Text style={[styles.pillText, active && { color: COLORS.primaryForeground }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cardTitle: { fontFamily: FONTS.sansBold, fontSize: 15, color: COLORS.foreground },
  field: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  fieldLabel: { fontFamily: FONTS.sansMedium, fontSize: 13, color: COLORS.mutedForeground },
  fieldValue: {
    flexShrink: 1,
    textAlign: "right",
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.foreground,
  },
  pillWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  pillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  pillText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.foreground,
    textTransform: "capitalize",
  },
});
