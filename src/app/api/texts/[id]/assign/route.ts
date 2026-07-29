import { handleApiError, jsonError, jsonOk } from "@/lib/api/response";
import { getDb, texts } from "@/lib/db";
import { assignPixelIfNeeded } from "@/lib/vgwort/assign";
import { eq } from "drizzle-orm";

import { getTextForUser, serializeText } from "../helpers";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    await getTextForUser(id);
    const assign = await assignPixelIfNeeded(id);

    if (!assign.assigned) {
      return jsonError(`Assignment failed: ${assign.reason}`);
    }

    const db = getDb();
    const updated = await db.query.texts.findFirst({
      where: eq(texts.id, id),
      with: { site: true },
    });

    return jsonOk({ text: updated ? serializeText(updated) : null, assign });
  } catch (error) {
    return handleApiError(error);
  }
}
