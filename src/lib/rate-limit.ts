import { sql } from "drizzle-orm";

import { getDb, hasDatabase } from "@/lib/db";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface RateLimitOptions {
  /** Maximum attempts inside the window. */
  limit: number;
  /** Window length in seconds. */
  windowSeconds: number;
}

/** Sensible defaults for the endpoints an attacker would target. */
export const RATE_LIMITS = {
  login: { limit: 10, windowSeconds: 300 },
  register: { limit: 5, windowSeconds: 3600 },
  passwordReset: { limit: 5, windowSeconds: 3600 },
  publicApi: { limit: 120, windowSeconds: 60 },
} as const satisfies Record<string, RateLimitOptions>;

/**
 * Increments a counter and reports whether the caller is over the limit.
 *
 * The whole check is a single upsert so concurrent requests cannot race past
 * the limit: the CASE resets the bucket when the previous window has expired.
 */
export async function checkRateLimit(
  key: string,
  options: RateLimitOptions,
): Promise<RateLimitResult> {
  // Without a database we cannot count reliably; allow rather than lock users out.
  if (!hasDatabase()) {
    return { allowed: true, remaining: options.limit, retryAfterSeconds: 0 };
  }

  const db = getDb();

  try {
    const rows = await db.execute<{ count: number; expires_at: string }>(sql`
      INSERT INTO rate_limits (key, count, expires_at)
      VALUES (
        ${key},
        1,
        now() + (${options.windowSeconds} || ' seconds')::interval
      )
      ON CONFLICT (key) DO UPDATE SET
        count = CASE
          WHEN rate_limits.expires_at < now() THEN 1
          ELSE rate_limits.count + 1
        END,
        expires_at = CASE
          WHEN rate_limits.expires_at < now()
          THEN now() + (${options.windowSeconds} || ' seconds')::interval
          ELSE rate_limits.expires_at
        END
      RETURNING count, expires_at
    `);

    const row = Array.isArray(rows) ? rows[0] : rows.rows?.[0];
    if (!row) {
      return { allowed: true, remaining: options.limit, retryAfterSeconds: 0 };
    }

    const current = Number(row.count);
    const expiresAt = new Date(row.expires_at);
    const retryAfterSeconds = Math.max(
      0,
      Math.ceil((expiresAt.getTime() - Date.now()) / 1000),
    );

    return {
      allowed: current <= options.limit,
      remaining: Math.max(0, options.limit - current),
      retryAfterSeconds,
    };
  } catch (error) {
    // A broken limiter must not take down login.
    console.error("[rate-limit] check failed", error);
    return { allowed: true, remaining: options.limit, retryAfterSeconds: 0 };
  }
}

/**
 * Best-effort client address. Vercel sets x-forwarded-for; the first entry is
 * the original client. Falls back to a constant so the limit still applies
 * globally rather than not at all.
 */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

/** Removes expired buckets. Called from the daily cron. */
export async function pruneRateLimits(): Promise<void> {
  if (!hasDatabase()) return;
  const db = getDb();
  try {
    await db.execute(sql`DELETE FROM rate_limits WHERE expires_at < now()`);
  } catch (error) {
    console.error("[rate-limit] prune failed", error);
  }
}
