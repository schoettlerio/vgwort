import { Footer, SiteHeader } from "@/components/layout/Header";
import { LEGAL_DRAFT_NOTICE, showLegalDraftNotice } from "@/lib/legal";

/** Shared shell so all legal documents read and print the same way. */
export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
        <h1 className="mb-2 text-3xl font-bold">{title}</h1>
        <p className="mb-6 text-sm text-slate-500">Stand: {updated}</p>

        {showLegalDraftNotice() && (
          <p className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <strong>Hinweis für den Betreiber:</strong> {LEGAL_DRAFT_NOTICE}
          </p>
        )}

        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 shadow-sm">
          {children}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function Section({
  heading,
  children,
}: {
  heading: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8 first:mt-0">
      <h2 className="mb-2 text-base font-semibold text-slate-900">{heading}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

export function Bullets({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}
