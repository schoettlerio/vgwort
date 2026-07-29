import { createApiKey, listApiKeys } from "@/lib/api-keys";
import { handleApiError, jsonError, jsonOk } from "@/lib/api/response";
import { recordAudit } from "@/lib/audit";
import { requireSiteAccess } from "@/lib/auth/guards";
import { assertFeature } from "@/lib/billing/subscription";
import { createApiKeySchema } from "@/lib/validation/schemas";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const { userId } = await requireSiteAccess(id);
    await assertFeature(userId, "publicApi", "Der API-Zugang");

    return jsonOk({ keys: await listApiKeys(id) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const { userId } = await requireSiteAccess(id);
    await assertFeature(userId, "publicApi", "Der API-Zugang");

    const body = await request.json().catch(() => null);
    const parsed = createApiKeySchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Ungültige Eingabe.");
    }

    const created = await createApiKey(id, parsed.data.name);
    await recordAudit(id, "apikey.created", {
      keyId: created.id,
      name: parsed.data.name,
    });

    // `key` is returned exactly once — we only store its hash.
    return jsonOk({
      key: created.key,
      id: created.id,
      prefix: created.prefix,
      notice:
        "Kopiere den Schlüssel jetzt. Er lässt sich später nicht mehr anzeigen.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
