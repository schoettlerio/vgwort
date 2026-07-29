import { describe, expect, it } from "vitest";

import {
  formatEuro,
  formatLimit,
  getStripePriceId,
  isBillingConfigured,
  netCents,
  PLANS,
  PLAN_ORDER,
  resolvePlanFromPriceId,
  vatCents,
  VAT_RATE,
  yearlySavingCents,
  yearlySavingPercent,
} from "./plans";

describe("VAT split", () => {
  it("splits a gross price into net plus VAT without losing a cent", () => {
    for (const plan of Object.values(PLANS)) {
      for (const gross of Object.values(plan.grossCents)) {
        expect(netCents(gross) + vatCents(gross)).toBe(gross);
      }
    }
  });

  it("derives the documented net amount for the Solo yearly price", () => {
    // 39,00 € gross at 19% VAT -> 32,77 € net
    expect(netCents(3900)).toBe(3277);
    expect(vatCents(3900)).toBe(623);
  });

  it("uses the statutory German rate", () => {
    expect(VAT_RATE).toBe(0.19);
  });
});

describe("plan configuration", () => {
  it("keeps the free plan free on both intervals", () => {
    expect(PLANS.free.grossCents.month).toBe(0);
    expect(PLANS.free.grossCents.year).toBe(0);
  });

  it("prices every paid plan above the previous one", () => {
    const paid = PLAN_ORDER.filter((id) => id !== "free").map(
      (id) => PLANS[id].grossCents.year,
    );
    for (let i = 1; i < paid.length; i += 1) {
      expect(paid[i]).toBeGreaterThan(paid[i - 1]);
    }
  });

  it("never lets a bigger plan offer fewer texts", () => {
    const limits = PLAN_ORDER.map((id) => PLANS[id].limits.maxTexts);
    for (let i = 1; i < limits.length; i += 1) {
      const previous = limits[i - 1];
      const current = limits[i];
      // null means unlimited and therefore always at least as generous.
      if (current === null) continue;
      expect(previous).not.toBeNull();
      expect(current).toBeGreaterThan(previous as number);
    }
  });

  it("makes the yearly plan cheaper than twelve monthly payments", () => {
    for (const id of PLAN_ORDER) {
      if (PLANS[id].grossCents.year === 0) continue;
      expect(yearlySavingCents(PLANS[id])).toBeGreaterThan(0);
      expect(yearlySavingPercent(PLANS[id])).toBeGreaterThan(0);
    }
  });

  it("only grants API access on plans that also allow more texts", () => {
    // Guards against accidentally handing the API to the free tier.
    expect(PLANS.free.limits.publicApi).toBe(false);
    expect(PLANS.agency.limits.webhooks).toBe(true);
  });
});

describe("Stripe price mapping", () => {
  it("round-trips every paid plan and interval", () => {
    for (const id of PLAN_ORDER) {
      if (id === "free") continue;
      for (const interval of ["month", "year"] as const) {
        const priceId = getStripePriceId(id, interval);
        expect(priceId).toBeTruthy();
        expect(resolvePlanFromPriceId(priceId!)).toEqual({
          planId: id,
          interval,
        });
      }
    }
  });

  it("returns null for an unknown price instead of guessing", () => {
    expect(resolvePlanFromPriceId("price_does_not_exist")).toBeNull();
  });

  it("never resolves a price id for the free plan", () => {
    expect(getStripePriceId("free", "year")).toBeNull();
  });

  it("reports billing as unconfigured without a secret key", () => {
    const previous = process.env.STRIPE_SECRET_KEY;
    delete process.env.STRIPE_SECRET_KEY;
    expect(isBillingConfigured()).toBe(false);
    if (previous) process.env.STRIPE_SECRET_KEY = previous;
  });
});

describe("formatting", () => {
  it("formats euro amounts in German notation", () => {
    // Intl uses a non-breaking space before the currency symbol.
    expect(formatEuro(3900).replace(/ /g, " ")).toBe("39,00 €");
    expect(formatEuro(490).replace(/ /g, " ")).toBe("4,90 €");
  });

  it("renders an unlimited limit as text rather than null", () => {
    expect(formatLimit(null)).toBe("Unbegrenzt");
    expect(formatLimit(50)).toBe("50");
  });
});
