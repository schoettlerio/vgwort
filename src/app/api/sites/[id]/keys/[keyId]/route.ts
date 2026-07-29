import { revokeApiKey } from "@/lib/api-keys";
import { handleApiError, jsonError, jsonOk } from "@/lib/api/response";
import { recordAudit } from "@/lib/audit";
import { requireSiteAccess } from "@/lib/auth/guards";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; keyId: string }> },
) {
  try {
    const { id, keyId } = await context.params;
    await requireSiteAccess(id);

    const revoked = await revokeApiKey(id, keyId);
    if (!revoked) return jsonError("Schlüssel nicht gefunden.", 404);

    await recordAudit(id, "apikey.revoked", { keyId });
    return jsonOk({ revoked: true });
  } catch (error) {
    return handleApiError(error);
  }
}
