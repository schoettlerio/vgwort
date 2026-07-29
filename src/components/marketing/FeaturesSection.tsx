const FEATURES = [
  {
    title: "Zählmarken-Pool",
    description:
      "Marken bestellen, verwalten und automatisch zuweisen — mit CSV-Import als Fallback.",
  },
  {
    title: "Embed & Snippet",
    description:
      "Pixel per JavaScript-Snippet oder manuellem img-Tag einbinden — CMS-neutral.",
  },
  {
    title: "Täglicher Cron",
    description:
      "Limits prüfen, Status synchronisieren und meldebereite Texte automatisch melden.",
  },
  {
    title: "Dashboard",
    description:
      "Alle Texte mit Status auf einen Blick: zählt, meldebereit, gemeldet, zu kurz.",
  },
  {
    title: "Dry-Run",
    description:
      "Erst testen, dann live: Status-Sync ohne Meldung, bis du bereit bist.",
  },
  {
    title: "Geführtes Onboarding",
    description:
      "Vier Schritte von der VG-WORT-Checkliste bis zum ersten Pixel — klar und ohne Rätselraten.",
  },
];

export function FeaturesSection() {
  return (
    <section id="funktionen" className="mx-auto max-w-6xl px-4 py-16">
      <div className="mb-10 text-center">
        <h2 className="mb-3 text-2xl font-bold text-slate-900">Funktionen</h2>
        <p className="mx-auto max-w-2xl text-slate-600">
          Unabhängige Web-Software für die VG-WORT-Textausschüttung — vom
          Setup bis zur automatischen Meldung.
        </p>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature) => (
          <div
            key={feature.title}
            className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h3 className="mb-2 font-semibold text-slate-900">{feature.title}</h3>
            <p className="text-sm text-slate-600">{feature.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
