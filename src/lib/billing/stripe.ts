import Stripe from "stripe";
import { eq } from "drizzle-orm";

import { getDb, hasDatabase, users } from "@/lib/db";

import {
  getStripePriceId,
  type BillingInterval,
  type PlanId,
} from "./plans";

let _stripe: Stripe | null = null;

/** Returns null when Stripe is not configured, so the app still runs locally. */
export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!_stripe) {
    _stripe = new Stripe(key);
  }
  return _stripe;
}

export function requireStripe(): Stripe {
  const stripe = getStripe();
  if (!stripe) {
    throw new Error("Stripe ist nicht konfiguriert (STRIPE_SECRET_KEY fehlt).");
  }
  return stripe;
}

/**
 * Returns the Stripe customer for this user, creating one on first use.
 * The id is cached on the users row so we never create duplicates.
 */
export async function ensureCustomer(input: {
  userId: string;
  email: string;
  name?: string | null;
}): Promise<string> {
  if (!hasDatabase()) throw new Error("Database not configured");
  const stripe = requireStripe();
  const db = getDb();

  const user = await db.query.users.findFirst({
    where: eq(users.id, input.userId),
    columns: { stripeCustomerId: true },
  });

  if (user?.stripeCustomerId) {
    return user.stripeCustomerId;
  }

  const customer = await stripe.customers.create({
    email: input.email,
    name: input.name ?? undefined,
    metadata: { userId: input.userId },
  });

  await db
    .update(users)
    .set({ stripeCustomerId: customer.id, updatedAt: new Date() })
    .where(eq(users.id, input.userId));

  return customer.id;
}

export async function createCheckoutSession(input: {
  userId: string;
  email: string;
  name?: string | null;
  planId: PlanId;
  interval: BillingInterval;
  baseUrl: string;
}): Promise<string> {
  const stripe = requireStripe();
  const priceId = getStripePriceId(input.planId, input.interval);

  if (!priceId) {
    throw new Error(
      `Für den Tarif ${input.planId} (${input.interval}) ist keine Stripe-Preis-ID hinterlegt.`,
    );
  }

  const customerId = await ensureCustomer(input);

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    locale: "de",
    // Stripe Tax computes the German 19% VAT out of the gross price and
    // applies reverse charge for EU businesses that supply a VAT ID.
    automatic_tax: { enabled: true },
    tax_id_collection: { enabled: true },
    billing_address_collection: "required",
    customer_update: { address: "auto", name: "auto" },
    allow_promotion_codes: true,
    // Required so the service may start before the 14-day withdrawal period
    // ends (§ 356 Abs. 5 BGB). The ToS link itself is configured in the
    // Stripe dashboard under "Public business information".
    consent_collection: { terms_of_service: "required" },
    custom_text: {
      terms_of_service_acceptance: {
        message:
          "Ich stimme den AGB zu und verlange ausdrücklich, dass der Dienst sofort startet. Mir ist bekannt, dass mein Widerrufsrecht mit vollständiger Vertragserfüllung erlischt.",
      },
      submit: {
        message:
          "Die Abrechnung erfolgt im Voraus. Kündigen kannst du jederzeit zum Ende der Laufzeit.",
      },
    },
    subscription_data: {
      metadata: { userId: input.userId, planId: input.planId },
    },
    metadata: {
      userId: input.userId,
      planId: input.planId,
      interval: input.interval,
    },
    success_url: `${input.baseUrl}/dashboard/billing?checkout=success`,
    cancel_url: `${input.baseUrl}/dashboard/billing?checkout=cancelled`,
  });

  if (!session.url) {
    throw new Error("Stripe hat keine Checkout-URL zurückgegeben.");
  }

  return session.url;
}

/** Self-service portal for invoices, payment method and cancellation. */
export async function createPortalSession(input: {
  userId: string;
  email: string;
  name?: string | null;
  baseUrl: string;
}): Promise<string> {
  const stripe = requireStripe();
  const customerId = await ensureCustomer(input);

  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    locale: "de",
    return_url: `${input.baseUrl}/dashboard/billing`,
  });

  return session.url;
}
