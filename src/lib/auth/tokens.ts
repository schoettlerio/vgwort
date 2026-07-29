import { createHash, randomBytes, timingSafeEqual } from "crypto";
import { and, eq, gt, isNull, lt, or } from "drizzle-orm";

import { getDb, hasDatabase, passwordResetTokens } from "@/lib/db";

const TOKEN_TTL_MINUTES = 60;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Issues a single-use reset token. Only the hash is stored, so a database leak
 * does not hand out working reset links.
 */
export async function createPasswordResetToken(
  userId: string,
): Promise<string> {
  if (!hasDatabase()) throw new Error("Database not configured");
  const db = getDb();

  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + TOKEN_TTL_MINUTES * 60 * 1000);

  // Invalidate outstanding tokens so only the newest link works.
  await db
    .update(passwordResetTokens)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(passwordResetTokens.userId, userId),
        isNull(passwordResetTokens.usedAt),
      ),
    );

  await db.insert(passwordResetTokens).values({
    userId,
    tokenHash: hashToken(token),
    expiresAt,
  });

  return token;
}

/**
 * Validates and burns a token in one step. Returns the user id, or null when
 * the token is unknown, expired or already used.
 */
export async function consumePasswordResetToken(
  token: string,
): Promise<string | null> {
  if (!hasDatabase()) return null;
  const db = getDb();

  const tokenHash = hashToken(token);

  const row = await db.query.passwordResetTokens.findFirst({
    where: eq(passwordResetTokens.tokenHash, tokenHash),
  });

  if (!row) return null;
  if (row.usedAt) return null;
  if (row.expiresAt.getTime() < Date.now()) return null;

  // Constant-time comparison guards against timing analysis of the hash lookup.
  const a = Buffer.from(row.tokenHash);
  const b = Buffer.from(tokenHash);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  const burned = await db
    .update(passwordResetTokens)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(passwordResetTokens.id, row.id),
        isNull(passwordResetTokens.usedAt),
      ),
    )
    .returning({ id: passwordResetTokens.id });

  // Empty result means a concurrent request already used this token.
  return burned.length > 0 ? row.userId : null;
}

/** Housekeeping for the daily cron. */
export async function pruneResetTokens(): Promise<void> {
  if (!hasDatabase()) return;
  const db = getDb();
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  await db
    .delete(passwordResetTokens)
    .where(
      or(
        lt(passwordResetTokens.expiresAt, cutoff),
        and(
          gt(passwordResetTokens.expiresAt, new Date(0)),
          lt(passwordResetTokens.createdAt, cutoff),
        ),
      ),
    );
}
