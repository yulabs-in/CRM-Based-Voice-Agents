export const inr = (n: unknown) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(n ?? 0));

export const shortDate = (d: unknown) =>
  d
    ? new Date(String(d)).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

export const shortDateTime = (d: unknown) =>
  d
    ? new Date(String(d)).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

export const DEAL_STAGES = [
  { value: "qualification", label: "Qualification" },
  { value: "proposal", label: "Proposal" },
  { value: "negotiation", label: "Negotiation" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
] as const;

export type DealStage = (typeof DEAL_STAGES)[number]["value"];

export function statusTone(status: string | null | undefined): "success" | "warning" | "danger" | "neutral" {
  const s = (status ?? "").toLowerCase();
  if (["completed", "won", "active", "verified", "approved", "paid", "connected", "positive"].includes(s)) {
    return "success";
  }
  if (["paused", "queued", "calling", "in_progress", "retrying", "pending", "launching", "scheduled", "negotiation"].includes(s)) {
    return "warning";
  }
  if (["failed", "lost", "rejected", "blocked", "no_answer", "excluded", "cancelled", "negative"].includes(s)) {
    return "danger";
  }
  return "neutral";
}
