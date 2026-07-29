import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";

import { jsonError, jsonOk } from "@/lib/api/response";
import { getDb, hasDatabase, users, verificationTokens } from "@/lib/db";
import { emailTemplates, getBaseUrl, sendEmail } from "@/lib/email";
import { checkRateLimit, clientIp, RATE_LIMITS } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validation/schemas";

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

async function issueVerificationMail(email: string): Promise<void> {
  const db = getDb();
  const token = nanoid(48);

  await db.insert(verificationTokens).values({
    identifier: email,
    token,
    expires: new Date(Date.now() + TOKEN_TTL_MS),
  });

  const verifyUrl = `${getBaseUrl()}/api/auth/verify-email?token=${token}&email=${encodeURIComponent(email)}`;
  await sendEmail({ to: email, ...emailTemplates.verifyAddress(verifyUrl) });
}

export async function POST(request: Request) {
  try {
    if (!hasDatabase()) {
      return jsonError("Database not configured", 503);
    }

    const limited = await checkRateLimit(
      `register:${clientIp(request)}`,
      RATE_LIMITS.register,
    );
    if (!limited.allowed) {
      return jsonError(
        "Zu viele Registrierungen von dieser Adresse. Bitte versuche es später erneut.",
        429,
      );
    }

    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid input");
    }

    const { email, password, name } = parsed.data;
    const normalizedEmail = email.trim().toLowerCase();
    const db = getDb();

    const existing = await db.query.users.findFirst({
      where: eq(users.email, normalizedEmail),
    });

    if (existing?.emailVerified) {
      return jsonError("Diese E-Mail-Adresse ist bereits registriert.");
    }

    // An unverified account means the previous attempt never completed, for
    // example because the mail could not be delivered. Send a fresh link
    // instead of locking the address out forever.
    if (existing) {
      await db
        .delete(verificationTokens)
        .where(eq(verificationTokens.identifier, normalizedEmail));

      await db
        .update(users)
        .set({
          passwordHash: await bcrypt.hash(password, 12),
          name: name ?? existing.name,
          updatedAt: new Date(),
        })
        .where(eq(users.id, existing.id));

      await issueVerificationMail(normalizedEmail);
      return jsonOk({ ok: true, userId: existing.id, resent: true });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const [user] = await db
      .insert(users)
      .values({ email: normalizedEmail, name: name ?? null, passwordHash })
      .returning();

    try {
      await issueVerificationMail(normalizedEmail);
    } catch (error) {
      // Roll back so the address stays free and the visitor can simply retry.
      await db
        .delete(verificationTokens)
        .where(eq(verificationTokens.identifier, normalizedEmail));
      await db.delete(users).where(eq(users.id, user.id));

      console.error("[register] verification mail failed", error);
      return jsonError(
        "Die Bestätigungsmail konnte nicht zugestellt werden. Bitte prüfe die Adresse und versuche es erneut.",
        502,
      );
    }

    return jsonOk({ ok: true, userId: user.id });
  } catch (error) {
    console.error("[register]", error);
    return jsonError("Registrierung fehlgeschlagen.", 500);
  }
}
