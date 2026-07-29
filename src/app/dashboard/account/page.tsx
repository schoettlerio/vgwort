import Link from "next/link";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import {
  DeleteAccountForm,
  PasswordForm,
  ProfileForm,
} from "@/components/account/AccountForms";
import { DashboardHeader, Footer } from "@/components/layout/Header";
import { Card } from "@/components/ui";
import { auth } from "@/lib/auth";
import { getPlanState } from "@/lib/billing/subscription";
import { getDb, hasDatabase, users } from "@/lib/db";

export const metadata = { title: "Konto — Zaehlmarke.de" };

export default async function AccountPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  let name = "";
  let hasPassword = false;

  if (hasDatabase()) {
    const db = getDb();
    const user = await db.query.users.findFirst({
      where: eq(users.id, session.user.id),
      columns: { name: true, passwordHash: true },
    });
    name = user?.name ?? "";
    hasPassword = Boolean(user?.passwordHash);
  }

  const { plan, subscription } = await getPlanState(session.user.id);

  return (
    <div className="flex min-h-screen flex-col">
      <DashboardHeader email={session.user.email} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <h1 className="mb-1 text-2xl font-bold">Konto</h1>
        <p className="mb-8 text-sm text-slate-600">
          Angemeldet als {session.user.email} · Tarif {plan.name}
        </p>

        <Card className="mb-6">
          <h2 className="mb-4 font-semibold">Profil</h2>
          <ProfileForm initialName={name} />
        </Card>

        <Card className="mb-6">
          <h2 className="mb-1 font-semibold">Passwort</h2>
          {hasPassword ? (
            <>
              <p className="mb-4 text-sm text-slate-600">
                Nach der Änderung bleibst du auf diesem Gerät angemeldet.
              </p>
              <PasswordForm />
            </>
          ) : (
            <p className="text-sm text-slate-600">
              Für dieses Konto ist kein Passwort gesetzt, du meldest dich per
              Magic Link an. Über{" "}
              <Link
                href="/passwort-vergessen"
                className="text-teal-700 hover:underline"
              >
                Passwort vergessen
              </Link>{" "}
              kannst du eines vergeben.
            </p>
          )}
        </Card>

        <Card className="mb-6">
          <h2 className="mb-1 font-semibold">Deine Daten</h2>
          <p className="text-sm text-slate-600">
            Wir speichern deine E-Mail-Adresse, deinen Namen, deine Sites samt
            verschlüsseltem VG-WORT-API-Key, deine Texte und die Zählmarken.
            Details stehen in der{" "}
            <Link href="/datenschutz" className="text-teal-700 hover:underline">
              Datenschutzerklärung
            </Link>
            . Für eine Kopie deiner Daten genügt eine E-Mail an uns.
          </p>
        </Card>

        <Card className="border-red-200">
          <h2 className="mb-1 font-semibold text-red-900">Konto löschen</h2>
          <p className="mb-4 text-sm text-slate-600">
            Löscht dein Konto mit allen Sites, Texten und Zählmarken
            unwiderruflich.
            {subscription?.stripeSubscriptionId
              ? " Dein laufendes Abo wird dabei gekündigt."
              : ""}{" "}
            Bereits an die VG WORT gemeldete Texte bleiben dort gemeldet, darauf
            haben wir keinen Zugriff.
          </p>
          <DeleteAccountForm />
        </Card>
      </main>
      <Footer />
    </div>
  );
}
