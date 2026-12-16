export type CallRow = {
  id: string;
  status: string;
  duration_seconds: number | null;
  sentiment: string | null;
  outcome: string | null;
  started_at: string | null;
  created_at: string;
  answers: unknown;
  recording_path?: string | null;
};

export const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

export function durationLabel(seconds: number | null | undefined): string {
  const s = Math.max(0, Math.round(Number(seconds ?? 0)));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, "0")}`;
}

export function asAnswers(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (v === null || v === undefined || v === "") continue;
    out[k] = typeof v === "string" ? v : JSON.stringify(v);
  }
  return out;
}

export function callKpis(calls: CallRow[]) {
  const done = calls.filter((c) => c.status === "completed");
  const talk = done.reduce((sum, c) => sum + Number(c.duration_seconds ?? 0), 0);
  return {
    total: calls.length,
    connected: done.length,
    connectRate: calls.length ? `${pct(done.length, calls.length)}%` : "—",
    avgDuration: done.length ? Math.round(talk / done.length) : 0,
    talkMinutes: Math.round(talk / 60),
    positive: calls.filter((c) => c.sentiment === "positive").length,
    recordings: calls.filter((c) => Boolean(c.recording_path)).length,
  };
}
