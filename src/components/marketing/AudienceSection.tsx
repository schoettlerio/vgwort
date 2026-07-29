const AUDIENCES = [
  {
    title: "Blogger",
    description: "Snippet einbinden, Dashboard nutzen — ohne technisches Vorwissen.",
  },
  {
    title: "Headless-CMS-Nutzer",
    description:
      "Sanity, Contentful, Astro: Pixel und Meldung unabhängig vom CMS.",
  },
  {
    title: "Agenturen",
    description:
      "Mehrere Kunden-Sites verwalten — je Kunde eigener API-Key und Dashboard.",
  },
  {
    title: "Einsteiger",
    description:
      "Geführtes Onboarding und klare Checkliste statt T.O.M.-Portal-Rätselraten.",
  },
];

export function AudienceSection() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16">
      <div className="mb-10 text-center">
        <h2 className="mb-3 text-2xl font-bold text-slate-900">Für wen?</h2>
        <p className="mx-auto max-w-2xl text-slate-600">
          Ob Solo-Blog, Headless-Stack oder Agentur — Zaehlmarke.de passt sich
          deinem Setup an.
        </p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {AUDIENCES.map((audience) => (
          <div
            key={audience.title}
            className="rounded-xl border border-slate-200 bg-slate-50 p-5"
          >
            <h3 className="mb-2 font-semibold text-slate-900">{audience.title}</h3>
            <p className="text-sm text-slate-600">{audience.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
