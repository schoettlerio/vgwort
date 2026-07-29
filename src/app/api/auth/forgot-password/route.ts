import { eq } from "drizzle-orm";

import { jsonError, jsonOk } from "@/lib/api/response";
import { createPasswordResetToken } from "@/lib/auth/tokens";
import { getDb, hasDatabase, users } from "@/lib/db";
import { emailTemplates, getBaseUrl, sendEmail } from "@/lib/email";
import { checkRateLimit, clientIp, RATE_LIMITS } from "@/lib/rate-limit";
import { requestPasswordResetSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  try {
    if (!hasDatabase()) return jsonError("Database not configured", 503);

    const body = await request.json().catch(() => null);
    const parsed = requestPasswordResetSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Bitte gib eine gültige E-Mail-Adresse an.");
    }

    const email = parsed.data.email.trim().toLowerCase();

    const limited = await checkRateLimit(
      `pwreset:${clientIp(request)}`,
      RATE_LIMITS.passwordReset,
    );
    if (!limited.allowed) {
      return jsonError(
        "Zu viele Anfragen. Bitte versuche es später erneut.",
        429,
      );
    }

    const db = getDb();
    const user = await db.query.users.findFirst({
      where: eq(users.email, email),
      columns: { id: true, passwordHash: true },
    });

    // Always answer the same way. Revealing which addresses exist would turn
    // this endpoint into an account enumeration oracle.
    if (user?.passwordHash) {
      const token = await createPasswordResetToken(user.id);
      const url = `${getBaseUrl()}/passwort-neu?token=${token}`;
      const mail = emailTemplates.passwordReset(url);
      await sendEmail({ to: email, ...mail });
    }

    return jsonOk({
      ok: true,
      message:
        "Falls ein Konto mit dieser Adresse existiert, ist eine E-Mail unterwegs.",
    });
  } catch (error) {
    console.error("[forgot-password]", error);
    // Do not leak internals; the generic answer keeps the oracle closed.
    return jsonOk({
      ok: true,
      message:
        "Falls ein Konto mit dieser Adresse existiert, ist eine E-Mail unterwegs.",
    });
  }
}
