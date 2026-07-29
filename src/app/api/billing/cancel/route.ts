import { eq } from "drizzle-orm";

import { handleApiError, jsonError, jsonOk } from "@/lib/api/response";
import { requireUser } from "@/lib/auth/guards";
import { getStripe } from "@/lib/billing/stripe";
import { getDb, hasDatabase, subscriptions } from "@/lib/db";

/**
 * Cancellation endpoint behind the § 312k BGB button. Cancels at period end so
 * the customer keeps what they paid for, and reports back the exact date.
 */
export async function POST() {
  try {
    const { userId } = await requireUser();
    if (!hasDatabase()) return jsonError("Database not configured", 503);

    const db = getDb();
    const subscription = await db.query.subscriptions.findFirst({
      where: eq(subscriptions.userId, userId),
    });

    if (!subscription?.stripeSubscriptionId) {
      return jsonError("Für dieses Konto läuft kein kostenpflichtiges Abo.", 404);
    }

    if (subscription.cancelAtPeriodEnd) {
      return jsonOk({
        alreadyCancelled: true,
        endsAt: subscription.currentPeriodEnd,
      });
    }

    const stripe = getStripe();
    if (!stripe) return jsonError("Stripe ist nicht konfiguriert.", 503);

    const updated = await stripe.subscriptions.update(
      subscription.stripeSubscriptionId,
      { cancel_at_period_end: true },
    );

    const endsAt = updated.items?.data?.[0]?.current_period_end
      ? new Date(updated.items.data[0].current_period_end * 1000)
      : subscription.currentPeriodEnd;

    // Update locally too; the webhook will confirm the same state shortly.
    await db
      .update(subscriptions)
      .set({ cancelAtPeriodEnd: true, updatedAt: new Date() })
      .where(eq(subscriptions.id, subscription.id));

    return jsonOk({ cancelled: true, endsAt });
  } catch (error) {
    return handleApiError(error);
  }
}
