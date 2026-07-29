import Link from "next/link";
import { redirect } from "next/navigation";
import { count, eq, inArray } from "drizzle-orm";

import { DashboardHeader, Footer } from "@/components/layout/Header";
import { Card, StatusBadge } from "@/components/ui";
import { auth } from "@/lib/auth";
import { getDb, hasDatabase, sites, texts } from "@/lib/db";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  if (!hasDatabase()) {
    return (
      <Shell email={session.user.email}>
        <p>DATABASE_URL ist nicht konfiguriert.</p>
      </Shell>
    );
  }

  const db = getDb();
  const userSites = await db.query.sites.findMany({
    where: eq(sites.userId, session.user.id),
    orderBy: (s, { desc }) => [desc(s.createdAt)],
  });

  // One grouped query instead of one query per site.
  const statusCounts: Record<string, number> = {};
  if (userSites.length > 0) {
    const rows = await db
      .select({ status: texts.reportStatus, value: count() })
      .from(texts)
      .where(
        inArray(
          texts.siteId,
          userSites.map((s) => s.id),
        ),
      )
      .groupBy(texts.reportStatus);

    for (const row of rows) {
      statusCounts[row.status] = row.value;
    }
  }

  return (
    <Shell email={session.user.email}>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-slate-600">
            VG-WORT Sites und Text-Status im Überblick
          </p>
        </div>
        <Link
          href="/dashboard/sites/new"
          className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
        >
          Neue Site
        </Link>
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(["counting", "reportable", "reported", "too_short"] as const).map(
          (status) => (
            <Card key={status}>
              <p className="mb-2 text-sm text-slate-600">
                <StatusBadge status={status} />
              </p>
              <p className="text-3xl font-bold">{statusCounts[status] ?? 0}</p>
            </Card>
          ),
        )}
      </div>

      <Card>
        <h2 className="mb-4 font-semibold">Deine Sites</h2>
        {userSites.length === 0 ? (
          <p className="text-sm text-slate-600">
            Noch keine Site angelegt.{" "}
            <Link href="/dashboard/sites/new" className="text-teal-700 hover:underline">
              Jetzt starten
            </Link>
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {userSites.map((site) => (
              <li key={site.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-medium">{site.name}</p>
                  <p className="text-sm text-slate-500">{site.websiteUrl}</p>
                </div>
                <Link
                  href={`/dashboard/sites/${site.id}`}
                  className="text-sm text-teal-700 hover:underline"
                >
                  Öffnen
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </Shell>
  );
}

function Shell({
  email,
  children,
}: {
  email?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <DashboardHeader email={email} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      <Footer />
    </div>
  );
}
