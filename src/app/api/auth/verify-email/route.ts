import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";

import { getDb, hasDatabase, users, verificationTokens } from "@/lib/db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");
  const email = searchParams.get("email")?.trim().toLowerCase();

  if (!token || !email || !hasDatabase()) {
    redirect("/login?error=invalid_token");
  }

  const db = getDb();
  const record = await db.query.verificationTokens.findFirst({
    where: eq(verificationTokens.identifier, email),
  });

  if (!record || record.token !== token || record.expires < new Date()) {
    redirect("/login?error=invalid_token");
  }

  await db
    .update(users)
    .set({ emailVerified: new Date(), updatedAt: new Date() })
    .where(eq(users.email, email));

  await db
    .delete(verificationTokens)
    .where(eq(verificationTokens.identifier, email));

  redirect("/login?verified=1");
}
