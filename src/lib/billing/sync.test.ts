import type Stripe from "stripe";
import { describe, expect, it } from "vitest";

import { mapStripeStatus, readCurrentPeriodEnd } from "./sync";

describe("mapStripeStatus", () => {
  it("keeps the statuses that grant access", () => {
    expect(mapStripeStatus("active")).toBe("active");
    expect(mapStripeStatus("trialing")).toBe("trialing");
    expect(mapStripeStatus("past_due")).toBe("past_due");
  });

  it("collapses every terminal status to canceled", () => {
    // unpaid means Stripe gave up retrying, so access must end.
    expect(mapStripeStatus("unpaid")).toBe("canceled");
    expect(mapStripeStatus("canceled")).toBe("canceled");
    expect(mapStripeStatus("incomplete_expired")).toBe("canceled");
    expect(mapStripeStatus("paused")).toBe("canceled");
  });

  it("keeps incomplete distinct so a half-finished checkout grants nothing", () => {
    expect(mapStripeStatus("incomplete")).toBe("incomplete");
  });
});

describe("readCurrentPeriodEnd", () => {
  it("reads the period from the subscription item", () => {
    // Since API version 2025-03-31 the field lives on the item, not the sub.
    const subscription = {
      items: { data: [{ current_period_end: 1767225600 }] },
    } as unknown as Stripe.Subscription;

    expect(readCurrentPeriodEnd(subscription)).toEqual(
      new Date(1767225600 * 1000),
    );
  });

  it("falls back to the legacy field on older payloads", () => {
    const subscription = {
      items: { data: [] },
      current_period_end: 1767225600,
    } as unknown as Stripe.Subscription;

    expect(readCurrentPeriodEnd(subscription)).toEqual(
      new Date(1767225600 * 1000),
    );
  });

  it("returns null when neither field is present", () => {
    const subscription = { items: { data: [] } } as unknown as Stripe.Subscription;
    expect(readCurrentPeriodEnd(subscription)).toBeNull();
  });
});
