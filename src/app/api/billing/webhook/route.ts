import type Stripe from "stripe";
import { NextResponse } from "next/server";

import {
  applySubscription,
  cancelSubscription,
  claimEvent,
  releaseEvent,
} from "@/lib/billing/sync";
import { getStripe } from "@/lib/billing/stripe";

export const dynamic = "force-dynamic";

/**
 * Stripe webhook. Signature verification uses the raw body, so this route must
 * never parse JSON before verifying.
 */
export async function POST(request: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripe || !secret) {
    return NextResponse.json(
      { error: "Stripe webhook is not configured" },
      { status: 503 },
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      rawBody,
      signature,
      secret,
    );
  } catch (error) {
    return NextResponse.json(
      { error: `Signature verification failed: ${(error as Error).message}` },
      { status: 400 },
    );
  }

  // Stripe retries on any non-2xx, so every handler must be idempotent.
  const isNew = await claimEvent(event.id, event.type);
  if (!isNew) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        if (session.mode === "subscription" && session.subscription) {
          const subscriptionId =
            typeof session.subscription === "string"
              ? session.subscription
              : session.subscription.id;
          const subscription =
            await stripe.subscriptions.retrieve(subscriptionId);
          await applySubscription(subscription);
        }
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.paused":
      case "customer.subscription.resumed": {
        await applySubscription(event.data.object);
        break;
      }

      case "customer.subscription.deleted": {
        await cancelSubscription(event.data.object);
        break;
      }

      case "invoice.payment_failed":
      case "invoice.paid": {
        // The subscription object carries the authoritative status; refetch it.
        const invoice = event.data.object as Stripe.Invoice & {
          subscription?: string | Stripe.Subscription | null;
        };
        const ref = invoice.subscription;
        if (ref) {
          const subscriptionId = typeof ref === "string" ? ref : ref.id;
          const subscription =
            await stripe.subscriptions.retrieve(subscriptionId);
          await applySubscription(subscription);
        }
        break;
      }

      default:
        break;
    }
  } catch (error) {
    // Returning 500 makes Stripe retry, which is what we want for transient
    // database failures. Release the claim first, otherwise the retry would be
    // dismissed as a duplicate and the event lost.
    await releaseEvent(event.id).catch(() => {});
    console.error("[stripe-webhook]", event.type, error);
    return NextResponse.json(
      { error: "Handler failed" },
      { status: 500 },
    );
  }

  return NextResponse.json({ received: true });
}
