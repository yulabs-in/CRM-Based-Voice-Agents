import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { BookOpen, Coins, KanbanSquare, PhoneCall, ShieldCheck, Sparkles } from "lucide-react-native";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";
import { ActionButton, AppScreen, Card, InputField, ScreenHeader } from "@/components/ui/Primitives";
import { SarvaLogo } from "@/components/ui/SarvaLogo";
import { RiseIn } from "@/components/motion/RiseIn";

const GUIDE_SECTIONS = [
  {
    id: "overview",
    icon: BookOpen,
    title: "How Sarva Voice CRM Works",
    summary:
      "Sarva combines a multi-tenant CRM with autonomous multilingual AI voice agents so calls, extracted customer answers, and pipeline deals stay in sync automatically.",
    bullets: [
      "Switch cleanly between Voice Agents mode and CRM Workspace mode using the top-right toggle.",
      "Capture structured answers from every AI call directly into Leads and Pipeline stages.",
    ],
  },
  {
    id: "builder",
    icon: Sparkles,
    title: "Building & Testing Voice Agents",
    summary:
      "Describe what your agent should say on calls (or pick a starter template), select any of 11 Indian languages, audition voices, and save directly to your workspace.",
    bullets: [
      "Supports Hindi, English (India), Tamil, Telugu, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, and Odia.",
      "Test on your own verified phone number before running outbound campaigns.",
    ],
  },
  {
    id: "calling",
    icon: PhoneCall,
    title: "Live Calls, Campaigns & Compliance",
    summary:
      "Track active queued/in-progress calls, review full transcripts, scrub audio waveforms, and enforce Do Not Contact consent rules automatically.",
    bullets: [
      "Outbound dialing requires explicit contact consent confirmation.",
      "One active call per phone number prevents duplicate dialing.",
    ],
  },
  {
    id: "crm",
    icon: KanbanSquare,
    title: "Contacts, Leads, Deals & Tasks",
    summary:
      "Search contacts, qualify incoming leads in one tap, drag deal stages toward Won (with celebration!), and check off follow-up tasks from Overview or CRM.",
    bullets: [
      "Extended records (Projects, Companies, Orders, Payments, Meetings) live neatly in Sales Ops.",
      "Tap the phone button on any contact or lead card to launch an AI call immediately.",
    ],
  },
  {
    id: "billing",
    icon: Coins,
    title: "Credits & Razorpay Payments",
    summary:
      "Workspaces use Indian-rupee prepaid credits (1 credit = Rs 1). Per-minute usage is deducted per started connected minute based on your plan.",
    bullets: [
      "View current balance and credit count anytime inside the Workspace (More) Organization card.",
      "Top up via UPI, cards, or netbanking or activate Starter, Pro, or Business plans through Razorpay.",
    ],
  },
  {
    id: "security",
    icon: ShieldCheck,
    title: "Workspace Isolation & Security",
    summary:
      "Every query is scoped by organization membership and PostgreSQL Row Level Security (RLS), with session tokens encrypted in device Keychain / Keystore.",
    bullets: [
      "Non-admin members see masked DNC phone numbers for privacy.",
      "Server API secrets stay off-device and never ship in the mobile app bundle.",
    ],
  },
] as const;

export default function DocsScreen() {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const visible = GUIDE_SECTIONS.filter(
    (s) =>
      !q ||
      s.title.toLowerCase().includes(q) ||
      s.summary.toLowerCase().includes(q) ||
      s.bullets.some((b) => b.toLowerCase().includes(q)),
  );

  return (
    <AppScreen hasTabBar={false}>
      <ScreenHeader
        title="Sarva Guide & Docs"
        subtitle="Voice agents, CRM sync, and billing reference."
        showBack
        right={<SarvaLogo size="sm" />}
      />

      <InputField
        placeholder="Search topics (e.g. Razorpay, voices, pipeline)…"
        value={query}
        onChangeText={setQuery}
      />

      {visible.map((section, idx) => {
        const Icon = section.icon;
        return (
          <RiseIn key={section.id} delay={idx * 35}>
            <Card style={{ gap: 10 }}>
              <View style={styles.headRow}>
                <View style={styles.iconBox}>
                  <Icon size={17} color={COLORS.foreground} />
                </View>
                <Text style={styles.cardTitle}>{section.title}</Text>
              </View>
              <Text style={styles.summary}>{section.summary}</Text>
              <View style={styles.bulletGroup}>
                {section.bullets.map((b) => (
                  <View key={b} style={styles.bulletRow}>
                    <View style={styles.dot} />
                    <Text style={styles.bulletText}>{b}</Text>
                  </View>
                ))}
              </View>
            </Card>
          </RiseIn>
        );
      })}

      <ActionButton
        label="Open Agent Builder"
        onPress={() => router.replace("/(app)/(tabs)/agent-builder")}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  headRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: { flex: 1, fontFamily: FONTS.sansBold, fontSize: 15.5, color: COLORS.foreground },
  summary: { fontFamily: FONTS.sans, fontSize: 13.5, lineHeight: 20, color: COLORS.mutedForeground },
  bulletGroup: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 8,
  },
  bulletRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
    marginTop: 7,
  },
  bulletText: { flex: 1, fontFamily: FONTS.sansMedium, fontSize: 12.5, lineHeight: 18, color: COLORS.foreground },
});
