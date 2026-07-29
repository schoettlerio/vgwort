import {
  NON_AFFILIATION_FULL,
  SERVICE_DISCLAIMER,
  TRADEMARK_NOTICE,
} from "@/lib/legal";

export function DisclaimerSection() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-16">
      <div className="space-y-4 rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950">
        <p>
          <strong>Keine Verbindung zur VG WORT:</strong> {NON_AFFILIATION_FULL}
        </p>
        <p>
          <strong>Leistungsbeschreibung:</strong> {SERVICE_DISCLAIMER}
        </p>
        <p className="text-xs text-amber-900/80">
          <strong>Markenhinweis:</strong> {TRADEMARK_NOTICE}
        </p>
      </div>
    </section>
  );
}
