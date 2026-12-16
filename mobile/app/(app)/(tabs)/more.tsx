import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import {
  AudioLines,
  BadgeCheck,
  BarChart3,
  BookOpen,
  Bot,
  Building,
  Check,
  ChevronRight,
  Coins,
  FolderKanban,
  History,
  Layers,
  LogOut,
  Megaphone,
  PhoneOff,
  Plus,
  Settings,
  Users,
} from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import { ROLE_LABELS, useAppMode, useOrg } from "@/lib/org";
import { fetchOrgWalletSummary } from "@/lib/wallet";
import { formatRupees } from "@/lib/pricing";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";
import {
  ActionButton,
  AppScreen,
  Card,
  StatusBadge,
  triggerHaptic,
} from "@/components/ui/Primitives";
import { AppTopNav, PageHeading } from "@/components/ui/AppTopNav";
import { MotionPressable, RiseIn } from "@/components/motion/RiseIn";

const VOICE_ITEMS = [
  {
    label: "Voice Library",
    desc: "Multilingual voices across 11 languages",
    route: "/(app)/voices",
    icon: AudioLines,
  },
  {
    label: "Voice Agents",
    desc: "Manage scripts & active AI callers",
    route: "/(app)/agents",
    icon: Bot,
  },
  {
    label: "Call Campaigns",
    desc: "Scheduled cohorts & progress",
    route: "/(app)/campaigns",
    icon: Megaphone,
  },
  {
    label: "Do Not Contact",
    desc: "Blocked numbers & DNC compliance",
    route: "/(app)/dnc",
    icon: PhoneOff,
  },
] as const;

const CRM_ITEMS = [
  {
    label: "Contacts, Leads & Pipeline",
    desc: "Daily deals, tasks & follow-ups",
    route: "/(app)/(tabs)/crm",
    icon: Users,
  },
  {
    label: "Projects, Companies & Orders",
    desc: "Extended sales ops & meetings",
    route: "/(app)/projects",
    icon: FolderKanban,
  },
  {
    label: "Client KYC & Verification",
    desc: "Customer KYC & workspace docs",
    route: "/(app)/kyc",
    icon: BadgeCheck,
  },
] as const;

const WORKSPACE_ITEMS = [
  {
    label: "Credits & Billing",
    desc: "Wallet balance & Razorpay top-ups",
    route: "/(app)/billing",
    icon: Coins,
  },
  {
    label: "Plans",
    desc: "Compare and switch monthly plans",
    route: "/(app)/billing/plans",
    icon: Layers,
  },
  {
    label: "Billing history",
    desc: "Top-ups, plan payments & call charges",
    route: "/(app)/billing/history",
    icon: History,
  },
  {
    label: "Analytics & Usage",
    desc: "Call outcomes & talk minutes",
    route: "/(app)/analytics",
    icon: BarChart3,
  },
  {
    label: "Sarva Guide & Docs",
    desc: "Voice scripts, CRM sync & billing help",
    route: "/(app)/docs",
    icon: BookOpen,
  },
  {
    label: "Team & Settings",
    desc: "Members, notifications & security",
    route: "/(app)/settings",
    icon: Settings,
  },
] as const;

