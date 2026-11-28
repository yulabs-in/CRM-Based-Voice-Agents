import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Bot, CheckCircle2, Paperclip, Send, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/app/PageHeader";
import { VoicePlayButton } from "@/components/app/VoicePicker";
import { useOrg, canWrite } from "@/lib/org";
import { supabase } from "@/lib/supabase";
import { pageHead } from "@/lib/seo";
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
type Message = { from: "bot" | "user"; text: string };

const PURPOSES: AgentPurpose[] = ["sales", "support", "reminders", "surveys", "collections"];

function AgentBuilderPage() {
  const { org, role } = useOrg();
  const queryClient = useQueryClient();
  const [step, setStep] = useState<Step>("script");
  const [messages, setMessages] = useState<Message[]>([
    {
      from: "bot",
      text: "Hi! I'll build your voice agent. Paste your call script or instructions below, or attach a text file (.txt, .md, .json, .csv). You can also just describe what the agent should do.",
    },
  ]);
  const [draft, setDraft] = useState<Partial<AgentDraft>>({});
  const [analysis, setAnalysis] = useState<ScriptAnalysis | null>(null);
  const [gender, setGender] = useState<VoiceGender | null>(null);
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, step]);

  const say = (from: Message["from"], text: string) =>
    setMessages((current) => [...current, { from, text }]);
  const go = (next: Step, botText: string) => {
    setStep(next);
    say("bot", botText);
  };

  const voiceOptions: Voice[] = useMemo(() => {
    if (!gender || !draft.language) return [];
    const all = filterVoices(VOICES, { gender, language: draft.language });
    // Show Classic first (works in all 11 languages), a handful at a time.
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
      <p className="text-sm text-muted-foreground">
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
    go(
      "language",
      `Got your script.${found} Which language should the agent speak?${result.languageGuess ? ` It looks like ${languageLabel(result.languageGuess)}.` : ""}`,
    );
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

  const voiceLabel = VOICES.find((voice) => voice.id === draft.voice)?.speaker ?? draft.voice;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader
        title="Agent Builder"
        description="Build a voice agent by chatting. Your script stays in your workspace."
      />
      <div className="flex min-h-[28rem] flex-col rounded-2xl border bg-card">
        <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex gap-2 ${message.from === "user" ? "justify-end" : ""}`}
            >
              {message.from === "bot" && (
                <span className="mt-1 grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                  <Bot className="size-4" />
                </span>
              )}
              <p
                className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm ${message.from === "user" ? "bg-primary text-primary-foreground" : "bg-muted"}`}
              >
                {message.text}
              </p>
              {message.from === "user" && (
                <span className="mt-1 grid size-7 shrink-0 place-items-center rounded-full bg-muted">
                  <User className="size-4" />
                </span>
              )}
            </div>
          ))}
          <div ref={endRef} />
        </div>

        <div className="space-y-3 border-t p-4">
          {step === "script" && (
            <div className="space-y-2">
              <Textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                rows={6}
                placeholder="Paste your script, FAQs, pricing, or describe the agent…"
                aria-label="Agent script"
              />
              <div className="flex flex-wrap justify-between gap-2">
                <>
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
                  <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
                    <Paperclip /> Attach file
                  </Button>
                </>
                <Button type="button" variant="hero" onClick={() => submitScript(input)}>
                  <Send /> Send
                </Button>
              </div>
            </div>
          )}

          {step === "language" && (
            <div className="flex flex-wrap gap-2">
              {[...VOICE_LANGUAGES]
                .sort((a) => (a.code === analysis?.languageGuess ? -1 : 0))
                .map((lang) => (
                  <Button
                    key={lang.code}
                    type="button"
                    size="sm"
                    variant={lang.code === analysis?.languageGuess ? "default" : "outline"}
                    onClick={() => pickLanguage(lang.code)}
                  >
                    {lang.label}
                  </Button>
                ))}
            </div>
          )}

          {step === "gender" && (
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => pickGender("male")}>
                Male voice
              </Button>
              <Button type="button" variant="outline" onClick={() => pickGender("female")}>
                Female voice
              </Button>
            </div>
          )}

          {step === "voice" && (
            <div className="space-y-2">
              <div className="grid gap-2 sm:grid-cols-2">
                {voiceOptions.map((voice) => (
                  <div
                    key={voice.id}
                    className="flex items-center justify-between gap-2 rounded-xl border p-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{voice.speaker}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {voice.style} · {voice.model === "bulbul:v3" ? "Classic" : "Flash"}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <VoicePlayButton voice={voice} languageCode={draft.language ?? "en-IN"} />
                      <Button type="button" size="sm" onClick={() => pickVoice(voice)}>
                        Use
                      </Button>
                    </div>
                  </div>
                ))}
                {!voiceOptions.length && (
                  <p className="text-sm text-muted-foreground">
                    No {gender} voices for this language yet. Try another language.
                  </p>
                )}
              </div>
              <div className="flex gap-2">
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

          {(step === "name" || step === "greeting" || step === "sarvam") && (
            <form
              className="flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (step === "name") submitName(input);
                else if (step === "greeting") submitGreeting(input);
                else submitSarvam(input);
              }}
            >
              {step === "greeting" ? (
                <Textarea
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  rows={2}
                  aria-label="Opening line"
                />
              ) : (
                <Input
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder={
                    step === "name"
                      ? "e.g. Priya from Acme Insurance"
                      : "Voice engine agent ID (optional)"
                  }
                  aria-label={step === "name" ? "Agent name" : "Voice engine agent ID"}
                />
              )}
              <Button type="submit" variant="hero">
                <Send /> {step === "sarvam" && !input.trim() ? "Skip" : "Send"}
              </Button>
            </form>
          )}

          {step === "purpose" && (
            <div className="flex flex-wrap gap-2">
              {PURPOSES.map((purpose) => (
                <Button
                  key={purpose}
                  type="button"
                  size="sm"
                  variant="outline"
                  className="capitalize"
                  onClick={() => pickPurpose(purpose)}
                >
                  {purpose}
                </Button>
              ))}
            </div>
          )}

          {step === "confirm" && (
            <div className="space-y-3">
              <dl className="grid gap-x-4 gap-y-1 rounded-xl bg-muted/50 p-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">Name</dt>
                  <dd className="font-medium">{draft.name}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Language</dt>
                  <dd className="font-medium">{languageLabel(draft.language ?? "")}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Voice</dt>
                  <dd className="font-medium">
                    {voiceLabel} ({draft.voiceModel})
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Purpose</dt>
                  <dd className="font-medium capitalize">{draft.purpose}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-muted-foreground">Opening line</dt>
                  <dd className="font-medium">{draft.greeting || "—"}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-muted-foreground">Script</dt>
                  <dd className="line-clamp-3 text-muted-foreground">{draft.instructions}</dd>
                </div>
              </dl>
              <Button
                type="button"
                variant="hero"
                disabled={create.isPending}
                onClick={() => create.mutate()}
              >
                <CheckCircle2 /> {create.isPending ? "Creating…" : "Create agent"}
              </Button>
            </div>
          )}

          {step === "done" && (
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="hero">
                <Link to="/voice-agents">Open Voice Agents</Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setStep("script");
                  setDraft({});
                  setAnalysis(null);
                  setGender(null);
                  setMessages([
                    {
                      from: "bot",
                      text: "Let's build another one. Paste a script or attach a file.",
                    },
                  ]);
                }}
              >
                Build another
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
