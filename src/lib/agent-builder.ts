// Pure helpers for the chat-based voice agent builder (no network, fully unit-tested).
export const MAX_SCRIPT_CHARS = 60_000;

export type AgentPurpose = "sales" | "support" | "reminders" | "surveys" | "collections";

export type ScriptAnalysis = {
  instructions: string;
  greeting: string | null;
  variables: string[];
  languageGuess: string | null;
  nameGuess: string | null;
  purposeGuess: AgentPurpose;
};

const SCRIPT_RANGES: [RegExp, string][] = [
  [/[ऀ-ॿ]/, "hi-IN"],
  [/[ఀ-౿]/, "te-IN"],
  [/[஀-௿]/, "ta-IN"],
  [/[ಀ-೿]/, "kn-IN"],
  [/[ഀ-ൿ]/, "ml-IN"],
  [/[ঀ-৿]/, "bn-IN"],
  [/[઀-૿]/, "gu-IN"],
  [/[਀-੿]/, "pa-IN"],
  [/[଀-୿]/, "od-IN"],
];

const PURPOSE_HINTS: [AgentPurpose, RegExp][] = [
  ["collections", /\b(overdue|emi|collection|outstanding|pay(ment)? due|dues)\b/i],
  ["reminders", /\b(remind|renewal|appointment|due date|expir)/i],
  ["surveys", /\b(survey|feedback|rate (us|your)|nps)\b/i],
  ["support", /\b(support|complaint|ticket|help desk|issue|troubleshoot)/i],
  ["sales", /\b(sell|sales|offer|quote|plan|interested|demo|buy|purchase|lead)\b/i],
];

export function guessPurpose(text: string): AgentPurpose {
  for (const [purpose, pattern] of PURPOSE_HINTS) if (pattern.test(text)) return purpose;
  return "sales";
}

export function guessLanguage(text: string): string | null {
  for (const [pattern, code] of SCRIPT_RANGES) if (pattern.test(text)) return code;
  return /[a-z]{3}/i.test(text) ? "en-IN" : null;
}

export function extractVariables(text: string): string[] {
  const found = new Set<string>();
  for (const match of text.matchAll(/\{\{?\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}?\}/g))
    found.add(match[1]!);
  return [...found];
}

/** Picks an opening line: an explicit "Greeting:" line, else the first line that reads like a hello. */
export function extractGreeting(text: string): string | null {
  const labelled = text.match(
    /^\s*(?:greeting|opening line|opening|first line)\s*[:-]\s*["“]?(.+?)["”]?\s*$/im,
  );
  if (labelled?.[1]) return labelled[1].trim().slice(0, 300);
  const hello = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) =>
      /^["“]?(hello|hi\b|hey|namaste|namaskar|vanakkam|good (morning|afternoon|evening)|नमस्|హలో|வணக்கம்)/i.test(
        line,
      ),
    );
  return hello ? hello.replace(/^["“]|["”]$/g, "").slice(0, 300) : null;
}

export function guessAgentName(text: string): string | null {
  const labelled = text.match(/^\s*(?:agent name|name)\s*[:-]\s*(.{2,60})$/im);
  if (labelled?.[1]) return labelled[1].trim();
  const company = text.match(
    /\b(?:for|from|of|at)\s+([A-Z][A-Za-z0-9&.' -]{2,40}?)(?:[,.\n]| is | helps | calls )/,
  );
  return company?.[1] ? `${company[1].trim()} Agent` : null;
}

export function analyzeScript(raw: string): ScriptAnalysis {
  const instructions = raw.replace(/\r\n/g, "\n").trim().slice(0, MAX_SCRIPT_CHARS);
  return {
    instructions,
    greeting: extractGreeting(instructions),
    variables: extractVariables(instructions),
    languageGuess: guessLanguage(instructions),
    nameGuess: guessAgentName(instructions),
    purposeGuess: guessPurpose(instructions),
  };
}

export type AgentDraft = {
  name: string;
  language: string;
  voice: string;
  voiceModel?: string;
  purpose: AgentPurpose;
  greeting: string;
  instructions: string;
  sarvamAgentId?: string | null;
};

/** Row for voice_agents. Builder agents start inactive unless linked to a real voice engine agent, so they can never dial with another agent's script. */
export function toVoiceAgentRow(draft: AgentDraft, organizationId: string) {
  const linked = Boolean(draft.sarvamAgentId?.trim());
  return {
    organization_id: organizationId,
    name: draft.name.trim().slice(0, 120),
    language: draft.language,
    voice: draft.voice,
    purpose: draft.purpose,
    greeting: draft.greeting.trim() || null,
    instructions: draft.instructions.trim() || null,
    sarvam_agent_id: linked ? draft.sarvamAgentId!.trim() : null,
    status: linked ? "active" : "inactive",
    agent_variables: {},
  };
}

export function validateDraft(draft: Partial<AgentDraft>): string | null {
  if (!draft.name?.trim()) return "Give the agent a name";
  if (!draft.language) return "Choose a language";
  if (!draft.voice) return "Choose a voice";
  if (!draft.instructions?.trim()) return "Send a script or describe what the agent should do";
  return null;
}

/** Text file types the chat accepts (read in the browser, never uploaded). */
export const ACCEPTED_SCRIPT_FILES = ".txt,.md,.markdown,.json,.csv,.rtf";

export function stripRtf(text: string): string {
  if (!text.startsWith("{\\rtf")) return text;
  return text
    .replace(/\\par[d]? ?/g, "\n")
    .replace(/\\'[0-9a-f]{2}/gi, "")
    .replace(/\\[a-z]+-?\d* ?/gi, "")
    .replace(/[{}]/g, "")
    .trim();
}
