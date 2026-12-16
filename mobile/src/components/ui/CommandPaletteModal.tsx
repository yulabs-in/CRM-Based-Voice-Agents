import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import {
  AudioLines,
  BarChart3,
  BookOpen,
  Bot,
  Coins,
  FolderKanban,
  Megaphone,
  PhoneCall,
  PhoneOff,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react-native";
import { COLORS, FONTS, RADIUS, SHADOWS } from "@/theme/tokens";
import { InputField, triggerHaptic } from "./Primitives";
import { MotionPressable } from "@/components/motion/RiseIn";

const SHORTCUTS = [
  {
    label: "AI Agent Builder",
    sub: "Create & test multilingual scripts",
    route: "/(app)/(tabs)/agent-builder",
    icon: Sparkles,
  },
  {
    label: "Voice Library",
    sub: "Preview voices across 11 languages",
    route: "/(app)/voices",
    icon: AudioLines,
  },
  {
    label: "CRM Contacts & Pipeline",
    sub: "Contacts, leads, deals & tasks",
    route: "/(app)/(tabs)/crm",
    icon: Users,
  },
  {
    label: "Live Calls & Recordings",
    sub: "Dialer, transcripts & audio scrubber",
    route: "/(app)/(tabs)/calls",
    icon: PhoneCall,
  },
  {
    label: "Voice Agents",
    sub: "Active scripts & calling bots",
    route: "/(app)/agents",
    icon: Bot,
  },
  {
    label: "Call Campaigns",
    sub: "Scheduled outbound cohorts",
    route: "/(app)/campaigns",
    icon: Megaphone,
  },
  {
    label: "Projects & Sales Ops",
    sub: "Companies, orders, payments & meetings",
    route: "/(app)/projects",
    icon: FolderKanban,
  },
  {
    label: "Analytics & Insights",
    sub: "Outcomes, sentiment & talk minutes",
    route: "/(app)/analytics",
    icon: BarChart3,
  },
  {
    label: "Credits & Razorpay Billing",
    sub: "Wallet balance & top-ups",
    route: "/(app)/billing",
    icon: Coins,
  },
  {
    label: "Plans",
    sub: "Starter, Growth & Scale monthly plans",
    route: "/(app)/billing/plans",
    icon: Coins,
  },
  {
    label: "Billing history",
    sub: "Top-ups, plan payments & call charges",
    route: "/(app)/billing/history",
    icon: Coins,
  },
  {
    label: "New contact",
    sub: "Add a contact to your CRM",
    route: "/(app)/crm/new?section=contacts",
    icon: Users,
  },
  {
    label: "New lead",
    sub: "Capture a new lead",
    route: "/(app)/crm/new?section=leads",
    icon: Users,
  },
  {
    label: "New task",
    sub: "Create a follow-up task",
    route: "/(app)/crm/new?section=tasks",
    icon: Users,
  },
  {
    label: "Do Not Contact Registry",
    sub: "Blocked numbers & compliance",
    route: "/(app)/dnc",
    icon: PhoneOff,
  },
  {
    label: "Sarva Docs & Guide",
    sub: "How voice CRM & billing work",
    route: "/(app)/docs",
    icon: BookOpen,
  },
] as const;

export function CommandPaletteModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const filtered = SHORTCUTS.filter(
    (s) => !q || s.label.toLowerCase().includes(q) || s.sub.toLowerCase().includes(q),
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.panel, SHADOWS.float]} onPress={() => {}}>
          <View style={styles.topRow}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Search size={16} color={COLORS.foreground} />
              <Text style={styles.title}>Quick Jump</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={18} color={COLORS.mutedForeground} />
            </Pressable>
          </View>

          <InputField
            value={query}
            onChangeText={setQuery}
            placeholder="Search screens, billing, agents, CRM…"
          />

          <ScrollView style={{ maxHeight: 340 }} contentContainerStyle={{ gap: 4 }}>
            {filtered.map((item) => {
              const Icon = item.icon;
              return (
                <MotionPressable
                  key={item.route}
                  scaleTo={0.985}
                  onPress={() => {
                    triggerHaptic();
                    onClose();
                    setQuery("");
                    router.push(item.route);
                  }}
                  style={styles.row}
                >
                  <View style={styles.iconWrap}>
                    <Icon size={16} color={COLORS.foreground} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowLabel}>{item.label}</Text>
                    <Text style={styles.rowSub}>{item.sub}</Text>
                  </View>
                </MotionPressable>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(10,10,10,0.42)",
    justifyContent: "flex-start",
    paddingTop: 76,
    paddingHorizontal: 16,
  },
  panel: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 12,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
  },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { fontFamily: FONTS.sansBold, fontSize: 15, color: COLORS.foreground },
  closeBtn: { padding: 4 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: RADIUS.md,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  rowLabel: { fontFamily: FONTS.sansSemiBold, fontSize: 14, color: COLORS.foreground },
  rowSub: { fontFamily: FONTS.sans, fontSize: 12, color: COLORS.mutedForeground },
});
