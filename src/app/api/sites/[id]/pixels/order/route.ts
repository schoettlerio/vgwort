import { handleApiError, jsonError, jsonOk } from "@/lib/api/response";
import { recordAudit } from "@/lib/audit";
import { requireSiteAccess } from "@/lib/auth/guards";
import { decrypt } from "@/lib/crypto/encryption";
import {
  orderAndStorePixels,
} from "@/lib/vgwort/assign";
import { orderPixelsSchema } from "@/lib/validation/schemas";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const { site } = await requireSiteAccess(id);

    const body = await request.json();
    const parsed = orderPixelsSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid input");
    }

    const apiKey = decrypt(site.vgwortApiKeyEncrypted);
    const stored = await orderAndStorePixels(
      site.id,
      apiKey,
      parsed.data.count,
      site.vgwortDomain,
    );

    await recordAudit(site.id, "pixels.ordered", {
      requested: parsed.data.count,
      stored,
    });

    return jsonOk({ stored });
  } catch (error) {
    return handleApiError(error);
  }
}
