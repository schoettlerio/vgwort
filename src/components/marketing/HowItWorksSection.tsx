const STEPS = [
  {
    step: "1",
    title: "VG-WORT-Checkliste",
    description:
      "Kartennummer, Zähldomain und T.O.M.-Zugang — wir führen dich durch die Voraussetzungen.",
  },
  {
    step: "2",
    title: "API-Key hinterlegen",
    description:
      "Zähldomain und API-Key eingeben, Verbindung testen — verschlüsselt gespeichert.",
  },
  {
    step: "3",
    title: "Text registrieren",
    description:
      "URL, Titel und Inhalt anlegen. Ab 1800 Zeichen wird eine Zählmarke zugewiesen.",
  },
  {
    step: "4",
    title: "Pixel einbinden",
    description:
      "Embed-Code kopieren, auf deiner Seite einbinden — Besucheraufrufe zählen automatisch.",
  },
];

export function HowItWorksSection() {
  return (
    <section className="border-y border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-16">
        <div className="mb-10 text-center">
          <h2 className="mb-3 text-2xl font-bold text-slate-900">
            So funktioniert&apos;s
          </h2>
          <p className="mx-auto max-w-2xl text-slate-600">
            In vier Schritten von der Einrichtung bis zum laufenden Zählpixel.
          </p>
        </div>
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((item) => (
            <div key={item.step}>
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-teal-700 text-sm font-bold text-white">
                {item.step}
              </div>
              <h3 className="mb-2 font-semibold text-slate-900">{item.title}</h3>
              <p className="text-sm text-slate-600">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
