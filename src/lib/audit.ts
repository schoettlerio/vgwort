import { desc, eq } from "drizzle-orm";

import { auditLog, getDb, hasDatabase } from "@/lib/db";

/**
 * Append-only trail for support and DSGVO accountability.
 *
 * Never pass secrets in `metadata` — rows are readable by anyone with database
 * access and are exposed to the site owner in the UI.
 */
export type AuditAction =
  | "site.created"
  | "site.updated"
  | "site.api_key_rotated"
  | "site.deleted"
  | "site.connection_tested"
  | "text.created"
  | "text.updated"
  | "text.deleted"
  | "text.reported"
  | "text.report_failed"
  | "pixels.ordered"
  | "pixels.imported"
  | "apikey.created"
  | "apikey.revoked"
  | "webhook.created"
  | "webhook.deleted";

export async function recordAudit(
  siteId: string,
  action: AuditAction,
  metadata?: Record<string, unknown>,
): Promise<void> {
  if (!hasDatabase()) return;

  try {
    const db = getDb();
    await db.insert(auditLog).values({
      siteId,
      action,
      metadata: metadata ?? null,
    });
  } catch (error) {
    // Auditing must never break the operation it is recording.
    console.error("[audit] failed to record", action, error);
  }
}

export async function listAudit(siteId: string, limit = 50) {
  if (!hasDatabase()) return [];
  const db = getDb();
  return db.query.auditLog.findMany({
    where: eq(auditLog.siteId, siteId),
    orderBy: [desc(auditLog.createdAt)],
    limit,
  });
}
