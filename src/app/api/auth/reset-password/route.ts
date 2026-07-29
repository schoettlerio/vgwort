import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";

import { jsonError, jsonOk } from "@/lib/api/response";
import { consumePasswordResetToken } from "@/lib/auth/tokens";
import { getDb, hasDatabase, users } from "@/lib/db";
import { checkRateLimit, clientIp, RATE_LIMITS } from "@/lib/rate-limit";
import { resetPasswordSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  try {
    if (!hasDatabase()) return jsonError("Database not configured", 503);

    const limited = await checkRateLimit(
      `pwreset-confirm:${clientIp(request)}`,
      RATE_LIMITS.passwordReset,
    );
    if (!limited.allowed) {
      return jsonError("Zu viele Versuche. Bitte warte einen Moment.", 429);
    }

    const body = await request.json().catch(() => null);
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(
        parsed.error.issues[0]?.message ?? "Ungültige Eingabe.",
      );
    }

    const userId = await consumePasswordResetToken(parsed.data.token);
    if (!userId) {
      return jsonError(
        "Der Link ist ungültig oder abgelaufen. Fordere einen neuen an.",
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const db = getDb();

    await db
      .update(users)
      .set({
        passwordHash,
        // A successful reset proves control of the mailbox, so the address
        // counts as verified from here on.
        emailVerified: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));

    return jsonOk({ ok: true });
  } catch (error) {
    return jsonError((error as Error).message, 500);
  }
}
