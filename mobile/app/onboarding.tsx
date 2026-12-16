import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  AudioLines,
  BarChart3,
  Bot,
  Check,
  ChevronLeft,
  Code2,
  FileText,
  IdCard,
  KanbanSquare,
  Megaphone,
  PhoneCall,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
} from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import { SecureStorageAdapter } from "@/lib/secure-storage";
import { PLANS, formatRupees, type PlanId } from "@/lib/pricing";
import { PREVIEW_TEXT } from "@/lib/voices";
import { COLORS, FONTS, RADIUS, SHADOWS } from "@/theme/tokens";
import { useResponsiveLayout } from "@/theme/responsive";
import { ActionButton, AppScreen, Card, triggerHaptic } from "@/components/ui/Primitives";
import { VoiceOrb } from "@/components/ui/VoiceOrb";
import { SarvaLogo } from "@/components/ui/SarvaLogo";
import { MotionPressable, RiseIn } from "@/components/motion/RiseIn";

type StepId = "platform" | "about" | "persona" | "workflows" | "interests" | "pricing";

const LANGUAGES: { label: string; code: string }[] = [
  { label: "English (India)", code: "en-IN" },
  { label: "Hindi", code: "hi-IN" },
  { label: "Tamil", code: "ta-IN" },
  { label: "Telugu", code: "te-IN" },
  { label: "Kannada", code: "kn-IN" },
  { label: "Marathi", code: "mr-IN" },
  { label: "Bengali", code: "bn-IN" },
];

const TEAM_SIZES = ["Just me", "2–10", "11–50", "50+"] as const;

const PERSONAS = [
  "Outbound sales calls",
  "Lead qualification & CRM",
  "Appointment & booking calls",
  "Customer support & triage",
  "Policy & payment renewals",
  "Surveys & NPS feedback",
  "Real estate outreach",
  "Education & admissions",
  "Personal use / exploring",
] as const;

const WORKFLOW_OPTIONS = [
  "Outbound AI voice campaigns",
  "Automated pipeline & lead sync",
  "Consultation booking & reminders",
  "Call transcripts & intelligence",
] as const;

const INTEREST_TILES = [
  { id: "Agent Builder", icon: Sparkles, bg: "#fff1eb", fg: "#ea580c" },
  { id: "Voice Library", icon: AudioLines, bg: "#f3e8ff", fg: "#7c3aed" },
  { id: "Call Campaigns", icon: Megaphone, bg: "#ffe4e6", fg: "#e11d48" },
  { id: "Sales Pipeline", icon: KanbanSquare, bg: "#dcfce7", fg: "#16a34a" },
  { id: "Live Calls", icon: PhoneCall, bg: "#dbeafe", fg: "#2563eb" },
  { id: "Transcripts", icon: FileText, bg: "#fef3c7", fg: "#d97706" },
  { id: "Automations", icon: Workflow, bg: "#e0e7ff", fg: "#4f46e5" },
  { id: "Sales Orders", icon: ReceiptText, bg: "#ccfbf1", fg: "#0d9488" },
  { id: "Client KYC", icon: IdCard, bg: "#fce7f3", fg: "#db2777" },
  { id: "API & MCP", icon: Code2, bg: "#f3f4f6", fg: "#374151" },
] as const;

function AnimatedPagerDot({ active }: { active: boolean }) {
  const widthAnim = useRef(new Animated.Value(active ? 20 : 6)).current;
  useEffect(() => {
    Animated.spring(widthAnim, {
      toValue: active ? 20 : 6,
      damping: 16,
      stiffness: 260,
      useNativeDriver: false,
    }).start();
  }, [active, widthAnim]);

  return (
    <Animated.View
      style={[
        styles.pagerDot,
        {
          width: widthAnim,
          backgroundColor: active ? COLORS.primary : COLORS.borderStrong,
        },
      ]}
    />
  );
}

