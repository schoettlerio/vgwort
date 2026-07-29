import Link from "next/link";

import { SITE_HERO_SUBLINE, SITE_NAME, SITE_SUBTITLE, SITE_TAGLINE } from "@/lib/site";

export function HeroSection() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-20 text-center">
      <p className="mb-4 text-sm font-medium uppercase tracking-wide text-teal-700">
        {SITE_NAME} · {SITE_SUBTITLE}
      </p>
      <h1 className="mb-6 text-4xl font-bold tracking-tight text-slate-900 md:text-5xl">
        {SITE_TAGLINE}
      </h1>
      <p className="mx-auto mb-8 max-w-2xl text-lg text-slate-600">
        {SITE_HERO_SUBLINE}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <Link
          href="/register"
          className="rounded-full bg-teal-700 px-6 py-3 font-medium text-white hover:bg-teal-800"
        >
          Kostenlos testen
        </Link>
        <Link
          href="/docs"
          className="rounded-full border border-slate-300 px-6 py-3 font-medium text-slate-700 hover:bg-white"
        >
          Einbindung ansehen
        </Link>
      </div>
    </section>
  );
}
