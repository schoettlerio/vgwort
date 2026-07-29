import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, count, eq } from "drizzle-orm";

import { DashboardHeader, Footer } from "@/components/layout/Header";
import { ApiKeysPanel } from "@/components/site/ApiKeysPanel";
import { SiteActions } from "@/components/site/SiteActions";
import { WebhooksPanel } from "@/components/site/WebhooksPanel";
import { Card } from "@/components/ui";
import { listApiKeys } from "@/lib/api-keys";
import { listAudit } from "@/lib/audit";
import { auth } from "@/lib/auth";
import { getPlanState } from "@/lib/billing/subscription";
import {
  getDb,
  hasDatabase,
  pixelPool,
  sites,
  texts,
  webhookEndpoints,
} from "@/lib/db";
import { PIXEL_POOL_LOW_THRESHOLD } from "@/lib/vgwort/config";

export const metadata = { title: "Site — Zaehlmarke.de" };

export default async function SiteDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  if (!hasDatabase()) notFound();

  const { id } = await params;
  const db = getDb();

  const site = await db.query.sites.findFirst({ where: eq(sites.id, id) });
  // Scope check lives here as well as in the API: the proxy is convenience only.
  if (!site || site.userId !== session.user.id) notFound();

  const [poolRow] = await db
    .select({ value: count() })
    .from(pixelPool)
    .where(
      and(eq(pixelPool.siteId, id), eq(pixelPool.status, "available")),
    );

  const [textRow] = await db
    .select({ value: count() })
    .from(texts)
    .where(eq(texts.siteId, id));

  const { plan } = await getPlanState(session.user.id);

  const [apiKeys, webhooks, audit] = await Promise.all([
    plan.limits.publicApi ? listApiKeys(id) : Promise.resolve([]),
    plan.limits.webhooks
      ? db.query.webhookEndpoints.findMany({
          where: eq(webhookEndpoints.siteId, id),
          columns: { id: true, url: true, events: true, active: true },
        })
      : Promise.resolve([]),
    listAudit(id, 10),
  ]);

  const available = poolRow?.value ?? 0;

  return (
    <div className="flex min-h-screen flex-col">
      <DashboardHeader email={session.user.email} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">{site.name}</h1>
            <p className="text-sm text-slate-600">{site.websiteUrl}</p>
          </div>
          <Link
            href={`/dashboard/sites/${id}/texts/new`}
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            Text anlegen
          </Link>
        </div>

        {!site.dryRun && (
          <p className="mb-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Live-Modus aktiv. Meldebereite Texte werden beim nächsten Lauf
            tatsächlich an die VG WORT gemeldet.
          </p>
        )}

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <Card>
            <p className="text-sm text-slate-600">Texte</p>
            <p className="mt-1 text-3xl font-bold">{textRow?.value ?? 0}</p>
          </Card>
          <Card>
            <p className="text-sm text-slate-600">Freie Zählmarken</p>
            <p className="mt-1 text-3xl font-bold">{available}</p>
            {available <= PIXEL_POOL_LOW_THRESHOLD && (
              <p className="mt-1 text-xs text-amber-800">
                Wird knapp — jetzt nachbestellen.
              </p>
            )}
          </Card>
          <Card>
            <p className="text-sm text-slate-600">Modus</p>
            <p className="mt-1 text-lg font-semibold">
              {site.dryRun ? "Dry-Run" : "Live"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {site.dryRun
                ? "Status wird geprüft, es wird nicht gemeldet."
                : "Meldungen gehen an die VG WORT."}
            </p>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="space-y-3">
            <h2 className="font-semibold">Konfiguration</h2>
            <dl className="space-y-1 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-600">Zähldomain</dt>
                <dd>
                  <code className="text-xs">{site.vgwortDomain}</code>
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-600">Beteiligung</dt>
                <dd>{site.ownInvolvement}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-600">Kartennummer</dt>
                <dd>{site.vgwortCardNumber ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-600">API-Key</dt>
                <dd>••••</dd>
              </div>
            </dl>
            <p className="text-xs text-slate-500">
              Du meldest rechtlich selbst über deinen VG-WORT-Account.
            </p>
          </Card>

          <Card>
            <h2 className="mb-4 font-semibold">Verbindung und Marken</h2>
            <SiteActions
              siteId={id}
              dryRun={site.dryRun}
              csvImportAllowed={plan.limits.csvImport}
            />
          </Card>

          {plan.limits.publicApi && (
            <Card>
              <h2 className="mb-1 font-semibold">API-Schlüssel</h2>
              <p className="mb-4 text-sm text-slate-600">
                Für die REST-API unter <code>/api/v1/texts</code>.
              </p>
              <ApiKeysPanel siteId={id} keys={apiKeys} />
            </Card>
          )}

          {plan.limits.webhooks && (
            <Card>
              <h2 className="mb-1 font-semibold">Webhooks</h2>
              <p className="mb-4 text-sm text-slate-600">
                Wir benachrichtigen deinen Endpunkt bei Statuswechseln.
              </p>
              <WebhooksPanel siteId={id} webhooks={webhooks} />
            </Card>
          )}
        </div>

        <Card className="mt-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Letzte Vorgänge</h2>
            <Link
              href={`/dashboard/sites/${id}/texts`}
              className="text-sm text-teal-700 hover:underline"
            >
              Alle Texte anzeigen →
            </Link>
          </div>
          {audit.length === 0 ? (
            <p className="text-sm text-slate-600">Noch nichts passiert.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {audit.map((entry) => (
                <li
                  key={entry.id}
                  className="flex justify-between gap-3 py-2 text-slate-700"
                >
                  <span>{entry.action}</span>
                  <span className="shrink-0 text-xs text-slate-500">
                    {entry.createdAt.toLocaleString("de-DE")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </main>
      <Footer />
    </div>
  );
}
