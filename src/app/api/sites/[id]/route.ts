import { eq } from "drizzle-orm";

import { handleApiError, jsonError, jsonOk } from "@/lib/api/response";
import { recordAudit } from "@/lib/audit";
import { requireSiteAccess } from "@/lib/auth/guards";
import { encrypt } from "@/lib/crypto/encryption";
import { getDb, hasDatabase, sites } from "@/lib/db";
import { updateSiteSchema } from "@/lib/validation/schemas";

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
    createdAt: site.createdAt,
    updatedAt: site.updatedAt,
  };
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const { site } = await requireSiteAccess(id);
    return jsonOk({ site: sanitizeSite(site) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    await requireSiteAccess(id);
    if (!hasDatabase()) return jsonError("Database not configured", 503);

    const body = await request.json();
    const parsed = updateSiteSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid input");
    }

    const data = parsed.data;
    const db = getDb();

    const update: Partial<typeof sites.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (data.name) update.name = data.name;
    if (data.websiteUrl) update.websiteUrl = data.websiteUrl;
    if (data.vgwortDomain) update.vgwortDomain = data.vgwortDomain.toLowerCase();
    if (data.vgwortApiKey) {
      update.vgwortApiKeyEncrypted = encrypt(data.vgwortApiKey);
    }
    if (data.vgwortCardNumber !== undefined) {
      update.vgwortCardNumber = data.vgwortCardNumber ?? null;
    }
    if (data.ownInvolvement) update.ownInvolvement = data.ownInvolvement;
    if (data.aiDisclaimerAnswer !== undefined) {
      update.aiDisclaimerAnswer = data.aiDisclaimerAnswer;
    }
    if (data.dryRun !== undefined) update.dryRun = data.dryRun;

    const [site] = await db
      .update(sites)
      .set(update)
      .where(eq(sites.id, id))
      .returning();

    // Rotating the VG-WORT key is security-relevant, so it gets its own entry.
    if (data.vgwortApiKey) {
      await recordAudit(id, "site.api_key_rotated");
    }
    await recordAudit(id, "site.updated", {
      fields: Object.keys(update).filter((k) => k !== "updatedAt"),
    });

    return jsonOk({ site: sanitizeSite(site) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    await requireSiteAccess(id);
    if (!hasDatabase()) return jsonError("Database not configured", 503);

    // Texts, pixels, keys and webhooks cascade via foreign keys. Texts already
    // reported stay reported at the VG WORT; deleting here only drops our copy.
    const db = getDb();
    await db.delete(sites).where(eq(sites.id, id));

    return jsonOk({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
