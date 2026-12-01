import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowUp, Check, CheckCircle2, Mic, Plus, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AgentApprovalCard,
  StreamingAnswer,
  ThinkingTrace,
  type ApprovalQuestion,
  type StreamingSource,
  type StreamingToken,
  type TraceRow,
} from "@/components/ui/agent-motion";
import { SelectionActionsBar } from "@/components/ui/selection-actions";
import { PageHeader } from "@/components/app/PageHeader";
import { VoicePlayButton } from "@/components/app/VoicePicker";
import { useOrg, canWrite } from "@/lib/org";
import { supabase } from "@/lib/supabase";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";
import {
  VOICES,
  VOICE_LANGUAGES,
  filterVoices,
  languageLabel,
  type Voice,
  type VoiceGender,
} from "@/lib/voices";
import {
  ACCEPTED_SCRIPT_FILES,
  MAX_SCRIPT_CHARS,
  analyzeScript,
  stripRtf,
  toVoiceAgentRow,
  validateDraft,
  type AgentDraft,
  type AgentPurpose,
  type ScriptAnalysis,
} from "@/lib/agent-builder";

export const Route = createFileRoute("/_authenticated/_app/agent-builder")({
  head: () =>
    pageHead(
      "Agent Builder",
      "Build a voice agent by chatting: send your script, pick a voice, name it.",
    ),
  component: AgentBuilderPage,
});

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
type Message = {
  id: string;
  from: "bot" | "user";
  text: string;
  trace?: {
    active: string;
    done: string;
    rows: TraceRow[];
  };
  stream?: {
    tokens: StreamingToken[];
    sources?: StreamingSource[];
    sourcesLabel?: string;
    followUps?: string[];
  };
};

function toWordTokens(text: string): StreamingToken[] {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => ({ text: word }));
}

const PURPOSES: AgentPurpose[] = ["sales", "support", "reminders", "surveys", "collections"];
const ORBS = ["voice-orb-orange", "voice-orb-violet", "voice-orb-teal", "voice-orb-blue"];
const SCRIPT_SUGGESTIONS = [
  {
    label: "Sales qualification",
    text: "Call leads who requested a quote, ask about their budget and timeline, and schedule a consultation callback.",
  },
  {
    label: "Renewal reminder",
    text: "Remind existing customers about their upcoming policy renewal this week and offer to send a payment link.",
  },
  {
    label: "Appointment confirmation",
    text: "Confirm tomorrow's scheduled meeting time with the customer and ask if they need to reschedule.",
  },
];

