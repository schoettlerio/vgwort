import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";

import { handleApiError, jsonError, jsonOk } from "@/lib/api/response";
import { requireUser } from "@/lib/auth/guards";
import { getStripe } from "@/lib/billing/stripe";
import { getDb, hasDatabase, subscriptions, users } from "@/lib/db";
import {
  changePasswordSchema,
  deleteAccountSchema,
  updateProfileSchema,
} from "@/lib/validation/schemas";

export async function PATCH(request: Request) {
  try {
    const { userId } = await requireUser();
    if (!hasDatabase()) return jsonError("Database not configured", 503);

    const body = await request.json().catch(() => null);
    const db = getDb();

    // Two shapes share this endpoint: profile edit and password change.
    if (body && typeof body.currentPassword === "string") {
      const parsed = changePasswordSchema.safeParse(body);
      if (!parsed.success) {
        return jsonError(parsed.error.issues[0]?.message ?? "Ungültige Eingabe.");
      }

      const user = await db.query.users.findFirst({
        where: eq(users.id, userId),
        columns: { passwordHash: true },
      });

      if (!user?.passwordHash) {
        return jsonError(
          "Für dieses Konto ist kein Passwort gesetzt. Melde dich per Magic Link an.",
        );
      }

      const valid = await bcrypt.compare(
        parsed.data.currentPassword,
        user.passwordHash,
      );
      if (!valid) {
        return jsonError("Das aktuelle Passwort stimmt nicht.");
      }

      await db
        .update(users)
        .set({
          passwordHash: await bcrypt.hash(parsed.data.newPassword, 12),
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId));

      return jsonOk({ ok: true, changed: "password" });
    }

    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Ungültige Eingabe.");
    }

    await db
      .update(users)
      .set({ name: parsed.data.name, updatedAt: new Date() })
      .where(eq(users.id, userId));

    return jsonOk({ ok: true, changed: "profile" });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * DSGVO Art. 17 erasure. Sites, texts, pixels, keys and webhooks cascade from
 * the users row. Any Stripe subscription is cancelled first so no further
 * charge can happen after the account is gone.
 */
export async function DELETE(request: Request) {
  try {
    const { userId } = await requireUser();
    if (!hasDatabase()) return jsonError("Database not configured", 503);

    const body = await request.json().catch(() => null);
    const parsed = deleteAccountSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('Bitte tippe "LÖSCHEN", um die Löschung zu bestätigen.');
    }

    const db = getDb();
    const stripe = getStripe();

    if (stripe) {
      const subscription = await db.query.subscriptions.findFirst({
        where: eq(subscriptions.userId, userId),
      });

      if (subscription?.stripeSubscriptionId) {
        try {
          await stripe.subscriptions.cancel(subscription.stripeSubscriptionId);
        } catch (error) {
          // Already cancelled or unknown to Stripe — deletion still proceeds.
          console.error("[account-delete] cancel failed", error);
        }
      }
    }

    await db.delete(users).where(eq(users.id, userId));

    return jsonOk({ ok: true, deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
