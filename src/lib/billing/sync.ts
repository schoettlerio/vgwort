import type Stripe from "stripe";
import { eq } from "drizzle-orm";

import {
  getDb,
  hasDatabase,
  processedStripeEvents,
  subscriptions,
  users,
  type SubscriptionStatus,
} from "@/lib/db";

import { resolvePlanFromPriceId, type BillingInterval, type PlanId } from "./plans";

/**
 * Stripe has more statuses than we care about. Anything that does not grant
 * access collapses to `canceled` so entitlement checks stay simple.
 */
export function mapStripeStatus(
  status: Stripe.Subscription.Status,
): SubscriptionStatus {
  switch (status) {
    case "active":
      return "active";
    case "trialing":
      return "trialing";
    case "past_due":
      return "past_due";
    case "incomplete":
      return "incomplete";
    case "incomplete_expired":
    case "canceled":
    case "unpaid":
    case "paused":
      return "canceled";
    default:
      return "canceled";
  }
}

/**
 * As of Stripe API 2025-03-31 the period moved from the subscription to its
 * items. Read it from the first item and fall back to the legacy field.
 */
export function readCurrentPeriodEnd(
  subscription: Stripe.Subscription,
): Date | null {
  const fromItem = subscription.items?.data?.[0]?.current_period_end;
  const legacy = (subscription as unknown as { current_period_end?: number })
    .current_period_end;
  const seconds = fromItem ?? legacy;
  return typeof seconds === "number" ? new Date(seconds * 1000) : null;
}

function resolveUserId(subscription: Stripe.Subscription): string | null {
  const fromMetadata = subscription.metadata?.userId;
  return fromMetadata && fromMetadata.length > 0 ? fromMetadata : null;
}

async function findUserIdByCustomer(
  customerId: string,
): Promise<string | null> {
  const db = getDb();
  const user = await db.query.users.findFirst({
    where: eq(users.stripeCustomerId, customerId),
    columns: { id: true },
  });
  return user?.id ?? null;
}

/**
 * Writes the authoritative Stripe state into our subscriptions table.
 * The plan is derived from the price id rather than metadata, so a plan change
 * made inside the Stripe dashboard is picked up correctly.
 */
export async function applySubscription(
  subscription: Stripe.Subscription,
): Promise<{ applied: boolean; reason?: string }> {
  if (!hasDatabase()) return { applied: false, reason: "no_database" };
  const db = getDb();

  const customerId =
    typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer.id;

  const userId =
    resolveUserId(subscription) ?? (await findUserIdByCustomer(customerId));

  if (!userId) {
    return { applied: false, reason: "user_not_found" };
  }

  const priceId = subscription.items?.data?.[0]?.price?.id ?? null;
  const resolved = priceId ? resolvePlanFromPriceId(priceId) : null;

  if (!resolved) {
    return { applied: false, reason: `unknown_price:${priceId ?? "none"}` };
  }

  const plan: PlanId = resolved.planId;
  const interval: BillingInterval = resolved.interval;
  const status = mapStripeStatus(subscription.status);
  const now = new Date();

  const values = {
    userId,
    plan,
    interval,
    status,
    stripeSubscriptionId: subscription.id,
    stripePriceId: priceId,
    currentPeriodEnd: readCurrentPeriodEnd(subscription),
    cancelAtPeriodEnd: subscription.cancel_at_period_end ?? false,
    updatedAt: now,
  };

  await db
    .insert(subscriptions)
    .values(values)
    .onConflictDoUpdate({
      target: subscriptions.userId,
      set: {
        plan: values.plan,
        interval: values.interval,
        status: values.status,
        stripeSubscriptionId: values.stripeSubscriptionId,
        stripePriceId: values.stripePriceId,
        currentPeriodEnd: values.currentPeriodEnd,
        cancelAtPeriodEnd: values.cancelAtPeriodEnd,
        updatedAt: now,
      },
    });

  // Keep the customer id on the user so the portal works even if checkout
  // was completed on another device.
  await db
    .update(users)
    .set({ stripeCustomerId: customerId, updatedAt: now })
    .where(eq(users.id, userId));

  return { applied: true };
}

/** Marks a subscription as ended; the user falls back to the free plan. */
export async function cancelSubscription(
  subscription: Stripe.Subscription,
): Promise<void> {
  if (!hasDatabase()) return;
  const db = getDb();

  await db
    .update(subscriptions)
    .set({ status: "canceled", updatedAt: new Date() })
    .where(eq(subscriptions.stripeSubscriptionId, subscription.id));
}

/**
 * Records an event id before processing. Returns false when the event was
 * already handled, which happens routinely because Stripe retries.
 */
export async function claimEvent(
  eventId: string,
  eventType: string,
): Promise<boolean> {
  if (!hasDatabase()) return true;
  const db = getDb();

  const inserted = await db
    .insert(processedStripeEvents)
    .values({ id: eventId, type: eventType })
    .onConflictDoNothing()
    .returning({ id: processedStripeEvents.id });

  return inserted.length > 0;
}

/**
 * Releases a claim so a failed event can be retried. Without this a transient
 * database error would mark the event as handled and lose it for good.
 */
export async function releaseEvent(eventId: string): Promise<void> {
  if (!hasDatabase()) return;
  const db = getDb();
  await db
    .delete(processedStripeEvents)
    .where(eq(processedStripeEvents.id, eventId));
}
