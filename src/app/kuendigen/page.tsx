import type { Metadata } from "next";
import Link from "next/link";

import { CancelButton } from "@/components/billing/CancelButton";
import { Footer, SiteHeader } from "@/components/layout/Header";
import { Card } from "@/components/ui";
import { auth } from "@/lib/auth";
import { getPlanState } from "@/lib/billing/subscription";
import { OPERATOR } from "@/lib/legal";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `Vertrag kündigen — ${SITE_NAME}`,
  description: "Kündige dein Abo direkt online, ohne Umwege.",
};

/**
 * Cancellation page required by § 312k BGB. It must stay reachable without
 * logging in, which is why the unauthenticated case explains the postal and
 * e-mail route instead of just redirecting to the login.
 */
export default async function CancelPage() {
  const session = await auth();
  const state = session?.user?.id ? await getPlanState(session.user.id) : null;
  const hasPaidSubscription = Boolean(state?.subscription?.stripeSubscriptionId);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-12">
        <h1 className="mb-2 text-3xl font-bold">Vertrag kündigen</h1>
        <p className="mb-8 text-sm text-slate-600">
          Hier kündigst du dein kostenpflichtiges Abo. Es gibt keine
          Mindestlaufzeit über die gebuchte Periode hinaus.
        </p>

        {!session?.user ? (
          <Card>
            <h2 className="mb-2 font-semibold">Bitte zuerst anmelden</h2>
            <p className="mb-4 text-sm text-slate-600">
              Damit wir deine Kündigung eindeutig zuordnen können, melde dich
              bitte an. Danach landest du direkt wieder hier.
            </p>
            <Link
              href="/login?callbackUrl=/kuendigen"
              className="inline-block rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
            >
              Anmelden und kündigen
            </Link>
            <p className="mt-6 text-sm text-slate-600">
              Ohne Anmeldung geht es auch: Schreib uns formlos an{" "}
              <span className="font-medium">{OPERATOR.email}</span> mit deiner
              Kontoadresse. Wir bestätigen die Kündigung per E-Mail.
            </p>
          </Card>
        ) : hasPaidSubscription ? (
          <Card>
            <h2 className="mb-2 font-semibold">
              Tarif {state?.plan.name}
              {state?.subscription?.currentPeriodEnd
                ? ` · läuft bis ${state.subscription.currentPeriodEnd.toLocaleDateString("de-DE")}`
                : ""}
            </h2>
            <p className="mb-6 text-sm text-slate-600">
              Angemeldet als {session.user.email}
            </p>
            <CancelButton />
          </Card>
        ) : (
          <Card>
            <h2 className="mb-2 font-semibold">Kein kostenpflichtiges Abo</h2>
            <p className="text-sm text-slate-600">
              Dein Konto läuft im Free-Tarif. Es gibt nichts zu kündigen und es
              entstehen keine Kosten. Möchtest du dein Konto vollständig
              entfernen, geht das unter{" "}
              <Link
                href="/dashboard/account"
                className="text-teal-700 underline"
              >
                Konto
              </Link>
              .
            </p>
          </Card>
        )}
      </main>
      <Footer />
    </div>
  );
}
