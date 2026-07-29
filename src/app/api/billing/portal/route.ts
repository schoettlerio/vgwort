import { eq } from "drizzle-orm";

import { handleApiError, jsonError, jsonOk } from "@/lib/api/response";
import { requireUser } from "@/lib/auth/guards";
import { createPortalSession } from "@/lib/billing/stripe";
import { getDb, hasDatabase, users } from "@/lib/db";
import { getBaseUrl } from "@/lib/email";

export async function POST() {
  try {
    const { userId, email } = await requireUser();
    if (!hasDatabase()) return jsonError("Database not configured", 503);

    const db = getDb();
    const user = await db.query.users.findFirst({
      where: eq(users.id, userId),
      columns: { name: true, stripeCustomerId: true },
    });

    if (!user?.stripeCustomerId) {
      return jsonError("Für dieses Konto gibt es noch keine Zahlungsdaten.", 404);
    }

    const url = await createPortalSession({
      userId,
      email,
      name: user.name,
      baseUrl: getBaseUrl(),
    });

    return jsonOk({ url });
  } catch (error) {
    return handleApiError(error);
  }
}
