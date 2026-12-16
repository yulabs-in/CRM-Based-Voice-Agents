import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useOrg } from "@/lib/org";
import { crmSingular, isCrmSection, type CrmSection } from "@/lib/crm";
import { COLORS, FONTS } from "@/theme/tokens";
import {
  ActionButton,
  AppScreen,
  Card,
  InputField,
  ScreenHeader,
  triggerHaptic,
} from "@/components/ui/Primitives";

export default function NewCrmRecordScreen() {
  const params = useLocalSearchParams<{ section?: string }>();
  const section: CrmSection = isCrmSection(params.section) ? params.section : "contacts";
  const { org } = useOrg();
  const qc = useQueryClient();
  const [f1, setF1] = useState("");
  const [f2, setF2] = useState("");
  const [f3, setF3] = useState("");

  const save = useMutation({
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
      void qc.invalidateQueries({ queryKey: ["mobile-crm", org.id] });
      router.back();
    },
  });

  const noun = crmSingular(section);

  return (
    <AppScreen>
      <ScreenHeader
        title={`New ${noun}`}
        subtitle="Saved to your workspace straight away."
        showBack
      />
      <Card style={{ gap: 12 }}>
        <InputField
          label={section === "pipeline" || section === "tasks" ? "Title" : "Name"}
          value={f1}
          onChangeText={setF1}
          placeholder={
            section === "tasks"
              ? "Call back Priya"
              : section === "pipeline"
                ? "Acme Foods renewal"
                : "Priya Sharma"
          }
        />
        {section !== "tasks" ? (
          <InputField
            label={section === "pipeline" ? "Value (INR)" : "Phone"}
            value={f2}
            onChangeText={setF2}
            keyboardType={section === "pipeline" ? "numeric" : "phone-pad"}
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
        {save.error ? (
          <Text style={styles.err}>
            {save.error instanceof Error ? save.error.message : "Could not save"}
          </Text>
        ) : null}
        <ActionButton
          label={save.isPending ? "Saving…" : `Save ${noun}`}
          loading={save.isPending}
          onPress={() => save.mutate()}
        />
      </Card>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  err: { fontFamily: FONTS.sansMedium, fontSize: 13, color: COLORS.destructive },
});
