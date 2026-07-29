import { and, eq } from "drizzle-orm";

import { handleApiError, jsonError, jsonOk } from "@/lib/api/response";
import { recordAudit } from "@/lib/audit";
import { requireSiteAccess } from "@/lib/auth/guards";
import { getDb, hasDatabase, webhookEndpoints } from "@/lib/db";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; hookId: string }> },
) {
  try {
    const { id, hookId } = await context.params;
    await requireSiteAccess(id);
    if (!hasDatabase()) return jsonError("Database not configured", 503);

    const db = getDb();
    const deleted = await db
      .delete(webhookEndpoints)
      .where(
        and(
          eq(webhookEndpoints.id, hookId),
          eq(webhookEndpoints.siteId, id),
        ),
      )
      .returning({ id: webhookEndpoints.id });

    if (deleted.length === 0) {
      return jsonError("Webhook nicht gefunden.", 404);
    }

    await recordAudit(id, "webhook.deleted", { webhookId: hookId });
    return jsonOk({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
