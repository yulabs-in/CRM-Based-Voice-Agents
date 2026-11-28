import { describe, expect, it } from "vitest";
import {
  analyzeScript,
  extractGreeting,
  extractVariables,
  stripRtf,
  toVoiceAgentRow,
  validateDraft,
} from "@/lib/agent-builder";
import { filterVoices, VOICES } from "@/lib/voices";

describe("agent builder script analysis", () => {
  const script = `Agent name: Priya from Acme Insurance
Greeting: "Hello, am I speaking with {customer_name}?"
You help customers renew their policy. Renewal date is {renewal_date}.`;

  it("pulls name, greeting, variables and purpose out of a script", () => {
    const result = analyzeScript(script);
    expect(result.nameGuess).toBe("Priya from Acme Insurance");
    expect(result.greeting).toBe("Hello, am I speaking with {customer_name}?");
    expect(result.variables).toEqual(["customer_name", "renewal_date"]);
    expect(result.purposeGuess).toBe("reminders");
    expect(result.languageGuess).toBe("en-IN");
  });

  it("detects Indian scripts", () => {
    expect(analyzeScript("नमस्ते, मैं आपकी मदद करने के लिए कॉल कर रही हूँ").languageGuess).toBe("hi-IN");
    expect(analyzeScript("నమస్కారం మీ సహాయం కోసం కాల్ చేస్తున్నాను").languageGuess).toBe("te-IN");
  });

  it("falls back to the first hello-like line", () => {
    expect(extractGreeting("Notes\nHello, this is Acme.\nMore")).toBe("Hello, this is Acme.");
    expect(extractGreeting("no greeting here")).toBeNull();
  });

  it("finds single and double brace placeholders once", () => {
    expect(extractVariables("Hi {name}, {{city}} and {name}")).toEqual(["name", "city"]);
  });

  it("strips RTF control words", () => {
    expect(stripRtf("{\\rtf1\\ansi Hello\\par World}")).toBe("Hello\nWorld");
    expect(stripRtf("plain")).toBe("plain");
  });

  it("saves unlinked agents as inactive so they cannot dial another agent's script", () => {
    const draft = {
      name: " A ",
      language: "hi-IN",
      voice: "priya",
      purpose: "sales" as const,
      greeting: "Hi",
      instructions: "Do x",
    };
    const row = toVoiceAgentRow(draft, "org-1");
    expect(row.status).toBe("inactive");
    expect(row.sarvam_agent_id).toBeNull();
    expect(row.name).toBe("A");
    const linked = toVoiceAgentRow({ ...draft, sarvamAgentId: " Agent-123 " }, "org-1");
    expect(linked.status).toBe("active");
    expect(linked.sarvam_agent_id).toBe("Agent-123");
  });

  it("validates required fields", () => {
    expect(validateDraft({})).toMatch(/name/);
    expect(
      validateDraft({ name: "A", language: "hi-IN", voice: "priya", instructions: "x" }),
    ).toBeNull();
  });
});

describe("voice catalog", () => {
  it("includes male and female voices for every language", () => {
    for (const code of [
      "hi-IN",
      "en-IN",
      "ta-IN",
      "te-IN",
      "kn-IN",
      "ml-IN",
      "mr-IN",
      "bn-IN",
      "gu-IN",
      "pa-IN",
      "od-IN",
    ]) {
      expect(
        filterVoices(VOICES, { gender: "male", language: code }).length,
        `male ${code}`,
      ).toBeGreaterThan(0);
      expect(
        filterVoices(VOICES, { gender: "female", language: code }).length,
        `female ${code}`,
      ).toBeGreaterThan(0);
    }
  });

  it("has unique ids and 37 Bulbul V3 voices", () => {
    expect(new Set(VOICES.map((voice) => voice.id)).size).toBe(VOICES.length);
    expect(VOICES.filter((voice) => voice.model === "bulbul:v3")).toHaveLength(37);
  });

  it("filters by gender, pack and search", () => {
    const female = filterVoices(VOICES, { gender: "female" });
    expect(female.every((voice) => voice.gender === "female")).toBe(true);
    expect(filterVoices(VOICES, { model: "bulbul:v3", query: "shubh" })).toHaveLength(1);
  });
});
