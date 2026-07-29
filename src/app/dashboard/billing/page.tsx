import { redirect } from "next/navigation";

import { CancelButton } from "@/components/billing/CancelButton";
import { ManageSubscription } from "@/components/billing/ManageSubscription";
import { PlanSelector } from "@/components/billing/PlanSelector";
import { DashboardHeader, Footer } from "@/components/layout/Header";
import { Card } from "@/components/ui";
import { auth } from "@/lib/auth";
import { formatLimit, isBillingConfigured } from "@/lib/billing/plans";
import { getPlanState, getUsage } from "@/lib/billing/subscription";

export const metadata = { title: "Tarif — Zaehlmarke.de" };

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { checkout } = await searchParams;
  const [state, usage] = await Promise.all([
    getPlanState(session.user.id),
    getUsage(session.user.id),
  ]);

  const { plan, subscription } = state;

  return (
    <div className="flex min-h-screen flex-col">
      <DashboardHeader email={session.user.email} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <h1 className="text-2xl font-bold">Tarif und Abrechnung</h1>
        <p className="mb-6 text-sm text-slate-600">
          Dein aktueller Tarif, deine Nutzung und die Möglichkeit zu wechseln.
        </p>

        {checkout === "success" && (
          <p className="mb-6 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-900">
            Zahlung erhalten. Falls der Tarif unten noch nicht aktualisiert ist,
            lade die Seite in ein paar Sekunden neu — Stripe bestätigt uns den
            Kauf über einen Webhook.
          </p>
        )}
        {checkout === "cancelled" && (
          <p className="mb-6 rounded-lg bg-slate-100 px-4 py-3 text-sm text-slate-700">
            Der Bezahlvorgang wurde abgebrochen. Es wurde nichts berechnet.
          </p>
        )}
        {state.paymentOverdue && (
          <p className="mb-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Die letzte Zahlung ist fehlgeschlagen. Dein Tarif bleibt vorerst
            aktiv. Bitte aktualisiere deine Zahlungsdaten, damit die Meldungen
            weiterlaufen.
          </p>
        )}

        <div className="mb-8 grid gap-4 md:grid-cols-3">
          <Card>
            <p className="text-sm text-slate-600">Aktueller Tarif</p>
            <p className="mt-1 text-2xl font-bold">{plan.name}</p>
            {subscription?.cancelAtPeriodEnd && subscription.currentPeriodEnd && (
              <p className="mt-2 text-xs text-amber-800">
                Gekündigt, läuft bis{" "}
                {subscription.currentPeriodEnd.toLocaleDateString("de-DE")}
              </p>
            )}
            {subscription &&
              !subscription.cancelAtPeriodEnd &&
              subscription.currentPeriodEnd && (
                <p className="mt-2 text-xs text-slate-500">
                  Verlängert sich am{" "}
                  {subscription.currentPeriodEnd.toLocaleDateString("de-DE")}
                </p>
              )}
          </Card>

          <Card>
            <p className="text-sm text-slate-600">Texte</p>
            <p className="mt-1 text-2xl font-bold">
              {usage.texts}{" "}
              <span className="text-base font-normal text-slate-500">
                / {formatLimit(plan.limits.maxTexts)}
              </span>
            </p>
            <UsageBar current={usage.texts} limit={plan.limits.maxTexts} />
          </Card>

          <Card>
            <p className="text-sm text-slate-600">Sites</p>
            <p className="mt-1 text-2xl font-bold">
              {usage.sites}{" "}
              <span className="text-base font-normal text-slate-500">
                / {formatLimit(plan.limits.maxSites)}
              </span>
            </p>
            <UsageBar current={usage.sites} limit={plan.limits.maxSites} />
          </Card>
        </div>

        {subscription?.stripeSubscriptionId && (
          <Card className="mb-8">
            <h2 className="mb-1 font-semibold">Abo verwalten</h2>
            <p className="mb-4 text-sm text-slate-600">
              Rechnungen herunterladen, Zahlungsmittel ändern oder kündigen.
              Das übernimmt Stripe für uns.
            </p>
            <ManageSubscription />
            {!subscription.cancelAtPeriodEnd && (
              <div className="mt-6 border-t border-slate-100 pt-6">
                <CancelButton />
              </div>
            )}
          </Card>
        )}

        <h2 className="mb-4 text-lg font-semibold">Tarif wechseln</h2>
        <PlanSelector
          currentPlan={state.planId}
          billingConfigured={isBillingConfigured()}
        />
      </main>
      <Footer />
    </div>
  );
}

function UsageBar({
  current,
  limit,
}: {
  current: number;
  limit: number | null;
}) {
  if (limit === null) {
    return <p className="mt-2 text-xs text-slate-500">Unbegrenzt</p>;
  }

  const percent = Math.min(100, Math.round((current / limit) * 100));
  const nearLimit = percent >= 80;

  return (
    <div className="mt-3">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={nearLimit ? "h-full bg-amber-500" : "h-full bg-teal-600"}
          style={{ width: `${percent}%` }}
        />
      </div>
      {nearLimit && (
        <p className="mt-1.5 text-xs text-amber-800">
          {percent}% ausgeschöpft
        </p>
      )}
    </div>
  );
}
