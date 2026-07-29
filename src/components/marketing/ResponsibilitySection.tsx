import { NON_AFFILIATION_SHORT, RESPONSIBILITY_NOTICE } from "@/lib/legal";

export function ResponsibilitySection() {
  return (
    <section className="border-y border-slate-200 bg-white">
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h2 className="mb-4 text-2xl font-bold text-slate-900">
          Deine Verantwortung
        </h2>
        <p className="text-slate-600">{RESPONSIBILITY_NOTICE}</p>
        <p className="mt-4 text-sm text-slate-500">{NON_AFFILIATION_SHORT}</p>
      </div>
    </section>
  );
}
