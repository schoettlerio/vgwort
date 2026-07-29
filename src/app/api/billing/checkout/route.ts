import { handleApiError, jsonError, jsonOk } from "@/lib/api/response";
import { requireUser } from "@/lib/auth/guards";
import { isBillingInterval, isPlanId } from "@/lib/billing/plans";
import { createCheckoutSession } from "@/lib/billing/stripe";
import { getDb, hasDatabase, users } from "@/lib/db";
import { getBaseUrl } from "@/lib/email";
import { eq } from "drizzle-orm";

export async function POST(request: Request) {
  try {
    const { userId, email } = await requireUser();
    if (!hasDatabase()) return jsonError("Database not configured", 503);

    const body = await request.json().catch(() => null);
    const planId = typeof body?.plan === "string" ? body.plan : "";
    const interval = typeof body?.interval === "string" ? body.interval : "";

    if (!isPlanId(planId) || planId === "free") {
      return jsonError("Unbekannter Tarif.");
    }
    if (!isBillingInterval(interval)) {
      return jsonError("Abrechnungszeitraum muss month oder year sein.");
    }

    const db = getDb();
    const user = await db.query.users.findFirst({
      where: eq(users.id, userId),
      columns: { name: true },
    });

    const url = await createCheckoutSession({
      userId,
      email,
      name: user?.name ?? null,
      planId,
      interval,
      baseUrl: getBaseUrl(),
    });

    return jsonOk({ url });
  } catch (error) {
    return handleApiError(error);
  }
}
