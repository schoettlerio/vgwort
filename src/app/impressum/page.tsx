import type { Metadata } from "next";

import { LegalPage, Section } from "@/components/legal/LegalPage";
import {
  NON_AFFILIATION_FULL,
  OPERATOR,
  SERVICE_DISCLAIMER,
  TRADEMARK_NOTICE,
  VG_WORT_LEGAL_NAME,
} from "@/lib/legal";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `Impressum — ${SITE_NAME}`,
  description: "Anbieterkennzeichnung und Abgrenzung zur VG WORT.",
};

export default function ImpressumPage() {
  return (
    <LegalPage title="Impressum" updated="Juli 2026">
      <Section heading="Angaben gemäß § 5 DDG">
        <p className="rounded-lg bg-slate-50 p-4">
          {OPERATOR.legalName}
          <br />
          {OPERATOR.businessName}
          <br />
          {OPERATOR.street}
          <br />
          {OPERATOR.city}
          <br />
          {OPERATOR.country}
        </p>
        <p>
          E-Mail: {OPERATOR.email}
          <br />
          Telefon: {OPERATOR.phone}
        </p>
        <p>
          Rechtsform: {OPERATOR.legalForm}
          <br />
          {OPERATOR.register}
          <br />
          Umsatzsteuer-Identifikationsnummer nach § 27a UStG: {OPERATOR.vatId}
        </p>
      </Section>

      <Section heading="Verantwortlich für den Inhalt">
        <p>
          {OPERATOR.legalName}, Anschrift wie oben.
        </p>
      </Section>

      {/*
        Bewusst ohne Link zur EU-Plattform für Online-Streitbeilegung: Sie ist
        seit dem 20.07.2025 abgeschaltet (VO (EU) 2024/3228), und ein
        verbliebener Hinweis darauf kann abgemahnt werden.
      */}
      <Section heading="Verbraucherstreitbeilegung">
        <p>
          Wir sind weder verpflichtet noch bereit, an Streitbeilegungsverfahren
          vor einer Verbraucherschlichtungsstelle teilzunehmen.
        </p>
      </Section>

      <Section heading="Abgrenzung zur VG WORT">
        <p>{NON_AFFILIATION_FULL}</p>
        <p>{SERVICE_DISCLAIMER}</p>
      </Section>

      <Section heading="Markenhinweis">
        <p>{TRADEMARK_NOTICE}</p>
        <p>
          Rechtsträger der VG WORT: {VG_WORT_LEGAL_NAME}, München. Offizielle
          Website:{" "}
          <a
            href="https://vgwort.de"
            className="text-teal-800 underline"
            rel="noopener noreferrer"
            target="_blank"
          >
            vgwort.de
          </a>
          . Registrierung und Meldung erfolgen ausschließlich über das
          offizielle T.O.M.-Portal (
          <a
            href="https://tom.vgwort.de"
            className="text-teal-800 underline"
            rel="noopener noreferrer"
            target="_blank"
          >
            tom.vgwort.de
          </a>
          ).
        </p>
      </Section>
    </LegalPage>
  );
}
