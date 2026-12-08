import { describe, expect, it } from "vitest";
import { PLANS, effectivePlanId, planFor } from "@/lib/plans";
import { PRICES, currencyForCountry, formatPrice, isCurrency } from "@/lib/pricing";

describe("plans", () => {
  it("steps up viewers, and only Plus downloads", () => {
    expect([PLANS.free, PLANS.basic, PLANS.plus].map((p) => p.maxConcurrentViewers)).toEqual([40, 60, 300]);
    expect([PLANS.free, PLANS.basic, PLANS.plus].map((p) => p.emailInvites)).toEqual([false, true, true]);
    expect([PLANS.free, PLANS.basic, PLANS.plus].map((p) => p.recordingDownload)).toEqual([false, false, true]);
  });

  it("an expired pass reads as Free; no end date never expires", () => {
    const now = new Date("2026-12-08T12:00:00Z");
    expect(effectivePlanId({ plan: "plus", planExpiresAt: new Date("2026-12-09T00:00:00Z") }, now)).toBe("plus");
    expect(effectivePlanId({ plan: "plus", planExpiresAt: new Date("2026-12-08T11:59:59Z") }, now)).toBe("free");
    expect(effectivePlanId({ plan: "basic", planExpiresAt: null }, now)).toBe("basic");
    expect(effectivePlanId(null)).toBe("free");
    expect(planFor({ plan: "basic" }).name).toBe("Basic");
  });
});

describe("pricing", () => {
  it("shows rupees in India and dollars elsewhere", () => {
    expect(currencyForCountry("IN")).toBe("INR");
    expect(currencyForCountry("in")).toBe("INR");
    expect(currencyForCountry("US")).toBe("USD");
    expect(currencyForCountry("GB")).toBe("USD");
    expect(currencyForCountry(null)).toBe("USD");
    expect(isCurrency("INR")).toBe(true);
    expect(isCurrency("EUR")).toBe(false);
  });

  it("formats whole amounts in the local style", () => {
    expect(formatPrice(9, "USD")).toBe("$9");
    expect(formatPrice(299, "INR")).toBe("₹299");
    expect(formatPrice(1299, "INR")).toBe("₹1,299");
    expect(formatPrice(0, "INR")).toBe("₹0");
  });

  it("Plus costs more than Basic in every market and billing", () => {
    for (const c of ["USD", "INR"] as const)
      for (const b of ["event", "monthly"] as const) expect(PRICES.plus[c][b]).toBeGreaterThan(PRICES.basic[c][b]);
  });
});
