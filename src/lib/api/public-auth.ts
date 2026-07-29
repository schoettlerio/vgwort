import { readBearerToken, resolveApiKey } from "@/lib/api-keys";
import { assertFeature } from "@/lib/billing/subscription";
import type { Site } from "@/lib/db";
import { checkRateLimit, RATE_LIMITS } from "@/lib/rate-limit";

export class PublicApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "PublicApiError";
  }
}

/**
 * Authenticates a public API request and confirms the owning account still has
 * API access. Downgrading a plan therefore disables the API without any extra
 * bookkeeping.
 */
export async function requireApiSite(request: Request): Promise<Site> {
  const token = readBearerToken(request);
  if (!token) {
    throw new PublicApiError(
      "Missing bearer token. Send: Authorization: Bearer <api-key>",
      401,
    );
  }

  const limited = await checkRateLimit(
    `publicapi:${token.slice(0, 16)}`,
    RATE_LIMITS.publicApi,
  );
  if (!limited.allowed) {
    throw new PublicApiError(
      `Rate limit exceeded. Retry in ${limited.retryAfterSeconds}s.`,
      429,
    );
  }

  const site = await resolveApiKey(token);
  if (!site) {
    throw new PublicApiError("Invalid or revoked API key.", 401);
  }

  await assertFeature(site.userId, "publicApi", "Der API-Zugang");

  return site;
}
