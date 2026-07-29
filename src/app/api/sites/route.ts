import { desc, eq } from "drizzle-orm";

import { handleApiError, jsonError, jsonOk } from "@/lib/api/response";
import { recordAudit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/guards";
import { assertCanCreateSite } from "@/lib/billing/subscription";
import { encrypt, maskApiKey } from "@/lib/crypto/encryption";
import { getDb, hasDatabase, sites } from "@/lib/db";
import { isDefaultDryRun } from "@/lib/vgwort/config";
import { createSiteSchema } from "@/lib/validation/schemas";

function sanitizeSite(site: typeof sites.$inferSelect) {
  return {
    id: site.id,
    name: site.name,
    websiteUrl: site.websiteUrl,
    vgwortDomain: site.vgwortDomain,
    vgwortCardNumber: site.vgwortCardNumber,
    ownInvolvement: site.ownInvolvement,
    aiDisclaimerAnswer: site.aiDisclaimerAnswer,
    dryRun: site.dryRun,
    apiKeyMasked: "••••",
    createdAt: site.createdAt,
    updatedAt: site.updatedAt,
  };
}

export async function GET() {
  try {
    const { userId } = await requireUser();
    if (!hasDatabase()) return jsonError("Database not configured", 503);

    const db = getDb();
    const rows = await db.query.sites.findMany({
      where: eq(sites.userId, userId),
      orderBy: [desc(sites.createdAt)],
    });

    return jsonOk({ sites: rows.map(sanitizeSite) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { userId } = await requireUser();
    if (!hasDatabase()) return jsonError("Database not configured", 503);

    await assertCanCreateSite(userId);

    const body = await request.json();
    const parsed = createSiteSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid input");
    }

    const data = parsed.data;
    const db = getDb();

    const [site] = await db
      .insert(sites)
      .values({
        userId,
        name: data.name,
        websiteUrl: data.websiteUrl,
        vgwortDomain: data.vgwortDomain.toLowerCase(),
        vgwortApiKeyEncrypted: encrypt(data.vgwortApiKey),
        vgwortCardNumber: data.vgwortCardNumber ?? null,
        ownInvolvement: data.ownInvolvement,
        aiDisclaimerAnswer: data.aiDisclaimerAnswer,
        dryRun: isDefaultDryRun(),
      })
      .returning();

    await recordAudit(site.id, "site.created", {
      name: site.name,
      vgwortDomain: site.vgwortDomain,
    });

    return jsonOk({
      site: {
        ...sanitizeSite(site),
        apiKeyMasked: maskApiKey(data.vgwortApiKey),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
