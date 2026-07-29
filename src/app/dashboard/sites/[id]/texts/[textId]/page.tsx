import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { DashboardHeader, Footer } from "@/components/layout/Header";
import { TextActions } from "@/components/text/TextActions";
import { Card, StatusBadge } from "@/components/ui";
import { CopyButton } from "@/components/ui/CopyButton";
import { auth } from "@/lib/auth";
import { getDb, hasDatabase, texts } from "@/lib/db";
import {
  VGWORT_LONG_TEXT_LENGTH,
  VGWORT_MIN_ACCESSES,
  VGWORT_MIN_ACCESSES_LONG_TEXT,
  VGWORT_MIN_TEXT_LENGTH,
} from "@/lib/vgwort/config";
import {
  buildPixelImgTag,
  buildSnippetTag,
  getAppBaseUrl,
} from "@/lib/vgwort/embed";

export const metadata = { title: "Text — Zaehlmarke.de" };

export default async function TextDetailPage({
  params,
}: {
  params: Promise<{ id: string; textId: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  if (!hasDatabase()) notFound();

  const { id: siteId, textId } = await params;
  const db = getDb();

  const text = await db.query.texts.findFirst({
    where: eq(texts.id, textId),
    with: { site: true },
  });

  if (!text || text.site.userId !== session.user.id) notFound();

  const embedCode =
    text.publicCode && text.pixelDomain
      ? buildPixelImgTag(text.publicCode, text.pixelDomain)
      : null;
  const snippetCode = buildSnippetTag(text.siteId, getAppBaseUrl());

  const isLongText = text.charCount >= VGWORT_LONG_TEXT_LENGTH;
  const requiredAccesses = isLongText
    ? VGWORT_MIN_ACCESSES_LONG_TEXT
    : VGWORT_MIN_ACCESSES;

  return (
    <div className="flex min-h-screen flex-col">
      <DashboardHeader email={session.user.email} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Link
          href={`/dashboard/sites/${siteId}/texts`}
          className="mb-4 inline-block text-sm text-teal-700 hover:underline"
        >
          ← Zurück zur Liste
        </Link>

        <div className="mb-6">
          <h1 className="text-2xl font-bold">{text.title}</h1>
          <p className="text-sm break-all text-slate-600">
            {text.canonicalUrl}
          </p>
          <div className="mt-2">
            <StatusBadge status={text.reportStatus} />
          </div>
        </div>

        {text.charCount < VGWORT_MIN_TEXT_LENGTH && (
          <p className="mb-6 rounded-lg bg-orange-50 px-4 py-3 text-sm text-orange-900">
            Der Text hat {text.charCount} Zeichen. Die VG WORT verlangt
            mindestens {VGWORT_MIN_TEXT_LENGTH}. So kann er nicht gemeldet
            werden.
          </p>
        )}

        {isLongText && !text.issn && (
          <p className="mb-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Texte ab {VGWORT_LONG_TEXT_LENGTH.toLocaleString("de-DE")} Zeichen
            brauchen nach der METIS-Reform eine ISSN. Trage sie nach, bevor du
            meldest.
          </p>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="space-y-3 text-sm">
            <h2 className="font-semibold">Status</h2>
            <dl className="space-y-1.5">
              <Row label="Zeichen">
                {text.charCount.toLocaleString("de-DE")}
              </Row>
              <Row label="ISSN">{text.issn ?? "—"}</Row>
              <Row label="Public Code">
                {text.publicCode ? (
                  <code className="text-xs">{text.publicCode}</code>
                ) : (
                  "—"
                )}
              </Row>
              <Row label="Zuletzt geprüft">
                {text.accessCheckedAt
                  ? text.accessCheckedAt.toLocaleString("de-DE")
                  : "—"}
              </Row>
              <Row label="Gemeldet">
                {text.reportedAt ? text.reportedAt.toLocaleString("de-DE") : "—"}
              </Row>
            </dl>

            {text.reportError && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-red-800">
                Letzter Fehler: {text.reportError}
              </p>
            )}

            {text.site.dryRun && (
              <p className="rounded-lg bg-slate-100 px-3 py-2 text-slate-700">
                Diese Site läuft im Dry-Run. Meldungen werden geprüft, aber
                nicht gesendet.
              </p>
            )}

            <p className="text-xs text-slate-500">
              Die VG WORT verlangt für diesen Text rund{" "}
              {requiredAccesses.toLocaleString("de-DE")} Zugriffe im Jahr
              {isLongText ? " (langer Text)" : ""}. Ob das Limit erreicht ist,
              entscheidet allein die VG WORT, wir fragen den Status täglich ab.
            </p>

            <div className="pt-2">
              <TextActions
                textId={text.id}
                siteId={siteId}
                hasPixel={Boolean(text.publicCode)}
                isReported={text.reportStatus === "reported"}
              />
            </div>
          </Card>

          <Card className="space-y-4">
            <h2 className="font-semibold">Einbindung</h2>
            {embedCode ? (
              <div>
                <h3 className="mb-1 text-sm font-medium">Zählpixel direkt</h3>
                <pre className="overflow-x-auto rounded bg-slate-900 p-3 text-xs text-green-100">
                  {embedCode}
                </pre>
                <div className="mt-2">
                  <CopyButton value={embedCode} />
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-600">
                Noch keine Zählmarke zugewiesen.
              </p>
            )}

            <div>
              <h3 className="mb-1 text-sm font-medium">
                Snippet (erkennt die URL automatisch)
              </h3>
              <pre className="overflow-x-auto rounded bg-slate-900 p-3 text-xs text-green-100">
                {snippetCode}
              </pre>
              <div className="mt-2">
                <CopyButton value={snippetCode} />
              </div>
            </div>

            <p className="text-xs text-slate-500">
              Alternativ im HTML:{" "}
              <code>{`data-zaehlmarke-text-id="${text.id}"`}</code>
            </p>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-slate-600">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}
