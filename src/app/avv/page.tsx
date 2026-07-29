import type { Metadata } from "next";

import { Bullets, LegalPage, Section } from "@/components/legal/LegalPage";
import { OPERATOR, SUB_PROCESSORS } from "@/lib/legal";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `Auftragsverarbeitung — ${SITE_NAME}`,
  description:
    "Vertrag zur Auftragsverarbeitung nach Art. 28 DSGVO und Liste der Unterauftragnehmer.",
};

export default function AvvPage() {
  return (
    <LegalPage title="Auftragsverarbeitung (Art. 28 DSGVO)" updated="Juli 2026">
      <Section heading="Wann du diesen Vertrag brauchst">
        <p>
          Wenn du Zaehlmarke.de geschäftlich nutzt und dabei personenbezogene
          Daten Dritter verarbeitest, etwa Namen und Kartennummern weiterer
          Beteiligter an einem Text, bist du Verantwortlicher im Sinne der DSGVO
          und wir sind dein Auftragsverarbeiter. Dieser Vertrag regelt das.
        </p>
        <p>
          Nutzt du den Dienst rein privat für eigene Texte, greift die
          Haushaltsausnahme und du brauchst keinen AVV.
        </p>
      </Section>

      <Section heading="1. Gegenstand und Dauer">
        <p>
          Gegenstand ist die Verarbeitung personenbezogener Daten durch{" "}
          {OPERATOR.legalName}, {OPERATOR.businessName}, {OPERATOR.street},{" "}
          {OPERATOR.city} zur Erbringung der in den AGB beschriebenen
          Leistungen. Die Dauer entspricht der Laufzeit des Hauptvertrags.
        </p>
      </Section>

      <Section heading="2. Art der Daten und Kreis der Betroffenen">
        <p>Verarbeitet werden:</p>
        <Bullets
          items={[
            "Kontaktdaten des Kunden (Name, E-Mail-Adresse)",
            "VG-WORT-Zugangsdaten (API-Schlüssel, Kartennummer, Zähldomain)",
            "Texte und Text-Metadaten (Titel, URL, Inhalt, Zeichenzahl, ISSN)",
            "Angaben zu weiteren Beteiligten an einem Text, soweit vom Kunden eingetragen",
            "Zählmarken und Meldestatus",
          ]}
        />
        <p>
          Betroffene sind der Kunde selbst sowie von ihm benannte Urheber,
          Übersetzer und Verlage.
        </p>
      </Section>

      <Section heading="3. Weisungsbindung">
        <p>
          Wir verarbeiten die Daten ausschließlich auf dokumentierte Weisung des
          Kunden. Die Nutzung der Anwendung gilt als Weisung. Halten wir eine
          Weisung für rechtswidrig, weisen wir darauf hin und dürfen die
          Ausführung aussetzen.
        </p>
      </Section>

      <Section heading="4. Vertraulichkeit">
        <p>
          Alle mit der Verarbeitung befassten Personen sind zur Vertraulichkeit
          verpflichtet und über die einschlägigen Datenschutzvorschriften
          belehrt.
        </p>
      </Section>

      <Section heading="5. Technische und organisatorische Maßnahmen (Art. 32 DSGVO)">
        <Bullets
          items={[
            "VG-WORT-API-Schlüssel und Webhook-Secrets werden mit AES-256-GCM verschlüsselt gespeichert und niemals an den Browser ausgeliefert.",
            "Passwörter werden ausschließlich als bcrypt-Hash mit Cost-Faktor 12 gespeichert.",
            "Übertragung ausschließlich über TLS.",
            "Zugriffskontrolle: Jeder Datenbankzugriff ist auf das Konto des angemeldeten Nutzers eingeschränkt.",
            "API-Schlüssel werden nur als SHA-256-Hash gespeichert und sind nach der Erstellung nicht mehr auslesbar.",
            "Rate-Limiting auf Anmeldung, Registrierung, Passwort-Zurücksetzung und öffentliche API.",
            "Protokollierung sicherheitsrelevanter Vorgänge im Audit-Log.",
            "Verschlüsselte Datenhaltung und automatische Sicherungen beim Datenbankanbieter.",
          ]}
        />
      </Section>

      <Section heading="6. Unterauftragnehmer">
        <p>
          Der Kunde stimmt dem Einsatz der folgenden Unterauftragnehmer zu. Über
          Änderungen informieren wir mindestens vier Wochen vorher; der Kunde
          kann widersprechen und bei Nichteinigung kündigen.
        </p>
        <div className="overflow-x-auto">
          <table className="mt-2 w-full min-w-[520px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="px-3 py-2 font-semibold">Dienstleister</th>
                <th className="px-3 py-2 font-semibold">Zweck</th>
                <th className="px-3 py-2 font-semibold">Ort</th>
                <th className="px-3 py-2 font-semibold">Garantie</th>
              </tr>
            </thead>
            <tbody>
              {SUB_PROCESSORS.map((processor) => (
                <tr key={processor.name} className="border-b border-slate-100">
                  <td className="px-3 py-2 font-medium">{processor.name}</td>
                  <td className="px-3 py-2">{processor.purpose}</td>
                  <td className="px-3 py-2">{processor.location}</td>
                  <td className="px-3 py-2">{processor.safeguard}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-slate-500">
          Die VG WORT selbst ist kein Unterauftragnehmer. An sie übermittelte
          Meldungen erfolgen im Auftrag und im Namen des Kunden auf Grundlage
          seiner eigenen Mitgliedschaft.
        </p>
      </Section>

      <Section heading="7. Unterstützung des Verantwortlichen">
        <p>
          Wir unterstützen den Kunden bei der Beantwortung von Anträgen
          betroffener Personen, bei Datenschutz-Folgenabschätzungen und bei der
          Meldung von Datenschutzverletzungen. Von einer Verletzung des Schutzes
          personenbezogener Daten unterrichten wir den Kunden unverzüglich.
        </p>
      </Section>

      <Section heading="8. Löschung und Rückgabe">
        <p>
          Nach Ende des Vertrags löschen wir die Daten, sobald der Kunde sein
          Konto löscht, spätestens jedoch 90 Tage nach Vertragsende. Der Kunde
          kann sein Konto jederzeit selbst löschen; die Löschung erfasst Sites,
          Texte, Zählmarken, API-Schlüssel und Webhooks. Gesetzliche
          Aufbewahrungspflichten, insbesondere für Rechnungen, bleiben unberührt.
        </p>
      </Section>

      <Section heading="9. Nachweise und Kontrollen">
        <p>
          Wir weisen die Einhaltung der Pflichten auf Anfrage in geeigneter Form
          nach. Der Kunde kann sich nach Ankündigung mit angemessener Frist von
          der Einhaltung überzeugen.
        </p>
      </Section>

      <Section heading="Abschluss">
        <p>
          Möchtest du diesen Vertrag gegengezeichnet haben, schreib uns an{" "}
          {OPERATOR.email}. Wir schicken dir eine unterschriebene Fassung
          zurück.
        </p>
      </Section>
    </LegalPage>
  );
}
