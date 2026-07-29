import { eq } from "drizzle-orm";

import { handleApiError, jsonOk } from "@/lib/api/response";
import { decrypt } from "@/lib/crypto/encryption";
import { getDb, texts } from "@/lib/db";
import { reportText } from "@/lib/vgwort/report";

import { getTextForUser, serializeText } from "../helpers";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const text = await getTextForUser(id);

    const apiKey = decrypt(text.site.vgwortApiKeyEncrypted);
    const result = await reportText(
      id,
      {
        apiKey,
        domain: text.site.vgwortDomain,
        ownInvolvement: text.site.ownInvolvement,
        aiDisclaimerAnswer: text.site.aiDisclaimerAnswer,
        cardNumber: text.site.vgwortCardNumber,
      },
      { dryRun: text.site.dryRun },
    );

    const db = getDb();
    const updated = await db.query.texts.findFirst({
      where: eq(texts.id, id),
      with: { site: true },
    });

    return jsonOk({ result, text: serializeText(updated ?? text) });
  } catch (error) {
    return handleApiError(error);
  }
}
