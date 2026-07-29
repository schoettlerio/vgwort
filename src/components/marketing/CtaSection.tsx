import Link from "next/link";

export function CtaSection() {
  return (
    <section className="border-t border-slate-200 bg-teal-700">
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h2 className="mb-4 text-2xl font-bold text-white">
          Bereit für den Autopilot?
        </h2>
        <p className="mb-8 text-teal-100">
          Registriere dich kostenlos und richte deine erste Site in unter 15
          Minuten ein.
        </p>
        <Link
          href="/register"
          className="inline-block rounded-full bg-white px-6 py-3 font-medium text-teal-800 hover:bg-teal-50"
        >
          Jetzt kostenlos testen
        </Link>
      </div>
    </section>
  );
}