export default function MoreScreen() {
  const { org, role, email, memberships, switchOrg } = useOrg();
  const { appMode } = useAppMode();
  const [showAll, setShowAll] = useState(false);

  const walletQuery = useQuery({
    queryKey: ["mobile-wallet-summary", org.id],
    queryFn: () => fetchOrgWalletSummary(org.id, org.plan ?? "payg", org.wallet_balance_paise ?? 0),
  });

  const wallet = walletQuery.data ?? {
    plan: org.plan ?? "payg",
    billingEnabled: false,
    balancePaise: Number(org.wallet_balance_paise ?? 0),
    ratePerMinPaise: 500,
    creditsCount: Math.max(0, Math.floor(Number(org.wallet_balance_paise ?? 0) / 100)),
    talkMinutesCount: Math.max(0, Math.floor(Number(org.wallet_balance_paise ?? 0) / 500)),
  };

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/(auth)/sign-in");
  }

  const modeItems = appMode === "voice" ? VOICE_ITEMS : CRM_ITEMS;
  const secondaryItems = appMode === "voice" ? CRM_ITEMS : VOICE_ITEMS;

  return (
    <AppScreen refreshing={walletQuery.isRefetching} onRefresh={() => void walletQuery.refetch()}>
      <AppTopNav />
      <RiseIn>
        <PageHeading title="Workspace" subtitle={email} />
      </RiseIn>

      <Card style={{ gap: 12 }}>
        <View style={styles.orgTop}>
          <Building size={18} color={COLORS.foreground} />
          <View style={{ flex: 1 }}>
            <Text style={styles.orgName}>{org.name}</Text>
            <Text style={styles.orgRole}>{ROLE_LABELS[role]}</Text>
          </View>
          <StatusBadge value={wallet.plan} />
        </View>

        <View style={styles.creditsBox}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.creditsKicker}>ORGANIZATION CREDITS</Text>
            <View style={styles.creditsValueRow}>
              <Text style={styles.creditsAmount}>{formatRupees(wallet.balancePaise)}</Text>
              <View style={styles.creditCountPill}>
                <Coins size={12} color={COLORS.foreground} />
                <Text style={styles.creditCountText}>
                  {wallet.creditsCount.toLocaleString("en-IN")} credits
                </Text>
              </View>
            </View>
            <Text style={styles.creditsMeta}>
              ~{wallet.talkMinutesCount.toLocaleString("en-IN")} AI talk minutes available (
              {formatRupees(wallet.ratePerMinPaise)}/min)
            </Text>
          </View>
          <MotionPressable
            scaleTo={0.95}
            onPress={() => {
              triggerHaptic();
              router.push("/(app)/billing");
            }}
            style={styles.topUpPill}
          >
            <Plus size={13} color={COLORS.primaryForeground} />
            <Text style={styles.topUpPillText}>Pay</Text>
          </MotionPressable>
        </View>

        {memberships.length > 1 ? (
          <View style={styles.orgSwitcher}>
            {memberships.map((m) => {
              const active = m.organization.id === org.id;
              return (
                <Pressable
                  key={m.organization.id}
                  onPress={() => {
                    triggerHaptic();
                    switchOrg(m.organization.id);
                  }}
                  style={[styles.orgChip, active && styles.orgChipActive]}
                >
                  <Text style={[styles.orgChipText, active && { color: COLORS.primaryForeground }]}>
                    {m.organization.name}
                  </Text>
                  {active ? <Check size={12} color={COLORS.primaryForeground} /> : null}
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </Card>

      <View style={{ gap: 8 }}>
        <Text style={styles.groupTitle}>
          {appMode === "voice" ? "AI Voice Tools" : "CRM & Sales Modules"}
        </Text>
        <Card style={styles.groupCard}>
          {modeItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <MotionPressable
                key={item.route}
                scaleTo={0.985}
                onPress={() => {
                  triggerHaptic();
                  router.push(item.route);
                }}
                style={[styles.navRow, idx > 0 && styles.navRowBorder]}
              >
                <View style={styles.iconBox}>
                  <Icon size={17} color={COLORS.foreground} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.navLabel}>{item.label}</Text>
                  <Text style={styles.navDesc}>{item.desc}</Text>
                </View>
                <ChevronRight size={17} color={COLORS.mutedForeground} />
              </MotionPressable>
            );
          })}
        </Card>
      </View>

      <View style={{ gap: 8 }}>
        <Text style={styles.groupTitle}>Account & Billing</Text>
        <Card style={styles.groupCard}>
          {WORKSPACE_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            const desc =
              item.route === "/(app)/billing"
                ? `${formatRupees(wallet.balancePaise)} · ${wallet.creditsCount.toLocaleString("en-IN")} credits`
                : item.desc;
            return (
              <MotionPressable
                key={item.route}
                scaleTo={0.985}
                onPress={() => {
                  triggerHaptic();
                  router.push(item.route);
                }}
                style={[styles.navRow, idx > 0 && styles.navRowBorder]}
              >
                <View style={styles.iconBox}>
                  <Icon size={17} color={COLORS.foreground} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.navLabel}>{item.label}</Text>
                  <Text style={styles.navDesc}>{desc}</Text>
                </View>
                <ChevronRight size={17} color={COLORS.mutedForeground} />
              </MotionPressable>
            );
          })}
        </Card>
      </View>

      <Pressable onPress={() => setShowAll((v) => !v)} style={styles.showAllBtn}>
        <Text style={styles.showAllText}>
          {showAll
            ? "Hide extra tools"
            : `Show ${appMode === "voice" ? "CRM" : "AI Voice"} shortcuts too`}
        </Text>
      </Pressable>

      {showAll ? (
        <Card style={styles.groupCard}>
          {secondaryItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <MotionPressable
                key={item.route}
                scaleTo={0.985}
                onPress={() => {
                  triggerHaptic();
                  router.push(item.route);
                }}
                style={[styles.navRow, idx > 0 && styles.navRowBorder]}
              >
                <View style={styles.iconBox}>
                  <Icon size={17} color={COLORS.foreground} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.navLabel}>{item.label}</Text>
                  <Text style={styles.navDesc}>{item.desc}</Text>
                </View>
                <ChevronRight size={17} color={COLORS.mutedForeground} />
              </MotionPressable>
            );
          })}
        </Card>
      ) : null}

      <ActionButton
        label="Sign out"
        variant="outline"
        icon={<LogOut size={16} color={COLORS.destructive} />}
        onPress={() => void signOut()}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  orgTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  orgName: { fontFamily: FONTS.sansBold, fontSize: 16, color: COLORS.foreground },
  orgRole: { fontFamily: FONTS.sans, fontSize: 12.5, color: COLORS.mutedForeground },
  creditsBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  creditsKicker: {
    fontFamily: FONTS.monoMedium,
    fontSize: 10,
    color: COLORS.mutedForeground,
    letterSpacing: 0.4,
  },
  creditsValueRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  creditsAmount: { fontFamily: FONTS.sansBold, fontSize: 20, color: COLORS.foreground },
  creditCountPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.card,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  creditCountText: { fontFamily: FONTS.sansSemiBold, fontSize: 11.5, color: COLORS.foreground },
  creditsMeta: { fontFamily: FONTS.sans, fontSize: 11.5, color: COLORS.mutedForeground },
  topUpPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  topUpPillText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.primaryForeground,
  },
  orgSwitcher: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 2 },
  orgChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.secondary,
  },
  orgChipActive: { backgroundColor: COLORS.primary },
  orgChipText: { fontFamily: FONTS.sansSemiBold, fontSize: 12, color: COLORS.foreground },
  groupTitle: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.mutedForeground,
    marginLeft: 4,
  },
  groupCard: { padding: 4 },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  navRowBorder: { borderTopWidth: 1, borderTopColor: COLORS.border },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: COLORS.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  navLabel: { fontFamily: FONTS.sansSemiBold, fontSize: 14.5, color: COLORS.foreground },
  navDesc: { fontFamily: FONTS.sans, fontSize: 12, color: COLORS.mutedForeground, marginTop: 1 },
  showAllBtn: { alignItems: "center", paddingVertical: 6 },
  showAllText: { fontFamily: FONTS.sansSemiBold, fontSize: 12.5, color: COLORS.mutedForeground },
});
