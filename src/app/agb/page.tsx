import type { Metadata } from "next";
import Link from "next/link";

import { Bullets, LegalPage, Section } from "@/components/legal/LegalPage";
import { PLANS, VAT_RATE, formatEuro } from "@/lib/billing/plans";
import { OPERATOR } from "@/lib/legal";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `AGB — ${SITE_NAME}`,
  description:
    "Allgemeine Geschäftsbedingungen für die Nutzung von Zaehlmarke.de.",
};

export default function AgbPage() {
  return (
    <LegalPage title="Allgemeine Geschäftsbedingungen" updated="Juli 2026">
      <Section heading="1. Geltungsbereich und Anbieter">
        <p>
          Diese Bedingungen gelten für alle Verträge über die Nutzung der
          Software Zaehlmarke.de zwischen {OPERATOR.legalName},{" "}
          {OPERATOR.businessName}, {OPERATOR.street}, {OPERATOR.city}{" "}
          (nachfolgend „Anbieter“) und dem Kunden. Abweichende Bedingungen des
          Kunden werden nicht Vertragsteil, es sei denn, der Anbieter stimmt
          ihnen schriftlich zu.
        </p>
        <p>
          Verbraucher ist jede natürliche Person, die den Vertrag zu Zwecken
          abschließt, die überwiegend weder ihrer gewerblichen noch ihrer
          selbständigen beruflichen Tätigkeit zugerechnet werden können.
        </p>
      </Section>

      <Section heading="2. Vertragsgegenstand">
        <p>
          Der Anbieter stellt eine Webanwendung bereit, die den Kunden bei der
          technischen Abwicklung der Textausschüttung der VG WORT unterstützt.
          Die Software bestellt Zählmarken über die Schnittstelle des Kunden,
          verwaltet sie, stellt Zählpixel bereit, prüft den Meldestatus und
          übermittelt Meldungen an die VG WORT.
        </p>
        <p>
          <strong>Ausdrücklich nicht geschuldet</strong> sind der Erfolg einer
          Meldung, die Aufnahme in eine Ausschüttung oder eine bestimmte Höhe
          der Ausschüttung. Darüber entscheidet allein die VG WORT. Der Anbieter
          steht in keiner Verbindung zur VG WORT.
        </p>
      </Section>

      <Section heading="3. Vertragsschluss">
        <p>
          Mit der Registrierung entsteht ein unentgeltliches Nutzungsverhältnis
          im Free-Tarif. Ein kostenpflichtiger Vertrag kommt zustande, wenn der
          Kunde einen bezahlten Tarif auswählt und den Bezahlvorgang bei unserem
          Zahlungsdienstleister Stripe abschließt. Der Anbieter bestätigt den
          Vertrag per E-Mail.
        </p>
      </Section>

      <Section heading="4. Mitwirkungspflichten des Kunden">
        <p>Der Kunde ist selbst dafür verantwortlich,</p>
        <Bullets
          items={[
            "Mitglied der VG WORT zu sein und über einen gültigen T.O.M.-Zugang zu verfügen,",
            "eine Zähldomain zu registrieren und einen API-Schlüssel zu erzeugen,",
            "Urheber der gemeldeten Texte zu sein oder Beteiligte korrekt anzugeben,",
            "die Zählpixel auf den gemeldeten Seiten tatsächlich auszuliefern,",
            "die Richtigkeit aller gemeldeten Angaben zu prüfen.",
          ]}
        />
        <p>
          Der Kunde meldet rechtlich über seinen eigenen VG-WORT-Zugang. Der
          Anbieter handelt insoweit als technischer Dienstleister.
        </p>
      </Section>

      <Section heading="5. Preise und Zahlung">
        <p>
          Es gelten die Preise des gewählten Tarifs. Alle Preise sind Endpreise
          und enthalten die gesetzliche Umsatzsteuer von derzeit{" "}
          {Math.round(VAT_RATE * 100)} %.
        </p>
        <Bullets
          items={[
            `${PLANS.free.name}: dauerhaft kostenlos`,
            `${PLANS.solo.name}: ${formatEuro(PLANS.solo.grossCents.year)} pro Jahr oder ${formatEuro(PLANS.solo.grossCents.month)} pro Monat`,
            `${PLANS.pro.name}: ${formatEuro(PLANS.pro.grossCents.year)} pro Jahr oder ${formatEuro(PLANS.pro.grossCents.month)} pro Monat`,
            `${PLANS.agency.name}: ${formatEuro(PLANS.agency.grossCents.year)} pro Jahr oder ${formatEuro(PLANS.agency.grossCents.month)} pro Monat`,
          ]}
        />
        <p>
          Die Zahlung ist im Voraus für die jeweilige Laufzeit fällig. Die
          Abwicklung übernimmt Stripe Payments Europe, Ltd. Rechnungen stehen im
          Kundenportal zum Abruf bereit.
        </p>
        <p>
          Bleibt eine Zahlung aus, kann der Anbieter den Zugang zu
          kostenpflichtigen Funktionen nach erfolgloser Mahnung sperren. Die
          Daten des Kunden bleiben erhalten.
        </p>
      </Section>

      <Section heading="6. Laufzeit und Kündigung">
        <p>
          Monatsabos laufen einen Monat, Jahresabos ein Jahr und verlängern sich
          jeweils um dieselbe Dauer, wenn sie nicht vorher gekündigt werden. Die
          Kündigung ist jederzeit zum Ende der laufenden Periode möglich.
        </p>
        <p>
          Die Kündigung ist über den{" "}
          <Link href="/kuendigen" className="text-teal-700 underline">
            Kündigungsbutton
          </Link>{" "}
          oder im Kundenportal möglich. Das Recht zur Kündigung aus wichtigem
          Grund bleibt unberührt.
        </p>
      </Section>

      <Section heading="7. Verfügbarkeit">
        <p>
          Der Anbieter bemüht sich um eine hohe Verfügbarkeit, schuldet aber
          keine bestimmte Verfügbarkeitsquote. Wartungsarbeiten und Störungen
          bei Vorleistern (Hosting, Datenbank, VG-WORT-Schnittstelle) können zu
          Unterbrechungen führen.
        </p>
        <p>
          Der tägliche Abgleich mit der VG WORT läuft automatisiert. Fällt er
          aus, holt der nächste Lauf die offenen Vorgänge nach. Der Kunde bleibt
          verpflichtet, Meldefristen selbst im Blick zu behalten.
        </p>
      </Section>

      <Section heading="8. Haftung">
        <p>
          Der Anbieter haftet unbeschränkt bei Vorsatz und grober Fahrlässigkeit
          sowie bei Verletzung von Leben, Körper und Gesundheit sowie nach dem
          Produkthaftungsgesetz.
        </p>
        <p>
          Bei leicht fahrlässiger Verletzung einer Pflicht, die für die
          Erreichung des Vertragszwecks wesentlich ist (Kardinalpflicht), ist
          die Haftung auf den vertragstypischen, vorhersehbaren Schaden
          begrenzt. Im Übrigen ist die Haftung für leichte Fahrlässigkeit
          ausgeschlossen.
        </p>
        <p>
          Der Anbieter haftet insbesondere nicht für entgangene
          Ausschüttungen, versäumte Meldefristen oder Entscheidungen der
          VG WORT.
        </p>
      </Section>

      <Section heading="9. Datenschutz und Datensicherheit">
        <p>
          Die Verarbeitung personenbezogener Daten ist in der{" "}
          <Link href="/datenschutz" className="text-teal-700 underline">
            Datenschutzerklärung
          </Link>{" "}
          beschrieben. VG-WORT-API-Schlüssel werden verschlüsselt gespeichert
          (AES-256-GCM) und nicht an den Browser ausgeliefert.
        </p>
        <p>
          Geschäftskunden schließen zusätzlich den{" "}
          <Link href="/avv" className="text-teal-700 underline">
            Auftragsverarbeitungsvertrag
          </Link>{" "}
          ab.
        </p>
      </Section>

      <Section heading="10. Änderungen dieser Bedingungen">
        <p>
          Der Anbieter kann diese Bedingungen ändern, wenn dies zur Anpassung an
          geänderte Rechtslage oder an Änderungen des Leistungsangebots nötig
          ist. Änderungen werden mindestens sechs Wochen vorher per E-Mail
          angekündigt. Widerspricht der Kunde nicht bis zum Wirksamwerden, gelten
          sie als angenommen. Auf diese Wirkung wird in der Ankündigung
          gesondert hingewiesen. Widerspricht der Kunde, kann jede Seite zum
          Wirksamkeitszeitpunkt kündigen.
        </p>
      </Section>

      <Section heading="11. Schlussbestimmungen">
        <p>
          Es gilt deutsches Recht unter Ausschluss des UN-Kaufrechts. Bei
          Verbrauchern gilt diese Rechtswahl nur, soweit dadurch der Schutz
          zwingender Vorschriften des Aufenthaltsstaats nicht entzogen wird.
        </p>
        <p>
          Ist der Kunde Kaufmann, juristische Person des öffentlichen Rechts
          oder öffentlich-rechtliches Sondervermögen, ist Gerichtsstand der Sitz
          des Anbieters.
        </p>
        {/*
          Kein Verweis auf die EU-Plattform zur Online-Streitbeilegung: Sie
          wurde zum 20.07.2025 eingestellt (VO (EU) 2024/3228). Ein verbliebener
          Hinweis darauf ist inzwischen selbst abmahnfähig.
        */}
        <p>
          Der Anbieter ist weder verpflichtet noch bereit, an einem
          Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle
          teilzunehmen.
        </p>
        <p>
          Sollte eine Bestimmung unwirksam sein, bleibt die Wirksamkeit der
          übrigen Bestimmungen unberührt.
        </p>
      </Section>
    </LegalPage>
  );
}