function AgentBuilderPage() {
  const { org, role } = useOrg();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<Step>("script");
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState<Partial<AgentDraft>>({});
  const [analysis, setAnalysis] = useState<ScriptAnalysis | null>(null);
  const [gender, setGender] = useState<VoiceGender | null>(null);
  const [input, setInput] = useState("");
  const [listening, setListening] = useState(false);
  const [settledTraces, setSettledTraces] = useState<Record<string, boolean>>({});
  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, step]);

  const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const say = (from: Message["from"], text: string, extra?: Pick<Message, "trace" | "stream">) =>
    setMessages((current) => [
      ...current,
      {
        id: makeId(),
        from,
        text,
        ...(from === "bot" && !extra?.stream ? { stream: { tokens: toWordTokens(text) } } : {}),
        ...extra,
      },
    ]);
  const go = (next: Step, botText: string, extra?: Pick<Message, "trace" | "stream">) => {
    setStep(next);
    say("bot", botText, extra);
  };

  const voiceOptions: Voice[] = useMemo(() => {
    if (!gender || !draft.language) return [];
    const all = filterVoices(VOICES, { gender, language: draft.language });
    return [...all]
      .sort((a, b) => (a.model === b.model ? 0 : a.model === "bulbul:v3" ? -1 : 1))
      .slice(0, 8);
  }, [gender, draft.language]);

  const create = useMutation({
    mutationFn: async () => {
      const problem = validateDraft(draft);
      if (problem) throw new Error(problem);
      const { error } = await supabase
        .from("voice_agents")
        .insert(toVoiceAgentRow(draft as AgentDraft, org.id) as never);
      if (error) throw new Error("Could not save the agent. Try again.");
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["voice_agents"] });
      go(
        "done",
        draft.sarvamAgentId?.trim()
          ? "Done! Your agent is saved and active."
          : "Done! Your agent is saved as inactive until you link it to a voice engine agent (open it in Voice Agents and add the agent ID). That keeps it from dialling with another agent's script.",
      );
    },
    onError: (error) => toast.error(error.message),
  });

  if (!canWrite(role))
    return (
      <p className="text-sm text-[#5c5c5c]">
        You have read-only access, so you cannot build agents.
      </p>
    );

  function submitScript(text: string) {
    const trimmed = text.trim();
    if (trimmed.length < 20) {
      toast.error("Send a bit more detail: at least a couple of sentences.");
      return;
    }
    const result = analyzeScript(trimmed);
    setAnalysis(result);
    setDraft((current) => ({
      ...current,
      instructions: result.instructions,
      purpose: result.purposeGuess,
    }));
    say(
      "user",
      trimmed.length > 400
        ? `${trimmed.slice(0, 400)}… (${trimmed.length.toLocaleString()} characters)`
        : trimmed,
    );
    const found = result.variables.length
      ? ` I found ${result.variables.length} placeholder(s): ${result.variables.map((name) => `{${name}}`).join(", ")}.`
      : "";
    const guessedLang = result.languageGuess ? languageLabel(result.languageGuess) : "English (India)";
    const botReply = `Got your script.${found} Which language should the agent speak?${result.languageGuess ? ` It looks like ${guessedLang}.` : ""}`;
    const streamTokens: StreamingToken[] = [
      ...toWordTokens(`Got your script.${found}`),
      { text: "", cite: true, chipLabel: result.purposeGuess },
      ...toWordTokens(`Which language should the agent speak?`),
    ];
    go("language", botReply, {
      trace: {
        active: "Thinking",
        done: "Thought for 4 seconds",
        rows: [
          { primary: "Reading voice agent script", secondary: `${trimmed.length} chars`, mono: true },
          {
            primary: "Scanning CRM placeholders",
            secondary: result.variables.length ? `${result.variables.length} vars` : "none",
            mono: true,
          },
          { primary: "Matching voice engine purpose", secondary: result.purposeGuess },
          { primary: "Loading multilingual voice catalog", secondary: guessedLang },
        ],
      },
      stream: {
        tokens: streamTokens,
        sourcesLabel: "3 script signals",
        sources: [
          { name: "Detected Purpose", meta: result.purposeGuess, badgeColor: "bg-[#c0542c]" },
          {
            name: "Agent Variables",
            meta: result.variables.length ? result.variables.join(", ") : "none",
            badgeColor: "bg-[#4a6b65]",
          },
          {
            name: "Language Guess",
            meta: guessedLang,
            badgeColor: "bg-[#0a0a0a]",
          },
        ],
        followUps: [
          `Continue with ${guessedLang}`,
          "Start over with a different script",
        ],
      },
    });
    setInput("");
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 2_000_000) {
      toast.error("That file is too large (2 MB max).");
      return;
    }
    const text = stripRtf(await file.text());
    if (text.length > MAX_SCRIPT_CHARS)
      toast.message(`Only the first ${MAX_SCRIPT_CHARS.toLocaleString()} characters were used.`);
    submitScript(text);
  }

  function dictate() {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
    };
    const Rec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Rec) {
      inputRef.current?.focus();
      toast.info("Type or paste your script, or click + to attach a file.");
      return;
    }
    const rec = new Rec();
    rec.lang = "en-IN";
    setListening(true);
    rec.onresult = (e) => {
      const spoken = e.results?.[0]?.[0]?.transcript;
      if (spoken) setInput((prev) => (prev ? `${prev} ${spoken}` : spoken));
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.start();
  }

  function pickLanguage(code: string) {
    setDraft((current) => ({ ...current, language: code }));
    say("user", languageLabel(code));
    go("gender", "Should the agent have a male or a female voice?");
  }

  function pickGender(value: VoiceGender) {
    setGender(value);
    say("user", value === "male" ? "Male" : "Female");
    go(
      "voice",
      `Here are some ${value} voices for ${languageLabel(draft.language ?? "en-IN")}. Press Listen to hear each one, then choose.`,
    );
  }

  function pickVoice(voice: Voice) {
    setDraft((current) => ({ ...current, voice: voice.id, voiceModel: voice.model }));
    say("user", `${voice.speaker} (${voice.style})`);
    go("name", "Nice choice. What should we name this agent?");
    setInput(analysis?.nameGuess ?? "");
  }

  function submitName(value: string) {
    if (!value.trim()) {
      toast.error("Enter a name");
      return;
    }
    setDraft((current) => ({ ...current, name: value.trim() }));
    say("user", value.trim());
    setInput("");
    go("purpose", "What is the agent's main job?");
  }

  function pickPurpose(purpose: AgentPurpose) {
    setDraft((current) => ({ ...current, purpose }));
    say("user", purpose);
    const suggestion = analysis?.greeting ?? "Hello, am I speaking with {customer_name}?";
    setInput(suggestion);
    go(
      "greeting",
      "What should the agent say first when someone picks up? Edit the suggestion or send it as it is.",
    );
  }

  function submitGreeting(value: string) {
    setDraft((current) => ({ ...current, greeting: value.trim() }));
    say("user", value.trim() || "(no opening line)");
    setInput("");
    go(
      "sarvam",
      "Last question: have you already created this agent in your voice engine dashboard? If so, paste its agent ID to activate it now. Otherwise choose Skip and link it later.",
    );
  }

  function submitSarvam(value: string) {
    setDraft((current) => ({ ...current, sarvamAgentId: value.trim() || null }));
    say("user", value.trim() || "Skip");
    setInput("");
    go("confirm", "All set. Review the summary below, then create the agent.");
  }

  function resetChat() {
    setStep("script");
    setDraft({});
    setAnalysis(null);
    setGender(null);
    setInput("");
    setSettledTraces({});
    setMessages([]);
  }

  const approvalQuestions: ApprovalQuestion[] = [
    {
      q: "How should this voice agent verify call consent?",
      type: "radio",
      options: [
        "Confirm spoken consent & check DNC list",
        "Check DNC registry before dialing",
      ],
    },
    {
      q: "Which CRM updates run after a completed call?",
      type: "check",
      options: [
        "Extract answers to calls.answers",
        "Update pipeline stage for qualified leads",
        "Save recording & transcript in workspace",
      ],
    },
    {
      q: `Ready to create "${draft.name || "this voice agent"}"?`,
      type: "radio",
      options: [
        draft.sarvamAgentId ? "Create & activate agent now" : "Create agent & link engine ID later",
        "Save to Voice Agents list",
      ],
    },
  ];

  const voiceLabel = VOICES.find((voice) => voice.id === draft.voice)?.speaker ?? draft.voice;
  const isEmptyStart = messages.length === 0 && step === "script";

  const pillComposer = (
    placeholder: string,
    onSubmit: () => void,
    options?: { allowEmpty?: boolean; emptyLabel?: string; showAttach?: boolean; ariaLabel: string },
  ) => {
    const hasText = input.trim().length > 0;
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className="flex h-13 w-full items-center gap-2 rounded-full border border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-white px-2.5 shadow-soft transition focus-within:border-[#0a0a0a]/25"
      >
        <span className="size-8 shrink-0 rounded-full voice-orb-orange" aria-hidden />
        {options?.showAttach && (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            aria-label="Attach script file"
            className="grid size-8 shrink-0 place-items-center rounded-full text-[#0a0a0a]/75 transition hover:bg-[#ecece8]"
          >
            <Plus className="size-4" />
          </button>
        )}
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={placeholder}
          aria-label={options?.ariaLabel ?? placeholder}
          className="h-full min-w-0 flex-1 bg-transparent px-1 text-sm text-[#0a0a0a] outline-none placeholder:text-[#8a8a8a]"
        />
        <span className="hidden rounded-full bg-[#ecece8] px-2.5 py-0.5 text-[11px] font-medium text-[#5c5c5c] sm:inline">
          Alpha
        </span>
        <button
          type="button"
          onClick={dictate}
          aria-label="Dictate script"
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-full text-[#0a0a0a]/70 transition hover:bg-[#ecece8]",
            listening && "bg-[#ecece8] text-[#0a0a0a]",
          )}
        >
          <Mic className="size-4" />
        </button>
        {options?.allowEmpty && !hasText ? (
          <Button type="submit" size="sm" variant="secondary" className="h-9 shrink-0 rounded-full px-4">
            {options.emptyLabel ?? "Skip"}
          </Button>
        ) : (
          <button
            type="submit"
            disabled={!hasText && !options?.allowEmpty}
            aria-label="Send"
            className={cn(
              "grid size-9 shrink-0 place-items-center rounded-full text-white transition",
              hasText ? "bg-[#0a0a0a] hover:bg-[#26251e]" : "bg-[#9ca3af] cursor-not-allowed",
            )}
          >
            <ArrowUp className="size-4" />
          </button>
        )}
      </form>
    );
  };

  return (
    <div className="flex min-h-[calc(100vh-116px)] w-full flex-col gap-4">
      <input
        ref={fileRef}
        type="file"
        accept={ACCEPTED_SCRIPT_FILES}
        className="hidden"
        onChange={(event) => {
          void onFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />

      {!isEmptyStart && (
        <PageHeader
          title="Agent Builder"
          description="Build a voice agent by chatting. Your script stays in your workspace."
        >
          <Button variant="outline" size="sm" onClick={resetChat}>
            <RotateCcw className="size-3.5" /> New chat
          </Button>
        </PageHeader>
      )}

      {isEmptyStart ? (
        <div className="flex min-h-[68vh] flex-col items-center justify-center px-2 text-center">
          <h1 className="font-display text-[28px] font-normal leading-[36px] tracking-[-0.21px] text-[#0a0a0a]">
            What would you like to create?
          </h1>

          <div className="mt-6 w-full max-w-3xl">
            {pillComposer("Describe your voice agent or paste a script...", () => submitScript(input), {
              showAttach: true,
              ariaLabel: "Agent script",
            })}
          </div>

          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {SCRIPT_SUGGESTIONS.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setInput(s.text)}
                className="rounded-full border border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-white px-3 py-1 text-xs font-medium text-[#5c5c5c] transition hover:border-[#0a0a0a]/30 hover:text-[#0a0a0a]"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-between">
          <div className="flex-1 space-y-5 pb-6" aria-live="polite">
            {messages.map((message) => {
              const showStream = !message.trace || Boolean(settledTraces[message.id]);
              const richResponse = Boolean(
                message.trace ||
                  message.stream?.sources?.length ||
                  message.stream?.followUps?.length,
              );
              return (
                <div
                  key={message.id}
                  className={cn("flex w-full items-start gap-3", message.from === "user" && "justify-end")}
                >
                  {message.from === "bot" && (
                    <span
                      className="mt-0.5 size-7 shrink-0 rounded-full voice-orb-orange shadow-soft"
                      aria-hidden
                    />
                  )}
                  <div
                    className={cn(
                      "break-words text-[14px] leading-relaxed",
                      message.from === "user"
                        ? "max-w-[78%] whitespace-pre-wrap rounded-2xl bg-[#ecece8] px-4 py-2.5 text-[#0a0a0a]"
                        : "min-w-0 flex-1 space-y-2 pt-0.5 text-[#0a0a0a]",
                    )}
                  >
                    {message.from === "bot" && message.trace && (
                      <ThinkingTrace
                        active={message.trace.active}
                        done={message.trace.done}
                        rows={message.trace.rows}
                        onSettled={() =>
                          setSettledTraces((cur) => (cur[message.id] ? cur : { ...cur, [message.id]: true }))
                        }
                      />
                    )}
                    {message.from === "bot" && message.stream && showStream ? (
                      <StreamingAnswer
                        tokens={message.stream.tokens}
                        sources={message.stream.sources}
                        sourcesLabel={message.stream.sourcesLabel}
                        followUps={message.stream.followUps}
                        showActions={richResponse}
                        onFollowUp={(followUpText) => {
                          if (followUpText.startsWith("Start over")) {
                            resetChat();
                          } else if (step === "language") {
                            pickLanguage(analysis?.languageGuess ?? "en-IN");
                          }
                        }}
                      />
                    ) : message.from === "user" ? (
                      message.text
                    ) : null}
                  </div>
                </div>
              );
            })}
            <div ref={endRef} />
          </div>

          <div className="sticky bottom-0 z-10 space-y-3 border-t border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#f7f7f4]/95 pt-3 pb-2 backdrop-blur-sm">
            {step === "script" &&
              pillComposer("Paste your script or describe the agent...", () => submitScript(input), {
                showAttach: true,
                ariaLabel: "Agent script",
              })}

            {step === "language" && (
              <div className="rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-white p-3.5 shadow-soft">
                <p className="mb-2 text-[11px] font-medium text-[#8a8a8a]">Select language</p>
                <div className="flex flex-wrap gap-1.5">
                  {[...VOICE_LANGUAGES]
                    .sort((a) => (a.code === analysis?.languageGuess ? -1 : 0))
                    .map((lang) => (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => pickLanguage(lang.code)}
                        className={cn(
                          "rounded-full border px-3 py-1.5 text-xs font-medium transition",
                          lang.code === analysis?.languageGuess
                            ? "border-[#0a0a0a] bg-[#0a0a0a] text-white"
                            : "border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-[#f7f7f4] text-[#0a0a0a] hover:bg-[#ecece8]",
                        )}
                      >
                        {lang.label}
                      </button>
                    ))}
                </div>
              </div>
            )}

            {step === "gender" && (
              <div className="flex flex-wrap gap-2 rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-white p-3.5 shadow-soft">
                <Button type="button" variant="outline" className="rounded-full bg-[#f7f7f4]" onClick={() => pickGender("male")}>
                  Male voice
                </Button>
                <Button type="button" variant="outline" className="rounded-full bg-[#f7f7f4]" onClick={() => pickGender("female")}>
                  Female voice
                </Button>
              </div>
            )}

            {step === "voice" && (
              <div className="space-y-3 rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-white p-4 shadow-soft">
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {voiceOptions.map((voice, idx) => (
                    <div
                      key={voice.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-[#f7f7f4] p-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={cn("relative size-8 shrink-0 rounded-lg", ORBS[idx % ORBS.length])}
                        >
                          <span className="absolute -right-1 -top-1 grid size-3.5 place-items-center rounded-full bg-[#0a0a0a] text-white">
                            <Check className="size-2" />
                          </span>
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#0a0a0a]">{voice.speaker}</p>
                          <p className="truncate text-xs text-[#5c5c5c]">
                            {voice.style} · {voice.model === "bulbul:v3" ? "Classic" : "Flash"}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-1.5">
                        <VoicePlayButton voice={voice} languageCode={draft.language ?? "en-IN"} />
                        <Button type="button" size="sm" className="rounded-full" onClick={() => pickVoice(voice)}>
                          Use
                        </Button>
                      </div>
                    </div>
                  ))}
                  {!voiceOptions.length && (
                    <p className="text-sm text-[#5c5c5c]">
                      No {gender} voices for this language yet. Try another language.
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      say("user", "Show other gender");
                      setGender(gender === "male" ? "female" : "male");
                    }}
                  >
                    Show {gender === "male" ? "female" : "male"} voices instead
                  </Button>
                  <Button type="button" variant="ghost" size="sm" asChild>
                    <Link to="/voices">Open full voice library</Link>
                  </Button>
                </div>
              </div>
            )}

            {step === "name" &&
              pillComposer("e.g. Priya from Acme Insurance", () => submitName(input), {
                ariaLabel: "Agent name",
              })}

            {step === "greeting" && (
              <div className="space-y-3">
                <SelectionActionsBar
                  lead="Opening voice line:"
                  text={input || analysis?.greeting || "Hello, am I speaking with {customer_name}?"}
                  languageLabel={draft.language ? languageLabel(draft.language) : undefined}
                  onKeep={(rewritten) => setInput(rewritten)}
                />
                {pillComposer("Hello, am I speaking with {customer_name}?", () => submitGreeting(input), {
                  allowEmpty: true,
                  emptyLabel: "Send",
                  ariaLabel: "Opening line",
                })}
              </div>
            )}

            {step === "sarvam" &&
              pillComposer("Voice engine agent ID (optional)", () => submitSarvam(input), {
                allowEmpty: true,
                emptyLabel: "Skip",
                ariaLabel: "Voice engine agent ID",
              })}

            {step === "purpose" && (
              <div className="rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-white p-3.5 shadow-soft">
                <p className="mb-2 text-[11px] font-medium text-[#8a8a8a]">Select primary purpose</p>
                <div className="flex flex-wrap gap-1.5">
                  {PURPOSES.map((purpose) => (
                    <button
                      key={purpose}
                      type="button"
                      onClick={() => pickPurpose(purpose)}
                      className="rounded-full border border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-[#f7f7f4] px-3.5 py-1.5 text-xs font-medium capitalize text-[#0a0a0a] transition hover:bg-[#ecece8]"
                    >
                      {purpose}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === "confirm" && (
              <div className="grid items-start gap-4 lg:grid-cols-[1.2fr_380px]">
                <dl className="grid gap-x-6 gap-y-2.5 rounded-2xl border border-[color-mix(in_srgb,#0a0a0a_10%,#f7f7f4)] bg-white p-4 text-sm shadow-soft sm:grid-cols-2">
                  <div>
                    <dt className="text-[11px] text-[#8a8a8a]">Name</dt>
                    <dd className="font-medium text-[#0a0a0a]">{draft.name}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[#8a8a8a]">Language</dt>
                    <dd className="font-medium text-[#0a0a0a]">{languageLabel(draft.language ?? "")}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[#8a8a8a]">Voice</dt>
                    <dd className="font-medium text-[#0a0a0a]">
                      {voiceLabel} ({draft.voiceModel})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[#8a8a8a]">Purpose</dt>
                    <dd className="font-medium capitalize text-[#0a0a0a]">{draft.purpose}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[11px] text-[#8a8a8a]">Opening line</dt>
                    <dd className="font-medium text-[#0a0a0a]">{draft.greeting || "—"}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[11px] text-[#8a8a8a]">Script</dt>
                    <dd className="line-clamp-3 text-xs text-[#5c5c5c]">{draft.instructions}</dd>
                  </div>
                </dl>

                <div className="flex flex-col gap-3">
                  <AgentApprovalCard
                    className="max-w-none"
                    questions={approvalQuestions}
                    busy={create.isPending}
                    onSubmitted={() => {
                      if (!create.isPending) create.mutate();
                    }}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full rounded-full px-5"
                    disabled={create.isPending}
                    onClick={() => create.mutate()}
                  >
                    <CheckCircle2 className="size-4" /> {create.isPending ? "Creating…" : "Create agent directly"}
                  </Button>
                </div>
              </div>
            )}

            {step === "done" && (
              <div className="flex flex-wrap gap-2">
                <Button asChild className="rounded-full px-5">
                  <Link to="/voice-agents">Open Voice Agents</Link>
                </Button>
                <Button type="button" variant="secondary" className="rounded-full" onClick={resetChat}>
                  Build another
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
