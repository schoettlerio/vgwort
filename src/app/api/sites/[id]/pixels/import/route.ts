import { handleApiError, jsonError, jsonOk } from "@/lib/api/response";
import { recordAudit } from "@/lib/audit";
import { requireSiteAccess } from "@/lib/auth/guards";
import { assertFeature } from "@/lib/billing/subscription";
import { importPixelsFromCsv } from "@/lib/vgwort/assign";

function parseCsv(content: string) {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const rows: Array<{ publicCode: string; privateCode: string; domain: string }> =
    [];

  for (const line of lines) {
    if (line.toLowerCase().startsWith("public")) continue;
    const parts = line.split(/[,;\t]/).map((p) => p.trim());
    if (parts.length < 3) continue;
    rows.push({
      publicCode: parts[0],
      privateCode: parts[1],
      domain: parts[2],
    });
  }

  return rows;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const { site, userId } = await requireSiteAccess(id);

    await assertFeature(userId, "csvImport", "Der CSV-Import");

    const contentType = request.headers.get("content-type") ?? "";
    let csv = "";

    if (contentType.includes("application/json")) {
      const body = await request.json();
      csv = typeof body.csv === "string" ? body.csv : "";
    } else {
      csv = await request.text();
    }

    if (!csv.trim()) {
      return jsonError("CSV content required");
    }

    const rows = parseCsv(csv);
    if (rows.length === 0) {
      return jsonError("No valid rows found in CSV");
    }

    const imported = await importPixelsFromCsv(site.id, rows);
    await recordAudit(site.id, "pixels.imported", { imported });
    return jsonOk({ imported });
  } catch (error) {
    return handleApiError(error);
  }
}
