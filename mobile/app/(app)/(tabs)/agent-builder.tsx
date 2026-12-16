import { useRef, useState, type ComponentRef } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAudioPlayer } from "expo-audio";
import { ArrowUp, Check, ChevronLeft, ChevronRight, Pencil, Play, RotateCcw } from "lucide-react-native";
import { COLORS, FONTS, RADIUS, SHADOWS } from "@/theme/tokens";
import { AppScreen, StatusBadge, triggerHaptic } from "@/components/ui/Primitives";
import { SarvaLogo } from "@/components/ui/SarvaLogo";
import { MotionPressable, RiseIn, TypingDots } from "@/components/motion/RiseIn";
import { VoiceEmojiAvatar, type AvatarMood } from "@/components/motion/VoiceEmojiAvatar";
import { useOrg, canWrite } from "@/lib/org";
import { supabase } from "@/lib/supabase";
import { callMobileBridge } from "@/lib/api";
import {
  analyzeScript,
  toVoiceAgentRow,
  validateDraft,
  type AgentDraft,
  type AgentPurpose,
} from "@/lib/agent-builder";
import {
  VOICES,
  VOICE_LANGUAGES,
  filterVoices,
  languageLabel,
  type VoiceGender,
} from "@/lib/voices";

type Step =
  | "script"
  | "language"
  | "gender"
  | "voice"
  | "name"
  | "purpose"
  | "greeting"
  | "sarvam"
  | "confirm"
  | "done";

type SummaryRow = { label: string; value: string };

type ChatMsg = {
  id: string;
  from: "bot" | "user";
  text: string;
  stepTag?: Step;
  summaryRows?: SummaryRow[];
  mood?: AvatarMood;
};

const PURPOSES: AgentPurpose[] = ["sales", "support", "reminders", "surveys", "collections"];

const SCRIPT_SUGGESTIONS = [
  {
    label: "Sales qualification call",
    text: "Call leads who requested a quote, ask about budget and timeline, and book a consultation callback.",
  },
  {
    label: "Policy renewal reminder",
    text: "Remind existing customers about their upcoming policy renewal this week and offer to send a payment link.",
  },
  {
    label: "Appointment confirmation",
    text: "Confirm tomorrow's scheduled meeting time with the customer and ask if they want to reschedule.",
  },
];

