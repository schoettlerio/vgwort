import type { Metadata } from "next";
import Link from "next/link";

import { Bullets, LegalPage, Section } from "@/components/legal/LegalPage";
import { OPERATOR, SUB_PROCESSORS } from "@/lib/legal";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `Datenschutz — ${SITE_NAME}`,
  description:
    "Welche Daten Zaehlmarke.de verarbeitet, auf welcher Rechtsgrundlage und wie lange.",
};

export default function DatenschutzPage() {
  return (
    <LegalPage title="Datenschutzerklärung" updated="Juli 2026">
      <Section heading="Verantwortlicher">
        <p className="rounded-lg bg-slate-50 p-4">
          {OPERATOR.legalName}
          <br />
          {OPERATOR.businessName}
          <br />
          {OPERATOR.street}
          <br />
          {OPERATOR.city}, {OPERATOR.country}
          <br />
          E-Mail: {OPERATOR.email}
          <br />
          Telefon: {OPERATOR.phone}
        </p>
      </Section>

      <Section heading="Welche Daten wir verarbeiten">
        <Bullets
          items={[
            <>
              <strong>Kontodaten:</strong> E-Mail-Adresse, Name, Passwort als
              bcrypt-Hash. Zweck: Betrieb des Nutzerkontos. Rechtsgrundlage:
              Art. 6 Abs. 1 lit. b DSGVO (Vertragserfüllung).
            </>,
            <>
              <strong>VG-WORT-Zugangsdaten:</strong> API-Schlüssel, Kartennummer
              und Zähldomain. Der API-Schlüssel wird mit AES-256-GCM
              verschlüsselt gespeichert und niemals an den Browser ausgeliefert.
              Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
            </>,
            <>
              <strong>Texte:</strong> Titel, URL, Inhalt, Zeichenzahl und
              gegebenenfalls ISSN. Der Inhalt ist nötig, weil die VG WORT ihn
              bei der Meldung verlangt. Rechtsgrundlage: Art. 6 Abs. 1 lit. b
              DSGVO.
            </>,
            <>
              <strong>Zahlungsdaten:</strong> Bei kostenpflichtigen Tarifen
              verarbeitet Stripe deine Zahlungs- und Rechnungsdaten. Wir selbst
              speichern nur die Stripe-Kundennummer und den Abo-Status, keine
              Karten- oder Kontodaten. Rechtsgrundlage: Art. 6 Abs. 1 lit. b
              DSGVO.
            </>,
            <>
              <strong>Protokolldaten:</strong> Ein Audit-Log über
              sicherheitsrelevante Vorgänge wie Schlüsselwechsel und Meldungen.
              Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (berechtigtes
              Interesse an Nachvollziehbarkeit und Missbrauchsabwehr).
            </>,
          ]}
        />
      </Section>

      <Section heading="Zählpixel auf deinen Seiten">
        <p>
          Die Zählmarken der VG WORT werden von Servern der VG WORT
          ausgeliefert, nicht von uns. Für die Einbindung auf deiner Website und
          die datenschutzrechtliche Information deiner eigenen Besucher bist du
          verantwortlich. Wir erhalten keine Daten über die Besucher deiner
          Seiten.
        </p>
      </Section>

      <Section heading="Empfänger">
        <p>
          Wir setzen folgende Dienstleister ein, die Daten in unserem Auftrag
          verarbeiten:
        </p>
        <div className="overflow-x-auto">
          <table className="mt-2 w-full min-w-[480px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="px-3 py-2 font-semibold">Dienstleister</th>
                <th className="px-3 py-2 font-semibold">Zweck</th>
                <th className="px-3 py-2 font-semibold">Ort</th>
              </tr>
            </thead>
            <tbody>
              {SUB_PROCESSORS.map((processor) => (
                <tr key={processor.name} className="border-b border-slate-100">
                  <td className="px-3 py-2 font-medium">{processor.name}</td>
                  <td className="px-3 py-2">{processor.purpose}</td>
                  <td className="px-3 py-2">{processor.location}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Bei Übermittlungen in die USA stützen wir uns auf
          EU-Standardvertragsklauseln nach Art. 46 Abs. 2 lit. c DSGVO.
        </p>
        <p>
          An die VG WORT übermitteln wir Meldedaten ausschließlich in deinem
          Namen und auf Grundlage deiner eigenen Mitgliedschaft.
        </p>
      </Section>

      <Section heading="Speicherdauer">
        <p>
          Wir speichern deine Daten, solange dein Konto besteht. Löschst du dein
          Konto unter Konto → Konto löschen, entfernen wir Sites, Texte,
          Zählmarken, API-Schlüssel und Webhooks unwiderruflich. Für Rechnungen
          gelten die gesetzlichen Aufbewahrungsfristen von bis zu zehn Jahren.
        </p>
        <p>
          Einträge zur Missbrauchsabwehr (Rate-Limiting) laufen automatisch nach
          wenigen Stunden ab. Abgelaufene Token zum Zurücksetzen von Passwörtern
          löschen wir täglich.
        </p>
      </Section>

      <Section heading="Deine Rechte">
        <p>
          Du hast das Recht auf Auskunft (Art. 15), Berichtigung (Art. 16),
          Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18),
          Datenübertragbarkeit (Art. 20) und Widerspruch (Art. 21 DSGVO).
          Schreib uns dafür an {OPERATOR.email}.
        </p>
        <p>
          Außerdem hast du das Recht, dich bei einer
          Datenschutz-Aufsichtsbehörde zu beschweren.
        </p>
      </Section>

      <Section heading="Cookies">
        <p>
          Wir setzen ausschließlich technisch notwendige Cookies für die
          Anmeldung. Es findet kein Tracking und keine Analyse des
          Nutzungsverhaltens statt, deshalb gibt es auch kein Cookie-Banner.
        </p>
      </Section>

      <Section heading="Auftragsverarbeitung">
        <p>
          Verarbeitest du über unseren Dienst personenbezogene Daten Dritter,
          schließen wir mit dir einen{" "}
          <Link href="/avv" className="text-teal-700 underline">
            Vertrag zur Auftragsverarbeitung
          </Link>
          .
        </p>
      </Section>
    </LegalPage>
  );
}
