import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { analyzeScript, validateDraft } from "../../mobile/src/lib/agent-builder";
import { normalizePhoneNumber, maskDncPhone } from "../../mobile/src/lib/dnc";
import { splitIntoChunks } from "../../mobile/src/lib/chunking";

describe("mobile security & domain helpers", () => {
  it("splits long JWT session payloads into <=1800-char SecureStore chunks cleanly", () => {
    const token = "a".repeat(4000);
    const chunks = splitIntoChunks(token, 1800);
    expect(chunks.length).toBe(3);
    expect(chunks.join("")).toBe(token);
    expect(chunks.every((c) => c.length <= 1800)).toBe(true);
  });

  it("normalizes Indian & E.164 phone numbers and masks DNC numbers for non-admins", () => {
    expect(normalizePhoneNumber("98765 43210")).toBe("+919876543210");
    expect(normalizePhoneNumber("09876543210")).toBe("+919876543210");
    expect(maskDncPhone("+919876543210", false)).toBe("+••••••••3210");
    expect(maskDncPhone("+919876543210", true)).toBe("+919876543210");
  });

  it("analyzes agent scripts and validates drafts cleanly", () => {
    const parsed = analyzeScript(
      "Hello {{customer_name}}, calling about your overdue EMI payment for Acme Fin.",
    );
    expect(parsed.purposeGuess).toBe("collections");
    expect(parsed.variables).toContain("customer_name");
    expect(validateDraft({ name: "Test Agent", language: "en-IN", voice: "shubh" })).toBe(
      "Send a script or describe what the agent should do",
    );
  });

  it("ignores .env and ships zero server secrets in mobile/.env.example", () => {
    const mobileDir = path.resolve(process.cwd(), "mobile");
    const gitignore = fs.readFileSync(path.join(mobileDir, ".gitignore"), "utf8");
    const envExample = fs.readFileSync(path.join(mobileDir, ".env.example"), "utf8");
    expect(gitignore).toContain(".env");
    expect(envExample).not.toContain("SERVICE_ROLE");
    expect(envExample).not.toContain("SARVAM_API_KEY");
    expect(envExample).not.toContain("RAZORPAY_KEY_SECRET");

    const appConfig = fs.readFileSync(path.join(mobileDir, "app.config.ts"), "utf8");
    const libConfig = fs.readFileSync(path.join(mobileDir, "src/lib/config.ts"), "utf8");
    for (const content of [appConfig, libConfig]) {
      expect(content).not.toContain("SERVICE_ROLE");
      expect(content).not.toContain("SARVAM_API_KEY");
      expect(content).not.toContain("RAZORPAY_KEY_SECRET");
    }
  });
});
