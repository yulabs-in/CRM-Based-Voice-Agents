export const DNC_REFUSAL_MESSAGE =
  "This number is marked do-not-call. Reactivate the contact first if they've asked to be called.";

export function normalizePhoneNumber(input: string): string | null {
  const compact = input.trim().replace(/[\s().-]/g, "");
  if (/^\+[1-9]\d{7,14}$/.test(compact)) return compact;
  const digits = compact.replace(/\D/g, "");
  if (/^[6-9]\d{9}$/.test(digits)) return `+91${digits}`;
  if (/^0[6-9]\d{9}$/.test(digits)) return `+91${digits.slice(1)}`;
  if (/^91[6-9]\d{9}$/.test(digits)) return `+${digits}`;
  return null;
}

export function maskDncPhone(phone: string | null | undefined, showFull: boolean): string {
  const trimmed = (phone ?? "").trim();
  if (!trimmed) return "—";
  if (showFull) return trimmed;
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length <= 4) return "••••";
  const prefix = trimmed.startsWith("+") ? "+" : "";
  const maskedCount = Math.max(4, digits.length - 4);
  return `${prefix}${"•".repeat(maskedCount)}${digits.slice(-4)}`;
}
