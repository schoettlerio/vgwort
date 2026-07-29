import { desc, eq } from "drizzle-orm";

import { handleApiError, jsonError, jsonOk } from "@/lib/api/response";
import { recordAudit } from "@/lib/audit";
import { requireSiteAccess } from "@/lib/auth/guards";
import { assertFeature } from "@/lib/billing/subscription";
import { getDb, hasDatabase, webhookEndpoints } from "@/lib/db";
import { createWebhookSchema } from "@/lib/validation/schemas";
import { encryptWebhookSecret, generateWebhookSecret } from "@/lib/webhooks";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const { userId } = await requireSiteAccess(id);
    await assertFeature(userId, "webhooks", "Webhooks");
    if (!hasDatabase()) return jsonError("Database not configured", 503);

    const db = getDb();
    const rows = await db.query.webhookEndpoints.findMany({
      where: eq(webhookEndpoints.siteId, id),
      columns: {
        id: true,
        url: true,
        events: true,
        active: true,
        createdAt: true,
      },
      orderBy: [desc(webhookEndpoints.createdAt)],
    });

    return jsonOk({ webhooks: rows });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const { userId } = await requireSiteAccess(id);
    await assertFeature(userId, "webhooks", "Webhooks");
    if (!hasDatabase()) return jsonError("Database not configured", 503);

    const body = await request.json().catch(() => null);
    const parsed = createWebhookSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Ungültige Eingabe.");
    }

    const secret = generateWebhookSecret();
    const db = getDb();

    const [row] = await db
      .insert(webhookEndpoints)
      .values({
        siteId: id,
        url: parsed.data.url,
        secretEncrypted: encryptWebhookSecret(secret),
        events: parsed.data.events,
      })
      .returning({ id: webhookEndpoints.id });

    await recordAudit(id, "webhook.created", {
      webhookId: row.id,
      url: parsed.data.url,
      events: parsed.data.events,
    });

    // Like API keys, the secret is shown once and stored encrypted.
    return jsonOk({
      id: row.id,
      secret,
      notice:
        "Speichere das Secret jetzt. Damit prüfst du die Signatur im Header X-Zaehlmarke-Signature.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
