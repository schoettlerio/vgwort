import { handleApiError, jsonOk } from "@/lib/api/response";
import { recordAudit } from "@/lib/audit";
import { requireSiteAccess } from "@/lib/auth/guards";
import { decrypt } from "@/lib/crypto/encryption";
import { healthCheck } from "@/lib/vgwort/client";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const { site } = await requireSiteAccess(id);

    const apiKey = decrypt(site.vgwortApiKeyEncrypted);
    const ok = await healthCheck(apiKey);

    await recordAudit(site.id, "site.connection_tested", { ok });

    return jsonOk({
      ok,
      message: ok
        ? "Verbindung zu T.O.M. erfolgreich."
        : "Verbindung fehlgeschlagen. API-Key oder Zähldomain prüfen.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
