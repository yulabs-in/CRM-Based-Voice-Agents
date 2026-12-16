import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PhoneCall, ShieldCheck, X } from "lucide-react-native";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";
import { ActionButton, InputField, triggerHaptic } from "./Primitives";
import { useOrg } from "@/lib/org";
import { supabase } from "@/lib/supabase";
import { callMobileBridge } from "@/lib/api";
import { normalizePhoneNumber } from "@/lib/dnc";

type AgentOption = {
  id: string;
  name: string;
  status: string;
  language: string;
};

export function PlaceCallSheet({
  visible,
  onClose,
  initialPhone = "",
  contactId,
  customerName,
}: {
  visible: boolean;
  onClose: () => void;
  initialPhone?: string;
  contactId?: string;
  customerName?: string;
}) {
  const { org } = useOrg();
  const qc = useQueryClient();
  const [phone, setPhone] = useState(initialPhone);
  const [agentId, setAgentId] = useState<string | null>(null);
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  const agentsQuery = useQuery({
    queryKey: ["mobile-active-agents", org.id],
    enabled: visible,
    queryFn: async (): Promise<AgentOption[]> => {
      const { data, error: err } = await supabase
        .from("voice_agents")
        .select("id, name, status, language")
        .eq("organization_id", org.id)
        .eq("status", "active")
        .order("created_at", { ascending: false });
      if (err) throw err;
      return (data ?? []) as AgentOption[];
    },
  });

  const activeAgents = agentsQuery.data ?? [];
  const chosenAgentId = agentId ?? activeAgents[0]?.id ?? null;

  async function placeCall() {
    setError(null);
    setResultMsg(null);
    const e164 = normalizePhoneNumber(phone || initialPhone);
    if (!e164) {
      setError("Enter a valid phone number (e.g. 98765 43210 or +919876543210)");
      return;
    }
    if (!chosenAgentId) {
      setError("Create and activate a voice agent first");
      return;
    }
    if (!consentConfirmed) {
      setError("Confirm contact calling consent before dialing");
      return;
    }

    setBusy(true);
    try {
      await callMobileBridge("start_call", {
        organizationId: org.id,
        agentId: chosenAgentId,
        phone: e164,
        contactId: contactId ?? null,
        customerName: customerName ?? null,
        consentConfirmed: true,
      });
      triggerHaptic("success");
      setResultMsg(`Call queued to ${e164}`);
      void qc.invalidateQueries({ queryKey: ["mobile-live-calls", org.id] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not queue call");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <PhoneCall size={18} color={COLORS.foreground} />
              <Text style={styles.sheetTitle}>Place outbound AI call</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={18} color={COLORS.foreground} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 12 }}>
            <InputField
              label="Recipient phone"
              placeholder="+91 98765 43210"
              value={phone || initialPhone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              mono
            />

            <View style={{ gap: 6 }}>
              <Text style={styles.sectionLabel}>Active voice agent</Text>
              {activeAgents.length === 0 ? (
                <Text style={styles.helperText}>
                  No active voice agents yet. Create or activate one in Agent Builder.
                </Text>
              ) : (
                <View style={styles.chipWrap}>
                  {activeAgents.map((a) => {
                    const selected = a.id === chosenAgentId;
                    return (
                      <Pressable
                        key={a.id}
                        onPress={() => {
                          triggerHaptic();
                          setAgentId(a.id);
                        }}
                        style={[styles.agentChip, selected && styles.agentChipActive]}
                      >
                        <Text
                          style={[
                            styles.agentChipText,
                            selected && { color: COLORS.primaryForeground },
                          ]}
                        >
                          {a.name} ({a.language})
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>

            <View style={styles.consentRow}>
              <ShieldCheck size={18} color={COLORS.success} />
              <Text style={styles.consentText}>
                Contact consented to receive this call and is checked against DNC.
              </Text>
              <Switch
                value={consentConfirmed}
                onValueChange={setConsentConfirmed}
                trackColor={{ false: COLORS.borderStrong, true: COLORS.primary }}
              />
            </View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            {resultMsg ? <Text style={styles.successText}>{resultMsg}</Text> : null}

            <ActionButton
              label={busy ? "Queueing call..." : "Start call"}
              onPress={placeCall}
              loading={busy}
              disabled={!chosenAgentId || !consentConfirmed}
            />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(10,10,10,0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: 20,
    maxHeight: "82%",
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  sheetTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 17,
    color: COLORS.foreground,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.foreground,
  },
  helperText: {
    fontFamily: FONTS.sans,
    fontSize: 13,
    color: COLORS.mutedForeground,
  },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  agentChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  agentChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  agentChipText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.foreground,
  },
  consentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
  },
  consentText: {
    flex: 1,
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    color: COLORS.foreground,
  },
  errorText: { fontFamily: FONTS.sansMedium, fontSize: 13, color: COLORS.destructive },
  successText: { fontFamily: FONTS.sansSemiBold, fontSize: 13, color: COLORS.success },
});