export default function AgentBuilderScreen() {
  const { org, role } = useOrg();
  const qc = useQueryClient();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [step, setStep] = useState<Step>("script");
  const [input, setInput] = useState("");
  const [draft, setDraft] = useState<Partial<AgentDraft>>({});
  const [gender, setGender] = useState<VoiceGender>("female");
  const [typing, setTyping] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [savedAgentId, setSavedAgentId] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: "intro-1",
      from: "bot",
      text: "Hey! I'm your Yulabs voice builder. Pick a starter script below or type what your agent should say on calls.",
      mood: "asking",
    },
  ]);

  const audioPlayer = useAudioPlayer(previewUrl ? { uri: previewUrl } : null);
  const writable = canWrite(role);

  const createAgent = useMutation({
    mutationFn: async (readyDraft: AgentDraft) => {
      const row = toVoiceAgentRow(readyDraft, org.id);
      const { data, error } = await supabase.from("voice_agents").insert(row).select("id").single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: (id) => {
      triggerHaptic("success");
      setSavedAgentId(id);
      setStep("done");
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-done`,
          from: "bot",
          text: `All set! "${draft.name}" is saved inside ${org.name} and ready for testing.`,
          mood: "ready",
        },
      ]);
      void qc.invalidateQueries({ queryKey: ["mobile-active-agents", org.id] });
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
    },
  });

  function scrollBottom() {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
  }

  function advanceConversation(
    userText: string,
    userStep: Step,
    botBubbles: { text: string; summaryRows?: SummaryRow[]; mood?: AvatarMood }[],
    nextStep: Step,
  ) {
    const uid = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setMessages((prev) => [
      ...prev,
      { id: `${uid}-u`, from: "user", text: userText, stepTag: userStep },
    ]);
    setTyping(true);
    scrollBottom();

    setTimeout(() => {
      setTyping(false);
      setMessages((prev) => [
        ...prev,
        ...botBubbles.map((b, idx) => ({
          id: `${uid}-b-${idx}`,
          from: "bot" as const,
          text: b.text,
          summaryRows: b.summaryRows,
          mood: b.mood ?? "asking",
        })),
      ]);
      setStep(nextStep);
      scrollBottom();
    }, 260);
  }

  function submitScript(text: string) {
    const clean = text.trim();
    if (!clean) return;
    setInput("");
    const analysis = analyzeScript(clean);
    const nextDraft: Partial<AgentDraft> = {
      instructions: analysis.instructions,
      language: analysis.languageGuess ?? "en-IN",
      name: analysis.nameGuess ?? "Yulabs Voice Agent",
      purpose: analysis.purposeGuess,
      greeting: analysis.greeting ?? "Hello, am I speaking with {{customer_name}}?",
    };
    setDraft(nextDraft);

    const rows: SummaryRow[] = [
      { label: "Detected intent", value: analysis.purposeGuess },
      { label: "Suggested language", value: languageLabel(nextDraft.language!) },
      {
        label: "Variables found",
        value: analysis.variables.length ? analysis.variables.join(", ") : "None yet",
      },
    ];

    advanceConversation(
      clean,
      "script",
      [
        { text: "Got your script. Here is what I extracted from it:", summaryRows: rows },
        { text: "Which language should your voice agent speak?", mood: "asking" },
      ],
      "language",
    );
  }

  function pickLanguage(code: string) {
    setDraft((d) => ({ ...d, language: code }));
    advanceConversation(
      languageLabel(code),
      "language",
      [{ text: `Great, ${languageLabel(code)}. Female or male voice?`, mood: "asking" }],
      "gender",
    );
  }

  function pickGender(g: VoiceGender) {
    setGender(g);
    advanceConversation(
      g === "female" ? "Female voice" : "Male voice",
      "gender",
      [{ text: `Tap Play to preview ${languageLabel(draft.language ?? "en-IN")} voices, then pick one.`, mood: "speaking" }],
      "voice",
    );
  }

  function pickVoice(voiceId: string, speaker: string) {
    setDraft((d) => ({ ...d, voice: voiceId }));
    const suggested = draft.name || `${speaker} Agent`;
    advanceConversation(
      `${speaker} (${voiceId})`,
      "voice",
      [{ text: `Nice choice. What should we name this agent? Tap below or type a name.`, mood: "asking" }],
      "name",
    );
    setDraft((d) => ({ ...d, voice: voiceId, name: suggested }));
  }

  function pickName(cleanName: string) {
    setDraft((d) => ({ ...d, name: cleanName }));
    advanceConversation(
      cleanName,
      "name",
      [{ text: `What is ${cleanName}'s primary CRM job?`, mood: "asking" }],
      "purpose",
    );
  }

  function pickPurpose(purpose: AgentPurpose) {
    setDraft((d) => ({ ...d, purpose }));
    advanceConversation(
      purpose,
      "purpose",
      [{ text: "What should the agent say first when someone picks up?", mood: "asking" }],
      "greeting",
    );
  }

  function pickGreeting(greeting: string) {
    setDraft((d) => ({ ...d, greeting }));
    advanceConversation(
      greeting,
      "greeting",
      [{ text: "Last question — paste a Sarvam Agent ID to link now, or skip and link later.", mood: "asking" }],
      "sarvam",
    );
  }

  function finishSarvam(val: string | null) {
    const finalDraft: Partial<AgentDraft> = { ...draft, sarvamAgentId: val };
    setDraft(finalDraft);
    const reviewRows: SummaryRow[] = [
      { label: "Agent name", value: finalDraft.name || "Yulabs Agent" },
      { label: "Language", value: languageLabel(finalDraft.language ?? "en-IN") },
      { label: "Voice ID", value: finalDraft.voice || "—" },
      { label: "Purpose", value: finalDraft.purpose || "sales" },
      { label: "Link status", value: val ? "Active (Linked)" : "Draft" },
    ];

    advanceConversation(
      val ? `Link ID: ${val}` : "Skip for now",
      "sarvam",
      [
        {
          text: "Everything looks solid. Review your voice agent card and tap Approve below.",
          summaryRows: reviewRows,
          mood: "ready",
        },
      ],
      "confirm",
    );
  }

  function jumpEdit(stepToEdit: Step) {
    triggerHaptic();
    setStep(stepToEdit);
    scrollBottom();
  }

  function submitTyped() {
    const clean = input.trim();
    if (!clean) return;
    setInput("");
    if (step === "script") return submitScript(clean);
    if (step === "name") return pickName(clean);
    if (step === "greeting") return pickGreeting(clean);
    if (step === "sarvam") return finishSarvam(clean.toLowerCase() === "skip" ? null : clean);
  }

  function resetChat() {
    triggerHaptic();
    setStep("script");
    setDraft({});
    setSavedAgentId(null);
    setMessages([
      {
        id: "intro-reset",
        from: "bot",
        text: "Fresh start! Pick a template below or type what your agent should say.",
        mood: "asking",
      },
    ]);
  }

  async function previewSample(voiceId: string) {
    triggerHaptic();
    setPreviewingId(voiceId);
    try {
      const res = await callMobileBridge<{ url: string }>("preview_voice", {
        voiceId,
        languageCode: draft.language ?? "en-IN",
      });
      setPreviewUrl(res.url);
      setTimeout(() => audioPlayer.play(), 100);
    } catch {
      setPreviewingId(null);
    }
  }

  const candidateVoices = filterVoices(VOICES, {
    language: draft.language ?? "en-IN",
    gender,
  }).slice(0, 6);

  return (
    <AppScreen scrollable={false} hasTabBar={false}>
      {/* Lemonade-style centered top navigation bar */}
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.topIconBtn}>
          <ChevronLeft size={20} color={COLORS.foreground} />
        </Pressable>
        <View style={styles.topCenter}>
          <SarvaLogo size="sm" />
          <StatusBadge value={step === "done" ? "active" : step} />
        </View>
        <Pressable onPress={resetChat} style={styles.topResetBtn}>
          <RotateCcw size={14} color={COLORS.mutedForeground} />
          <Text style={styles.topResetText}>Reset</Text>
        </Pressable>
      </View>

      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={styles.chatScroll}
        keyboardShouldPersistTaps="handled"
      >
        {messages.map((msg, idx) => {
          const isBot = msg.from === "bot";
          const nextIsSameBot = isBot && messages[idx + 1]?.from === "bot";

          if (!isBot) {
            return (
              <RiseIn key={msg.id} style={styles.userWrap}>
                <View style={styles.userRow}>
                  {msg.stepTag && step !== "done" ? (
                    <Pressable
                      onPress={() => jumpEdit(msg.stepTag!)}
                      style={[styles.editCircle, SHADOWS.soft]}
                      accessibilityLabel="Edit step"
                    >
                      <Pencil size={11} color={COLORS.mutedForeground} />
                    </Pressable>
                  ) : null}
                  <View style={styles.userPill}>
                    <Text style={styles.userText}>{msg.text}</Text>
                  </View>
                </View>
              </RiseIn>
            );
          }

          return (
            <RiseIn key={msg.id} style={styles.botWrap}>
              <View style={styles.botRow}>
                <View style={styles.avatarSlot}>
                  {!nextIsSameBot ? <VoiceEmojiAvatar mood={msg.mood ?? "asking"} size={36} /> : null}
                </View>
                <View style={{ flex: 1, gap: 8 }}>
                  <View style={[styles.botBubble, nextIsSameBot && styles.botBubbleStacked]}>
                    <Text style={styles.botText}>{msg.text}</Text>
                  </View>

                  {msg.summaryRows ? (
                    <View style={[styles.darkSummaryCard, SHADOWS.soft]}>
                      {msg.summaryRows.map((row, rIdx) => (
                        <View
                          key={row.label}
                          style={[
                            styles.summaryRow,
                            rIdx > 0 && styles.summaryRowBorder,
                          ]}
                        >
                          <Text style={styles.summaryKey}>{row.label}</Text>
                          <Text style={styles.summaryVal} numberOfLines={1}>
                            {row.value}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>
              </View>
            </RiseIn>
          );
        })}

        {typing ? (
          <View style={styles.botRow}>
            <View style={styles.avatarSlot}>
              <VoiceEmojiAvatar mood="thinking" size={36} />
            </View>
            <View style={styles.botBubble}>
              <TypingDots />
            </View>
          </View>
        ) : null}
      </ScrollView>

      {/* Bottom docked Lemonade-style action rows + composer above floating glossy tab bar */}
      <View style={styles.bottomDockContainer}>
        <View style={[styles.actionDeck, SHADOWS.float]}>
          {step === "script" &&
            SCRIPT_SUGGESTIONS.map((s, idx) => (
              <MotionPressable
                key={s.label}
                scaleTo={0.985}
                onPress={() => submitScript(s.text)}
                style={[styles.deckRow, idx > 0 && styles.deckDivider]}
              >
                <Text style={styles.deckLabel}>{s.label}</Text>
                <ChevronRight size={16} color={COLORS.mutedForeground} />
              </MotionPressable>
            ))}

          {step === "language" && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.deckPillsScroll}>
              {VOICE_LANGUAGES.map((l) => (
                <MotionPressable
                  key={l.code}
                  onPress={() => pickLanguage(l.code)}
                  style={styles.langPill}
                >
                  <Text style={styles.langPillText}>{l.label}</Text>
                </MotionPressable>
              ))}
            </ScrollView>
          )}

          {step === "gender" && (
            <>
              <MotionPressable scaleTo={0.985} onPress={() => pickGender("female")} style={styles.deckRow}>
                <Text style={styles.deckLabel}>FEMALE VOICES</Text>
                <ChevronRight size={16} color={COLORS.mutedForeground} />
              </MotionPressable>
              <MotionPressable
                scaleTo={0.985}
                onPress={() => pickGender("male")}
                style={[styles.deckRow, styles.deckDivider]}
              >
                <Text style={styles.deckLabel}>MALE VOICES</Text>
                <ChevronRight size={16} color={COLORS.mutedForeground} />
              </MotionPressable>
            </>
          )}

          {step === "voice" && (
            <ScrollView style={{ maxHeight: 196 }}>
              {candidateVoices.map((v, idx) => (
                <View key={v.id} style={[styles.voiceDeckRow, idx > 0 && styles.deckDivider]}>
                  <Pressable
                    onPress={() => void previewSample(v.id)}
                    style={[
                      styles.playBadge,
                      previewingId === v.id && { backgroundColor: COLORS.orbOrange },
                    ]}
                  >
                    <Play size={12} color={COLORS.primaryForeground} />
                  </Pressable>
                  <MotionPressable
                    scaleTo={0.985}
                    onPress={() => pickVoice(v.id, v.speaker)}
                    style={styles.voicePickArea}
                  >
                    <Text style={styles.voicePickTitle}>{v.speaker}</Text>
                    <Text style={styles.voicePickSub}>
                      {v.style} · {v.model}
                    </Text>
                  </MotionPressable>
                  <ChevronRight size={16} color={COLORS.mutedForeground} />
                </View>
              ))}
            </ScrollView>
          )}

          {step === "name" && (
            <MotionPressable
              scaleTo={0.985}
              onPress={() => pickName(draft.name || "Yulabs Agent")}
              style={styles.deckRow}
            >
              <Text style={styles.deckLabel}>USE "{(draft.name || "Yulabs Agent").toUpperCase()}"</Text>
              <ChevronRight size={16} color={COLORS.mutedForeground} />
            </MotionPressable>
          )}

          {step === "purpose" &&
            PURPOSES.map((p, idx) => (
              <MotionPressable
                key={p}
                scaleTo={0.985}
                onPress={() => pickPurpose(p)}
                style={[styles.deckRow, idx > 0 && styles.deckDivider]}
              >
                <Text style={styles.deckLabel}>{p.toUpperCase()}</Text>
                <ChevronRight size={16} color={COLORS.mutedForeground} />
              </MotionPressable>
            ))}

          {step === "greeting" && (
            <MotionPressable
              scaleTo={0.985}
              onPress={() => pickGreeting(draft.greeting || "Hello, am I speaking with {{customer_name}}?")}
              style={styles.deckRow}
            >
              <Text style={styles.deckLabel}>USE SUGGESTED GREETING</Text>
              <ChevronRight size={16} color={COLORS.mutedForeground} />
            </MotionPressable>
          )}

          {step === "sarvam" && (
            <MotionPressable
              scaleTo={0.985}
              onPress={() => finishSarvam(null)}
              style={styles.deckRow}
            >
              <Text style={styles.deckLabel}>SKIP LINKING — SAVE AS DRAFT</Text>
              <ChevronRight size={16} color={COLORS.mutedForeground} />
            </MotionPressable>
          )}

          {step === "confirm" && (
            <MotionPressable
              scaleTo={0.985}
              disabled={!writable || createAgent.isPending || Boolean(validateDraft(draft))}
              onPress={() => {
                const err = validateDraft(draft);
                if (!err) createAgent.mutate(draft as AgentDraft);
              }}
              style={[styles.deckRow, styles.approveDeckRow]}
            >
              <Check size={16} color={COLORS.primaryForeground} />
              <Text style={[styles.deckLabel, { color: COLORS.primaryForeground }]}>
                {createAgent.isPending ? "SAVING AGENT…" : "APPROVE & CREATE AGENT"}
              </Text>
            </MotionPressable>
          )}

          {step === "done" && savedAgentId && (
            <MotionPressable scaleTo={0.985} onPress={resetChat} style={styles.deckRow}>
              <Text style={styles.deckLabel}>CREATE ANOTHER VOICE AGENT</Text>
              <ChevronRight size={16} color={COLORS.mutedForeground} />
            </MotionPressable>
          )}

          {(step === "script" || step === "name" || step === "greeting" || step === "sarvam") && (
            <View style={styles.composerRow}>
              <TextInput
                placeholder={
                  step === "script"
                    ? "Or describe your own call script…"
                    : step === "name"
                      ? "Type custom agent name…"
                      : step === "greeting"
                        ? "Type custom greeting…"
                        : "Paste Sarvam Agent ID…"
                }
                placeholderTextColor={COLORS.subtleForeground}
                value={input}
                onChangeText={setInput}
                onSubmitEditing={submitTyped}
                style={styles.composerInput}
              />
              <MotionPressable onPress={submitTyped} style={styles.sendBtn}>
                <ArrowUp size={16} color={COLORS.primaryForeground} />
              </MotionPressable>
            </View>
          )}
        </View>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  topIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  topCenter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  topTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 16,
    color: COLORS.foreground,
  },
  topResetBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  topResetText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.mutedForeground,
  },
  chatScroll: {
    paddingHorizontal: 14,
    paddingTop: 16,
    paddingBottom: 24,
    gap: 12,
  },
  botWrap: { width: "100%" },
  botRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    maxWidth: "90%",
  },
  avatarSlot: {
    width: 38,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  botBubble: {
    backgroundColor: COLORS.secondary,
    borderRadius: 18,
    borderBottomLeftRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  botBubbleStacked: {
    borderBottomLeftRadius: 18,
  },
  botText: {
    fontFamily: FONTS.sans,
    fontSize: 14.5,
    lineHeight: 20,
    color: COLORS.foreground,
  },
  userWrap: {
    alignItems: "flex-end",
    width: "100%",
  },
  userRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 6,
    maxWidth: "85%",
  },
  editCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  userPill: {
    backgroundColor: COLORS.primaryGlow,
    borderRadius: 20,
    borderBottomRightRadius: 6,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  userText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 14.5,
    lineHeight: 20,
    color: COLORS.primaryForeground,
  },
  darkSummaryCard: {
    backgroundColor: COLORS.primaryGlow,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 10,
  },
  summaryRowBorder: {
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.14)",
  },
  summaryKey: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    color: "rgba(255, 255, 255, 0.78)",
  },
  summaryVal: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13.5,
    color: COLORS.primaryForeground,
    maxWidth: "56%",
    textAlign: "right",
  },
  bottomDockContainer: {
    paddingHorizontal: 14,
    paddingBottom: Platform.OS === "web" ? 88 : 94,
    paddingTop: 4,
  },
  actionDeck: {
    backgroundColor: COLORS.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  deckRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  deckDivider: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  deckLabel: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    letterSpacing: 0.4,
    color: COLORS.foreground,
  },
  approveDeckRow: {
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    gap: 8,
  },
  deckPillsScroll: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  langPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.secondary,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  langPillText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12.5,
    color: COLORS.foreground,
  },
  voiceDeckRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  playBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  voicePickArea: { flex: 1 },
  voicePickTitle: { fontFamily: FONTS.sansBold, fontSize: 13.5, color: COLORS.foreground },
  voicePickSub: { fontFamily: FONTS.sans, fontSize: 11.5, color: COLORS.mutedForeground },
  composerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  composerInput: {
    flex: 1,
    minHeight: 38,
    paddingHorizontal: 8,
    fontFamily: FONTS.sans,
    fontSize: 14,
    color: COLORS.foreground,
  },
  sendBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
});
