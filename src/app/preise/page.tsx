import type { Metadata } from "next";

import {
  PricingComparisonTable,
  PricingCta,
  PricingFaq,
} from "@/components/marketing/PricingPageContent";
import { PricingSection } from "@/components/marketing/PricingSection";
import { Footer, SiteHeader } from "@/components/layout/Header";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `Preise — ${SITE_NAME}`,
  description:
    "Free-Tarif dauerhaft kostenlos, Solo ab 39 €/Jahr, Pro ab 99 €/Jahr, Agentur ab 249 €/Jahr. Alle Preise inklusive USt.",
};

export default function PreisePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12">
        <div className="mb-10 text-center">
          <h1 className="mb-3 text-3xl font-bold text-slate-900">Preise</h1>
          <p className="mx-auto max-w-2xl text-slate-600">
            Der Preis richtet sich nach der Zahl deiner Texte, denn daran hängt
            auch deine Ausschüttung. Der Free-Tarif bleibt dauerhaft kostenlos.
          </p>
        </div>

        <PricingSection showHeading={false} />

        <section className="mt-16">
          <h2 className="mb-6 text-xl font-bold text-slate-900">
            Feature-Vergleich
          </h2>
          <PricingComparisonTable />
        </section>

        <section className="mt-16">
          <h2 className="mb-6 text-xl font-bold text-slate-900">
            Häufige Fragen
          </h2>
          <PricingFaq />
        </section>

        <div className="mt-16">
          <PricingCta />
        </div>
      </main>
      <Footer />
    </div>
  );
}
