import { eq } from "drizzle-orm";

import { auth } from "@/lib/auth";
import { getDb, hasDatabase, sites } from "@/lib/db";

export async function requireUser(): Promise<{ userId: string; email: string }> {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) {
    throw new Error("Unauthorized");
  }
  return { userId: session.user.id, email: session.user.email };
}

export async function requireSiteAccess(siteId: string) {
  const { userId } = await requireUser();
  if (!hasDatabase()) throw new Error("No database");

  const db = getDb();
  const site = await db.query.sites.findFirst({
    where: eq(sites.id, siteId),
  });

  if (!site || site.userId !== userId) {
    throw new Error("Site not found");
  }

  return { site, userId };
}