export default function OnboardingScreen() {
  const qc = useQueryClient();
  const { isTablet, interestColumns, planColumns, gridItemPercent } = useResponsiveLayout();
  const [stepId, setStepId] = useState<StepId>("platform");
  const [platform, setPlatform] = useState<"agents" | "crm">("agents");
  const [orgName, setOrgName] = useState("");
  const [teamSize, setTeamSize] = useState<string>("2–10");
  const [language, setLanguage] = useState("English (India)");
  const [referral, setReferral] = useState("");
  const [ageConfirmed, setAgeConfirmed] = useState(true);
  const [ageError, setAgeError] = useState(false);

  const [persona, setPersona] = useState<string | null>(null);
  const [selectedWorkflows, setSelectedWorkflows] = useState<string[]>([]);
  const [interests, setInterests] = useState<string[]>(["Agent Builder", "Call Campaigns"]);
  const [seedAgent, setSeedAgent] = useState(true);
  const [seedLead, setSeedLead] = useState(true);
  const [yearly, setYearly] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const shakeX = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(1 / 5)).current;

  const hasWorkflowBranch = Boolean(persona && persona !== "Personal use / exploring");
  const orderedSteps: StepId[] = hasWorkflowBranch
    ? ["platform", "about", "persona", "workflows", "interests", "pricing"]
    : ["platform", "about", "persona", "interests", "pricing"];
  const idx = Math.max(0, orderedSteps.indexOf(stepId));
  const selectedLangCode = LANGUAGES.find((l) => l.label === language)?.code ?? "en-IN";
  const langSampleText = PREVIEW_TEXT[selectedLangCode] ?? PREVIEW_TEXT["en-IN"]!;

  useEffect(() => {
    Animated.spring(progressAnim, {
      toValue: (idx + 1) / orderedSteps.length,
      damping: 18,
      stiffness: 180,
      useNativeDriver: false,
    }).start();
  }, [idx, orderedSteps.length, progressAnim]);

  function triggerShake() {
    const useNative = Platform.OS !== "web";
    Animated.sequence([
      Animated.timing(shakeX, { toValue: -8, duration: 55, useNativeDriver: useNative }),
      Animated.timing(shakeX, { toValue: 8, duration: 55, useNativeDriver: useNative }),
      Animated.timing(shakeX, { toValue: -5, duration: 55, useNativeDriver: useNative }),
      Animated.timing(shakeX, { toValue: 0, duration: 55, useNativeDriver: useNative }),
    ]).start();
  }

  function goBack() {
    if (idx > 0) {
      triggerHaptic();
      setStepId(orderedSteps[idx - 1]!);
    }
  }

  function goNext() {
    if (stepId === "about") {
      if (!ageConfirmed) {
        setAgeError(true);
        triggerHaptic();
        triggerShake();
        return;
      }
      setAgeError(false);
    }
    triggerHaptic();
    if (idx < orderedSteps.length - 1) setStepId(orderedSteps[idx + 1]!);
  }

  async function finish(destination: "dashboard" | "billing", _planId?: PlanId) {
    setBusy(true);
    setSubmitError(null);
    try {
      const cleanName = orgName.trim() || "My Workspace";
      const slug =
        cleanName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") +
        "-" +
        Math.random().toString(36).slice(2, 6);

      const { data: org, error } = await supabase
        .from("organizations")
        .insert({
          name: cleanName,
          business_type: persona ?? "Other",
          country: "India",
          slug,
          onboarding_completed: true,
          onboarding_step: orderedSteps.length,
        })
        .select("id")
        .single();
      if (error) throw error;

      // Optional starter workspace templates tailored to the user's onboarding choices
      if (seedAgent) {
        await supabase.from("voice_agents").insert({
          organization_id: org.id,
          name: `${cleanName.slice(0, 18)} AI Assistant`,
          language: selectedLangCode,
          voice: selectedLangCode === "hi-IN" ? "anushka" : "shubh",
          purpose: platform === "crm" ? "lead qualification" : "outbound sales",
          status: "draft",
          greeting: langSampleText,
          instructions: `Represent ${cleanName} (${teamSize} team). Primary focus: ${
            persona ?? "Customer outreach"
          }. Workflows: ${selectedWorkflows.join(", ") || "General calling"}.`,
        });
      }

      if (seedLead) {
        await supabase.from("leads").insert({
          organization_id: org.id,
          name: "Aarav Mehta (Sample Lead)",
          phone: "+919876543210",
          source: "onboarding",
          status: "new",
        });
      }

      await SecureStorageAdapter.setItem("yulabs.org", org.id);
      await SecureStorageAdapter.setItem("yulabs.app_mode", platform === "crm" ? "crm" : "voice");
      await SecureStorageAdapter.setItem("yulabs.show_v4_intro", "1");
      await qc.invalidateQueries({ queryKey: ["mobile-memberships"] });
      triggerHaptic("success");
      router.replace(destination === "billing" ? "/(app)/billing" : "/(app)/(tabs)/dashboard");
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : "Could not create workspace");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppScreen hasTabBar={false} contentStyle={styles.screenWrap}>
      {/* Animated top bar with live progress indicator */}
      <View style={styles.topProgressWrap}>
        <View style={styles.topProgressMeta}>
          <SarvaLogo size="sm" />
          <Text style={styles.stepCounter}>
            Step {idx + 1} of {orderedSteps.length}
          </Text>
        </View>
        <View style={styles.progressTrack}>
          <Animated.View
            style={[
              styles.progressFill,
              {
                width: progressAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["0%", "100%"],
                }),
              },
            ]}
          />
        </View>
      </View>

      <View style={styles.mainBody}>
        <RiseIn key={stepId}>
          {/* 1. Choose your platform */}
          {stepId === "platform" ? (
            <View style={{ gap: 14 }}>
              <View style={styles.centeredHead}>
                <Text style={styles.title}>Choose your starting mode</Text>
                <Text style={styles.subtitle}>
                  Switch between Voice Agents & CRM anytime from the top-right toggle
                </Text>
              </View>

              <View style={{ flexDirection: isTablet ? "row" : "column", gap: 12 }}>
                {(
                  [
                    {
                      key: "agents" as const,
                      tone: "orange" as const,
                      badge: "Voice-first home",
                      name: "Yulabs Voice Agents",
                      desc: "Build, test, and run multilingual AI calls",
                      features: [
                        { label: "Agent Builder", icon: Sparkles },
                        { label: "Voice Library", icon: AudioLines },
                        { label: "Call Campaigns", icon: Megaphone },
                        { label: "Live Calls", icon: PhoneCall },
                        { label: "Transcripts", icon: FileText },
                        { label: "DNC Registry", icon: ShieldCheck },
                      ],
                    },
                    {
                      key: "crm" as const,
                      tone: "teal" as const,
                      badge: "CRM-first home",
                      name: "Yulabs CRM & Pipeline",
                      desc: "Manage leads, deals, KYC, and revenue ops",
                      features: [
                        { label: "Contacts & Leads", icon: Bot },
                        { label: "Sales Pipeline", icon: KanbanSquare },
                        { label: "Call Analytics", icon: BarChart3 },
                        { label: "Sales Orders", icon: ReceiptText },
                        { label: "Client KYC", icon: IdCard },
                        { label: "API & MCP", icon: Code2 },
                      ],
                    },
                  ]
                ).map((card, cardIdx) => {
                  const active = platform === card.key;
                  return (
                    <RiseIn key={card.key} delay={cardIdx * 70} style={isTablet ? { flex: 1 } : undefined}>
                      <MotionPressable
                        scaleTo={0.98}
                        onPress={() => {
                          triggerHaptic();
                          setPlatform(card.key);
                        }}
                      >
                        <Card
                          style={[
                            styles.platformCard,
                            active && { borderWidth: 2, borderColor: COLORS.primary },
                          ]}
                        >
                          <View style={styles.platformHeader}>
                            <VoiceOrb tone={card.tone} size={40} pulse={active} />
                            <View style={{ flex: 1 }}>
                              <View style={styles.rowBetween}>
                                <Text style={styles.cardTitle}>{card.name}</Text>
                                {active ? (
                                  <View style={styles.activeModeTag}>
                                    <Text style={styles.activeModeTagText}>{card.badge}</Text>
                                  </View>
                                ) : null}
                              </View>
                              <Text style={styles.cardSub}>{card.desc}</Text>
                            </View>
                          </View>
                          <View style={styles.platformHairline} />
                          <Text style={styles.featuresLabel}>Included modules</Text>
                          <View style={styles.featureGrid}>
                            {card.features.map((f) => {
                              const Icon = f.icon;
                              return (
                                <View key={f.label} style={styles.featureCell}>
                                  <Icon size={13} color={COLORS.mutedForeground} />
                                  <Text style={styles.featureText}>{f.label}</Text>
                                </View>
                              );
                            })}
                          </View>
                        </Card>
                      </MotionPressable>
                    </RiseIn>
                  );
                })}
              </View>

              <View style={styles.centerAction}>
                <ActionButton label="Continue" onPress={goNext} style={{ paddingHorizontal: 28 }} />
              </View>
            </View>
          ) : null}

          {/* 2. Personalize your experience */}
          {stepId === "about" ? (
            <View style={{ gap: 16 }}>
              <Text style={styles.leftTitle}>Personalize your workspace</Text>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>
                  What&apos;s your workspace name? <Text style={styles.opt}>(optional)</Text>
                </Text>
                <TextInput
                  value={orgName}
                  onChangeText={setOrgName}
                  placeholder="Acme Insurance, Hyderabad"
                  placeholderTextColor={COLORS.subtleForeground}
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Team size</Text>
                <View style={styles.chipRowWrap}>
                  {TEAM_SIZES.map((sz) => {
                    const active = teamSize === sz;
                    return (
                      <MotionPressable
                        key={sz}
                        scaleTo={0.96}
                        onPress={() => {
                          triggerHaptic();
                          setTeamSize(sz);
                        }}
                        style={[styles.langPill, active && styles.langPillActive]}
                      >
                        <Users size={13} color={active ? COLORS.primaryForeground : COLORS.mutedForeground} />
                        <Text
                          style={[
                            styles.langPillText,
                            active && { color: COLORS.primaryForeground },
                          ]}
                        >
                          {sz}
                        </Text>
                      </MotionPressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Preferred AI voice language</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {LANGUAGES.map((lang) => {
                    const active = language === lang.label;
                    return (
                      <MotionPressable
                        key={lang.code}
                        scaleTo={0.96}
                        onPress={() => {
                          triggerHaptic();
                          setLanguage(lang.label);
                        }}
                        style={[styles.langPill, active && styles.langPillActive]}
                      >
                        <Text
                          style={[
                            styles.langPillText,
                            active && { color: COLORS.primaryForeground },
                          ]}
                        >
                          🇮🇳 {lang.label}
                        </Text>
                      </MotionPressable>
                    );
                  })}
                </ScrollView>
                <View style={styles.previewGreetingBox}>
                  <Text style={styles.previewGreetingKicker}>LIVE VOICE SCRIPT PREVIEW ({selectedLangCode})</Text>
                  <Text style={styles.previewGreetingText}>“{langSampleText}”</Text>
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>
                  How did you hear about us? <Text style={styles.opt}>(optional)</Text>
                </Text>
                <TextInput
                  value={referral}
                  onChangeText={setReferral}
                  placeholder="A colleague, search, newsletter…"
                  placeholderTextColor={COLORS.subtleForeground}
                  style={styles.input}
                />
              </View>

              <Animated.View style={{ gap: 6, transform: [{ translateX: shakeX }] }}>
                <Pressable
                  onPress={() => {
                    triggerHaptic();
                    setAgeConfirmed((v) => !v);
                    setAgeError(false);
                  }}
                  style={styles.checkboxRow}
                >
                  <View style={[styles.checkboxBox, ageConfirmed && styles.checkboxBoxChecked]}>
                    {ageConfirmed ? <Check size={13} color={COLORS.primaryForeground} /> : null}
                  </View>
                  <Text style={styles.checkboxLabel}>
                    By checking this box, you confirm you have reached the age of 18 years old (or the age of legal majority where you live).
                  </Text>
                </Pressable>
                {ageError ? (
                  <Text style={styles.ageErrorText}>You must be 18 or older to use Yulabs</Text>
                ) : null}
              </Animated.View>

              <View style={styles.rowBetween}>
                <Pressable onPress={goBack} style={styles.backIconBtn}>
                  <ChevronLeft size={18} color={COLORS.foreground} />
                </Pressable>
                <ActionButton label="Next" onPress={goNext} style={{ paddingHorizontal: 26 }} />
              </View>
            </View>
          ) : null}

          {/* 3. Use case */}
          {stepId === "persona" ? (
            <View style={{ gap: 14 }}>
              <Text style={styles.mutedKicker}>Let&apos;s tailor the experience.</Text>
              <Text style={styles.leftTitle}>What would you like to use Yulabs for?</Text>
              <Text style={styles.selectHint}>Select one</Text>

              <View style={{ gap: 8 }}>
                {PERSONAS.map((item, i) => {
                  const selected = persona === item;
                  return (
                    <RiseIn key={item} delay={i * 25}>
                      <MotionPressable
                        scaleTo={0.985}
                        onPress={() => {
                          triggerHaptic();
                          setPersona(item);
                        }}
                        style={[styles.optionCard, selected && styles.optionCardSelected]}
                      >
                        <View style={[styles.radioCircle, selected && styles.radioCircleSelected]}>
                          {selected ? <Check size={12} color="#ffffff" /> : null}
                        </View>
                        <Text style={styles.radioLabel}>{item}</Text>
                      </MotionPressable>
                    </RiseIn>
                  );
                })}
              </View>

              <View style={styles.rowBetween}>
                <Pressable onPress={goBack} style={styles.backIconBtn}>
                  <ChevronLeft size={18} color={COLORS.foreground} />
                </Pressable>
                <ActionButton
                  label={persona ? "Continue" : "Skip"}
                  variant={persona ? "primary" : "outline"}
                  onPress={goNext}
                />
              </View>
            </View>
          ) : null}

          {/* 4. Conditional workflows branch */}
          {stepId === "workflows" ? (
            <View style={{ gap: 14 }}>
              <Text style={styles.mutedKicker}>Tailored for {persona}</Text>
              <Text style={styles.leftTitle}>Which workflows matter most first?</Text>
              <Text style={styles.selectHint}>Select one or more</Text>

              <View style={{ gap: 8 }}>
                {WORKFLOW_OPTIONS.map((wf, i) => {
                  const selected = selectedWorkflows.includes(wf);
                  return (
                    <RiseIn key={wf} delay={i * 35}>
                      <MotionPressable
                        scaleTo={0.985}
                        onPress={() => {
                          triggerHaptic();
                          setSelectedWorkflows((prev) =>
                            prev.includes(wf) ? prev.filter((x) => x !== wf) : [...prev, wf],
                          );
                        }}
                        style={[styles.optionCard, selected && styles.optionCardSelected]}
                      >
                        <View style={[styles.radioCircle, selected && styles.radioCircleSelected]}>
                          {selected ? <Check size={12} color="#ffffff" /> : null}
                        </View>
                        <Text style={styles.radioLabel}>{wf}</Text>
                      </MotionPressable>
                    </RiseIn>
                  );
                })}
              </View>

              <View style={styles.rowBetween}>
                <Pressable onPress={goBack} style={styles.backIconBtn}>
                  <ChevronLeft size={18} color={COLORS.foreground} />
                </Pressable>
                <ActionButton
                  label={selectedWorkflows.length ? "Continue" : "Skip"}
                  variant={selectedWorkflows.length ? "primary" : "outline"}
                  onPress={goNext}
                />
              </View>
            </View>
          ) : null}

          {/* 5. Interests grid + starter workspace quick-seed options */}
          {stepId === "interests" ? (
            <View style={{ gap: 14 }}>
              <Text style={styles.leftTitle}>Pick your focus areas</Text>
              <Text style={styles.selectHint}>Select all that apply</Text>

              <View style={styles.tileGrid}>
                {INTEREST_TILES.map((tile, i) => {
                  const Icon = tile.icon;
                  const active = interests.includes(tile.id);
                  return (
                    <RiseIn
                      key={tile.id}
                      delay={i * 25}
                      style={{ width: gridItemPercent(interestColumns, 10) }}
                    >
                      <MotionPressable
                        scaleTo={0.96}
                        onPress={() => {
                          triggerHaptic();
                          setInterests((prev) =>
                            prev.includes(tile.id)
                              ? prev.filter((x) => x !== tile.id)
                              : [...prev, tile.id],
                          );
                        }}
                        style={[
                          styles.interestTile,
                          SHADOWS.soft,
                          active && { borderWidth: 2, borderColor: COLORS.primary },
                        ]}
                      >
                        <View style={[styles.tileIconBadge, { backgroundColor: tile.bg }]}>
                          <Icon size={20} color={tile.fg} />
                        </View>
                        <Text style={styles.tileLabel}>{tile.id}</Text>
                      </MotionPressable>
                    </RiseIn>
                  );
                })}
              </View>

              <Card style={{ gap: 10 }}>
                <Text style={styles.fieldLabel}>Starter workspace templates</Text>
                <View style={styles.seedRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.seedTitle}>Starter AI voice agent</Text>
                    <Text style={styles.seedSub}>
                      Pre-configured for {language} ({selectedLangCode})
                    </Text>
                  </View>
                  <Switch value={seedAgent} onValueChange={setSeedAgent} />
                </View>
                <View style={[styles.seedRow, styles.seedBorder]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.seedTitle}>Sample CRM lead</Text>
                    <Text style={styles.seedSub}>Ready to inspect or dial right away</Text>
                  </View>
                  <Switch value={seedLead} onValueChange={setSeedLead} />
                </View>
              </Card>

              <View style={styles.centerActionRow}>
                <ActionButton label="Back" variant="ghost" onPress={goBack} />
                <ActionButton label="Continue" onPress={goNext} />
              </View>
            </View>
          ) : null}

          {/* 6. Plan offer */}
          {stepId === "pricing" ? (
            <View style={{ gap: 14 }}>
              <View style={styles.pricingHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.leftTitle}>Do more with Yulabs</Text>
                  <Text style={styles.subtitle}>
                    Select a plan or launch free pay-as-you-go right away
                  </Text>
                </View>
              </View>

              <View style={styles.billingToggleRow}>
                <Pressable
                  onPress={() => {
                    triggerHaptic();
                    setYearly((v) => !v);
                  }}
                  style={styles.billingSwitchPill}
                >
                  <Text style={[styles.toggleTxt, !yearly && styles.toggleTxtActive]}>Monthly</Text>
                  <Text style={[styles.toggleTxt, yearly && styles.toggleTxtActive]}>Yearly</Text>
                </Pressable>
                <View style={styles.mintPill}>
                  <Text style={styles.mintText}>2 months free</Text>
                </View>
              </View>

              <View
                style={{
                  flexDirection: planColumns === 3 ? "row" : "column",
                  gap: 12,
                  alignItems: planColumns === 3 ? "stretch" : undefined,
                }}
              >
                {PLANS.filter((p) => p.id !== "payg").map((plan, i) => {
                  const discountedPaise = yearly ? Math.round((plan.pricePaise * 10) / 12) : plan.pricePaise;
                  const estMinutes = Math.round(plan.creditsPaise / 500);
                  return (
                    <RiseIn key={plan.id} delay={i * 55} style={planColumns === 3 ? { flex: 1 } : undefined}>
                      <View
                        style={[
                          styles.planShell,
                          plan.highlight && styles.planHighlightShell,
                        ]}
                      >
                        {plan.highlight ? (
                          <Text style={styles.popularBanner}>★ Most Popular</Text>
                        ) : null}
                        <Card
                          style={[
                            styles.planCard,
                            plan.highlight && { borderWidth: 2, borderColor: COLORS.primary },
                          ]}
                        >
                          <View style={styles.rowBetween}>
                            <Text style={styles.planName}>{plan.name}</Text>
                            {yearly ? (
                              <View style={styles.mintPill}>
                                <Text style={styles.mintText}>Save 2 months</Text>
                              </View>
                            ) : estMinutes > 0 ? (
                              <View style={styles.minutesChip}>
                                <Text style={styles.minutesChipText}>~{estMinutes} AI min</Text>
                              </View>
                            ) : null}
                          </View>
                          <View style={styles.priceRow}>
                            {yearly ? (
                              <Text style={styles.struckPrice}>{formatRupees(plan.pricePaise)}</Text>
                            ) : null}
                            <Text style={styles.planPrice}>{formatRupees(discountedPaise)}</Text>
                            <Text style={styles.perMonth}>/month</Text>
                          </View>
                          <Text style={styles.cardSub}>{plan.tagline}</Text>
                          <View style={{ gap: 6, marginTop: 4 }}>
                            {plan.features.slice(0, 4).map((feat) => (
                              <View key={feat} style={styles.bulletRow}>
                                <View style={styles.blackCheckCircle}>
                                  <Check size={10} color="#ffffff" />
                                </View>
                                <Text style={styles.bulletText}>{feat}</Text>
                              </View>
                            ))}
                          </View>
                          <ActionButton
                            label="Select plan"
                            variant={plan.highlight ? "primary" : "outline"}
                            disabled={busy}
                            onPress={() => void finish("billing", plan.id)}
                            style={{ marginTop: 8 }}
                          />
                        </Card>
                      </View>
                    </RiseIn>
                  );
                })}
              </View>

              {submitError ? <Text style={styles.ageErrorText}>{submitError}</Text> : null}

              <View style={styles.centerActionRow}>
                <ActionButton
                  label="Launch Free"
                  variant="ghost"
                  onPress={() => void finish("dashboard")}
                  disabled={busy}
                />
                <ActionButton
                  label="Explore all plans"
                  variant="outline"
                  onPress={() => void finish("billing")}
                  loading={busy}
                />
              </View>
            </View>
          ) : null}
        </RiseIn>
      </View>

      {/* Bottom animated dot pager */}
      <View style={styles.pagerRow}>
        {orderedSteps.map((s, i) => (
          <AnimatedPagerDot key={s} active={i === idx} />
        ))}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screenWrap: {
    flexGrow: 1,
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 22,
  },
  topProgressWrap: { gap: 8, marginBottom: 14 },
  topProgressMeta: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  brandChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.secondary,
  },
  brandChipText: { fontFamily: FONTS.sansSemiBold, fontSize: 12, color: COLORS.foreground },
  stepCounter: { fontFamily: FONTS.monoMedium, fontSize: 11.5, color: COLORS.mutedForeground },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.secondary,
    overflow: "hidden",
  },
  progressFill: { height: 4, borderRadius: 2, backgroundColor: COLORS.primary },
  mainBody: { flex: 1, justifyContent: "center" },
  centeredHead: { alignItems: "center", marginBottom: 4 },
  title: { fontFamily: FONTS.sansBold, fontSize: 24, color: COLORS.foreground, textAlign: "center" },
  leftTitle: { fontFamily: FONTS.sansBold, fontSize: 23, lineHeight: 30, color: COLORS.foreground },
  subtitle: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    color: COLORS.mutedForeground,
    marginTop: 4,
    textAlign: "center",
  },
  mutedKicker: { fontFamily: FONTS.sansMedium, fontSize: 15, color: COLORS.mutedForeground },
  selectHint: { fontFamily: FONTS.sansMedium, fontSize: 12.5, color: COLORS.mutedForeground },
  platformCard: { padding: 16, gap: 10 },
  platformHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  activeModeTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.secondary,
  },
  activeModeTagText: { fontFamily: FONTS.sansSemiBold, fontSize: 10.5, color: COLORS.foreground },
  cardTitle: { fontFamily: FONTS.sansBold, fontSize: 15.5, color: COLORS.foreground },
  cardSub: { fontFamily: FONTS.sans, fontSize: 12.5, color: COLORS.mutedForeground, marginTop: 1 },
  platformHairline: { height: 1, backgroundColor: COLORS.border },
  featuresLabel: { fontFamily: FONTS.sansMedium, fontSize: 11.5, color: COLORS.subtleForeground },
  featureGrid: { flexDirection: "row", flexWrap: "wrap", rowGap: 8 },
  featureCell: { width: "50%", flexDirection: "row", alignItems: "center", gap: 6 },
  featureText: { fontFamily: FONTS.sansMedium, fontSize: 12, color: COLORS.foreground },
  centerAction: { alignItems: "center", marginTop: 4 },
  centerActionRow: { flexDirection: "row", justifyContent: "center", gap: 10, marginTop: 8 },
  fieldGroup: { gap: 6 },
  fieldLabel: { fontFamily: FONTS.sansSemiBold, fontSize: 13.5, color: COLORS.foreground },
  opt: { fontFamily: FONTS.sans, color: COLORS.mutedForeground },
  input: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    paddingHorizontal: 13,
    fontFamily: FONTS.sans,
    fontSize: 14,
    color: COLORS.foreground,
  },
  chipRowWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  langPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  langPillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  langPillText: { fontFamily: FONTS.sansMedium, fontSize: 13, color: COLORS.foreground },
  previewGreetingBox: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 4,
    marginTop: 2,
  },
  previewGreetingKicker: {
    fontFamily: FONTS.monoMedium,
    fontSize: 10.5,
    color: COLORS.mutedForeground,
  },
  previewGreetingText: { fontFamily: FONTS.sansMedium, fontSize: 13, color: COLORS.foreground, lineHeight: 19 },
  checkboxRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  checkboxBox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  checkboxBoxChecked: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  checkboxLabel: { flex: 1, fontFamily: FONTS.sans, fontSize: 13, lineHeight: 19, color: COLORS.foreground },
  ageErrorText: { fontFamily: FONTS.sansMedium, fontSize: 13, color: COLORS.destructive },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  backIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  optionCardSelected: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
  },
  radioCircleSelected: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  radioLabel: { flex: 1, fontFamily: FONTS.sansMedium, fontSize: 14, color: COLORS.foreground },
  tileGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  interestTile: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 16,
    paddingHorizontal: 12,
    alignItems: "center",
    gap: 10,
  },
  tileIconBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  tileLabel: { fontFamily: FONTS.sansSemiBold, fontSize: 12.5, color: COLORS.foreground, textAlign: "center" },
  seedRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 4 },
  seedBorder: { borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 10 },
  seedTitle: { fontFamily: FONTS.sansSemiBold, fontSize: 13.5, color: COLORS.foreground },
  seedSub: { fontFamily: FONTS.sans, fontSize: 12, color: COLORS.mutedForeground },
  pricingHeader: { flexDirection: "row", alignItems: "center" },
  billingToggleRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  billingSwitchPill: {
    flexDirection: "row",
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.pill,
    padding: 3,
    gap: 4,
  },
  toggleTxt: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.mutedForeground,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  toggleTxtActive: {
    backgroundColor: COLORS.card,
    color: COLORS.foreground,
    fontFamily: FONTS.sansSemiBold,
  },
  mintPill: {
    backgroundColor: COLORS.successSoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  mintText: { fontFamily: FONTS.sansSemiBold, fontSize: 11, color: COLORS.success },
  minutesChip: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  minutesChipText: { fontFamily: FONTS.monoMedium, fontSize: 10.5, color: COLORS.foreground },
  planShell: { borderRadius: 18 },
  planHighlightShell: {
    backgroundColor: COLORS.secondary,
    paddingTop: 6,
    paddingHorizontal: 2,
    paddingBottom: 2,
    borderRadius: 20,
  },
  popularBanner: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 11.5,
    color: COLORS.foreground,
    textAlign: "center",
    marginBottom: 6,
  },
  planCard: { gap: 6 },
  planName: { fontFamily: FONTS.sansBold, fontSize: 16, color: COLORS.foreground },
  priceRow: { flexDirection: "row", alignItems: "baseline", gap: 6 },
  struckPrice: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 16,
    color: COLORS.subtleForeground,
    textDecorationLine: "line-through",
  },
  planPrice: { fontFamily: FONTS.sansBold, fontSize: 22, color: COLORS.foreground },
  perMonth: { fontFamily: FONTS.sans, fontSize: 13, color: COLORS.mutedForeground },
  bulletRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  blackCheckCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  bulletText: { flex: 1, fontFamily: FONTS.sans, fontSize: 12.5, color: COLORS.foreground },
  pagerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingTop: 18,
  },
  pagerDot: {
    height: 6,
    borderRadius: 3,
  },
});
