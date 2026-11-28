import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  billableMinutes,
  callCostPaise,
  formatRupees,
  getPlan,
  PAYG_RATE_PER_MIN_PAISE,
  PLANS,
  SARVAM_VOICE_AGENT_PER_MIN_PAISE,
  topupAmountToPaise,
} from "@/lib/pricing";
import { verifyCheckoutSignature, verifyWebhookSignature } from "@/lib/razorpay.server";

describe("pricing", () => {
  it("charges Sarvam's Rs 3 plus Rs 2 on pay as you go", () => {
    expect(PAYG_RATE_PER_MIN_PAISE).toBe(500);
    expect(getPlan("payg").ratePerMinPaise).toBe(500);
  });

  it("never prices a plan below Sarvam's own per-minute cost", () => {
    for (const plan of PLANS)
      expect(plan.ratePerMinPaise).toBeGreaterThan(SARVAM_VOICE_AGENT_PER_MIN_PAISE);
  });

  it("gives higher tiers a lower rate and bonus credits", () => {
    const [starter, pro, business] = ["starter", "pro", "business"].map(getPlan);
    expect(pro!.ratePerMinPaise).toBeLessThan(starter!.ratePerMinPaise);
    expect(business!.ratePerMinPaise).toBeLessThan(pro!.ratePerMinPaise);
    expect(starter!.creditsPaise).toBe(starter!.pricePaise);
    expect(pro!.creditsPaise).toBeGreaterThan(pro!.pricePaise);
    expect(business!.creditsPaise).toBeGreaterThan(business!.pricePaise);
  });

  it("falls back to pay as you go for unknown plans", () => {
    expect(getPlan("nope").id).toBe("payg");
    expect(getPlan(null).id).toBe("payg");
  });

  it("bills each started minute in full and ignores empty calls", () => {
    expect(billableMinutes(0)).toBe(0);
    expect(billableMinutes(1)).toBe(1);
    expect(billableMinutes(60)).toBe(1);
    expect(billableMinutes(61)).toBe(2);
    expect(billableMinutes(Number.NaN)).toBe(0);
    expect(callCostPaise(125, 500)).toBe(1500);
  });

  it("accepts top-ups from Rs 1 and rejects bad amounts", () => {
    expect(topupAmountToPaise(1)).toBe(100);
    expect(topupAmountToPaise(499.5)).toBe(49950);
    expect(() => topupAmountToPaise(0.5)).toThrow(/Minimum/);
    expect(() => topupAmountToPaise(Number.NaN)).toThrow();
    expect(() => topupAmountToPaise(1e9)).toThrow(/Maximum/);
  });

  it("formats rupees", () => {
    expect(formatRupees(99900)).toBe("Rs 999");
    expect(formatRupees(450)).toBe("Rs 4.50");
  });
});

describe("razorpay signatures", () => {
  const secret = "test_secret";

  it("accepts a correct checkout signature and rejects tampering", () => {
    const signature = createHmac("sha256", secret).update("order_1|pay_1").digest("hex");
    expect(verifyCheckoutSignature("order_1", "pay_1", signature, secret)).toBe(true);
    expect(verifyCheckoutSignature("order_1", "pay_2", signature, secret)).toBe(false);
    expect(verifyCheckoutSignature("order_1", "pay_1", signature.slice(0, -1) + "0", secret)).toBe(
      false,
    );
    expect(verifyCheckoutSignature("order_1", "pay_1", "", secret)).toBe(false);
  });

  it("verifies webhook bodies", () => {
    const body = JSON.stringify({ event: "payment.captured" });
    const signature = createHmac("sha256", "whsec").update(body).digest("hex");
    expect(verifyWebhookSignature(body, signature, "whsec")).toBe(true);
    expect(verifyWebhookSignature(body + " ", signature, "whsec")).toBe(false);
    expect(verifyWebhookSignature(body, signature, "other")).toBe(false);
  });
});
