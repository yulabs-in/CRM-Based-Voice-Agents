import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldAlert } from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import { canWrite, isAdmin, useOrg } from "@/lib/org";
import { maskDncPhone, normalizePhoneNumber } from "@/lib/dnc";
import { shortDate } from "@/lib/format";
import { COLORS, FONTS } from "@/theme/tokens";
import {
  ActionButton,
  AppScreen,
  Card,
  EmptyState,
  InputField,
  ScreenHeader,
  SkeletonBox,
  StatusBadge,
  triggerHaptic,
} from "@/components/ui/Primitives";

export default function DncScreen() {
  const { org, role, userId } = useOrg();
  const qc = useQueryClient();
  const [phone, setPhone] = useState("");
  const [reason, setReason] = useState("");
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const fullView = isAdmin(role);

  const dnc = useQuery({
    queryKey: ["mobile-dnc", org.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("dnc_numbers")
        .select("id, phone, source, reason, created_at")
        .eq("organization_id", org.id)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data ?? [];
    },
  });

  const addDnc = useMutation({
    mutationFn: async () => {
      const e164 = normalizePhoneNumber(phone);
      if (!e164) throw new Error("Enter a valid E.164 or 10-digit Indian phone number");
      const { error } = await supabase.from("dnc_numbers").insert({
        organization_id: org.id,
        phone: e164,
        source: "manual",
        reason: reason.trim() || "Requested no further calls",
        added_by: userId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      triggerHaptic("success");
      setPhone("");
      setReason("");
      setErrMsg(null);
      void qc.invalidateQueries({ queryKey: ["mobile-dnc", org.id] });
    },
    onError: (e) => {
      setErrMsg(e instanceof Error ? e.message : "Could not add DNC number");
    },
  });

  return (
    <AppScreen refreshing={dnc.isRefetching} onRefresh={() => void dnc.refetch()}>
      <ScreenHeader
        title="Do Not Contact"
        subtitle="Blocked numbers refused across all calls and campaigns."
        showBack
      />

      {canWrite(role) ? (
        <Card style={{ gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <ShieldAlert size={16} color={COLORS.destructive} />
            <Text style={styles.cardTitle}>Block a phone number</Text>
          </View>
          <InputField
            label="Phone number"
            placeholder="+91 98765 43210"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            mono
          />
          <InputField
            label="Reason"
            placeholder="Customer requested opt-out"
            value={reason}
            onChangeText={setReason}
          />
          {errMsg ? <Text style={styles.err}>{errMsg}</Text> : null}
          <ActionButton
            label="Add to Do Not Contact"
            variant="danger"
            onPress={() => addDnc.mutate()}
            loading={addDnc.isPending}
          />
        </Card>
      ) : null}

      {dnc.isLoading ? (
        <SkeletonBox height={90} />
      ) : !dnc.data?.length ? (
        <EmptyState title="No blocked numbers" description="Opt-outs and DND imports appear here." />
      ) : (
        dnc.data.map((row) => (
          <Card key={row.id} style={styles.itemRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.phone}>{maskDncPhone(row.phone, fullView)}</Text>
              <Text style={styles.meta}>
                {row.reason || "Blocked"} · {shortDate(row.created_at)}
              </Text>
            </View>
            <StatusBadge value={row.source} />
          </Card>
        ))
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  cardTitle: { fontFamily: FONTS.sansBold, fontSize: 15, color: COLORS.foreground },
  err: { fontFamily: FONTS.sansMedium, fontSize: 12.5, color: COLORS.destructive },
  itemRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  phone: { fontFamily: FONTS.monoMedium, fontSize: 14, color: COLORS.foreground },
  meta: { fontFamily: FONTS.sans, fontSize: 12, color: COLORS.mutedForeground, marginTop: 2 },
});
