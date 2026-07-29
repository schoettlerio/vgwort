import type { Metadata } from "next";

import { LegalPage, Section } from "@/components/legal/LegalPage";
import { OPERATOR } from "@/lib/legal";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `Widerrufsbelehrung — ${SITE_NAME}`,
  description:
    "Widerrufsrecht für Verbraucher und Muster-Widerrufsformular für Zaehlmarke.de.",
};

export default function WiderrufPage() {
  return (
    <LegalPage title="Widerrufsbelehrung" updated="Juli 2026">
      <Section heading="Widerrufsrecht">
        <p>
          Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen
          diesen Vertrag zu widerrufen. Die Widerrufsfrist beträgt vierzehn Tage
          ab dem Tag des Vertragsabschlusses.
        </p>
        <p>
          Um Ihr Widerrufsrecht auszuüben, müssen Sie uns
        </p>
        <p className="rounded-lg bg-slate-50 p-4">
          {OPERATOR.legalName}
          <br />
          {OPERATOR.businessName}
          <br />
          {OPERATOR.street}
          <br />
          {OPERATOR.city}
          <br />
          E-Mail: {OPERATOR.email}
          <br />
          Telefon: {OPERATOR.phone}
        </p>
        <p>
          mittels einer eindeutigen Erklärung (zum Beispiel ein mit der Post
          versandter Brief oder eine E-Mail) über Ihren Entschluss, diesen
          Vertrag zu widerrufen, informieren. Sie können dafür das
          nachstehende Muster-Widerrufsformular verwenden, das jedoch nicht
          vorgeschrieben ist.
        </p>
        <p>
          Zur Wahrung der Widerrufsfrist reicht es aus, dass Sie die Mitteilung
          über die Ausübung des Widerrufsrechts vor Ablauf der Widerrufsfrist
          absenden.
        </p>
      </Section>

      <Section heading="Folgen des Widerrufs">
        <p>
          Wenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle Zahlungen,
          die wir von Ihnen erhalten haben, unverzüglich und spätestens binnen
          vierzehn Tagen ab dem Tag zurückzuzahlen, an dem die Mitteilung über
          Ihren Widerruf dieses Vertrags bei uns eingegangen ist. Für diese
          Rückzahlung verwenden wir dasselbe Zahlungsmittel, das Sie bei der
          ursprünglichen Transaktion eingesetzt haben, es sei denn, mit Ihnen
          wurde ausdrücklich etwas anderes vereinbart. In keinem Fall werden
          Ihnen wegen dieser Rückzahlung Entgelte berechnet.
        </p>
        <p>
          Haben Sie verlangt, dass die Dienstleistung während der Widerrufsfrist
          beginnen soll, so haben Sie uns einen angemessenen Betrag zu zahlen,
          der dem Anteil der bis zum Zeitpunkt Ihres Widerrufs bereits
          erbrachten Dienstleistungen im Vergleich zum Gesamtumfang der im
          Vertrag vorgesehenen Dienstleistungen entspricht.
        </p>
      </Section>

      <Section heading="Vorzeitiges Erlöschen des Widerrufsrechts">
        <p>
          Das Widerrufsrecht erlischt bei einem Vertrag über die Erbringung von
          Dienstleistungen, wenn wir die Dienstleistung vollständig erbracht
          haben und Sie vor Beginn der Ausführung ausdrücklich zugestimmt haben
          und gleichzeitig Ihre Kenntnis davon bestätigt haben, dass Sie Ihr
          Widerrufsrecht bei vollständiger Vertragserfüllung verlieren.
        </p>
        <p>
          Diese Zustimmung holen wir im Bezahlvorgang ausdrücklich ein. Ohne
          Ihre Zustimmung beginnen wir mit der kostenpflichtigen Leistung erst
          nach Ablauf der Widerrufsfrist.
        </p>
      </Section>

      <Section heading="Muster-Widerrufsformular">
        <p className="text-slate-500">
          Wenn Sie den Vertrag widerrufen wollen, füllen Sie bitte dieses
          Formular aus und senden Sie es zurück.
        </p>
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed whitespace-pre-line">
          {`An:
${OPERATOR.legalName}
${OPERATOR.businessName}
${OPERATOR.street}
${OPERATOR.city}
E-Mail: ${OPERATOR.email}

Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*)
abgeschlossenen Vertrag über die Erbringung der
folgenden Dienstleistung:

  ____________________________________________

Bestellt am (*) / erhalten am (*):  ______________

Name des/der Verbraucher(s):  ____________________

Anschrift des/der Verbraucher(s):

  ____________________________________________

Unterschrift (nur bei Mitteilung auf Papier):

  ____________________________________________

Datum:  ______________

(*) Unzutreffendes streichen.`}
        </div>
      </Section>
    </LegalPage>
  );
}
