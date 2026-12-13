# Livegang: Schritt für Schritt

Diese Anleitung bringt Zaehlmarke.de von „läuft auf meinem Rechner" zu „läuft im
Internet und nimmt Geld ein". Arbeite sie von oben nach unten ab.

**Was du an Vorwissen brauchst: nichts.** Jeder Schritt sagt dir, wo du klickst,
was du einträgst und woran du merkst, dass es geklappt hat.

Wenn irgendwo etwas nicht so aussieht wie beschrieben: nicht raten, sondern
nachfragen. Die Anbieter ändern ihre Oberflächen gelegentlich.

---

## Die vier Dienste, um die es geht

| Dienst | Wofür | Kosten |
|---|---|---|
| **Neon** | Die Datenbank. Speichert Nutzer, Texte, Zählmarken. | Kostenlos zum Start |
| **Resend** | Verschickt E-Mails (Bestätigung, Passwort vergessen). | Kostenlos bis 3.000 Mails/Monat |
| **Stripe** | Wickelt die Zahlungen ab und schreibt die Rechnungen. | Ca. 1,5 % + 0,25 € pro Zahlung |
| **Vercel** | Der Server, auf dem die Seite läuft. | Kostenlos zum Start |

Neon ist schon eingerichtet und läuft. Die anderen drei fehlen noch.

---

## Schritt 1: Secrets erneuern (5 Minuten)

**Warum:** Deine drei Sicherheitsschlüssel standen versehentlich in einer Datei,
die für die Veröffentlichung vorgesehen ist. Passiert ist nichts, aber tauschen
kostet dich jetzt nichts, weil die Datenbank noch leer ist.

**Was zu tun ist:** Sag mir Bescheid, ich mache es. Es ist ein Befehl, und ich
trage die neuen Werte direkt in `.env.local` ein.

**Fertig, wenn:** `npm run env:check` weiterhin „Alle Pflicht-Variablen gesetzt"
meldet.

---

## Schritt 2: E-Mail zum Laufen bringen (20 Minuten + bis zu 1 Stunde Wartezeit)

**Warum das zuerst kommt:** Ohne E-Mail kann sich niemand registrieren. Neue
Nutzer bekommen keine Bestätigungsmail, können ihre Adresse nicht bestätigen und
sich deshalb nicht anmelden. Das Produkt ist ohne diesen Schritt unbenutzbar.

**Das Problem gerade:** Die App verschickt Mails als Absender
`noreply@zaehlmarke.de`. Resend erlaubt das erst, wenn du beweist, dass dir die
Domain gehört. Dieser Beweis läuft über Einträge im Domain-Namenssystem (DNS).

### 2.1 Bei Resend anmelden

Gehe auf **https://resend.com/domains**

Du hast dort schon ein Konto, denn dein API-Schlüssel steckt bereits auf diesem
Rechner in den Windows-Umgebungsvariablen.

### 2.2 Domain hinzufügen

1. Klicke auf **„Add Domain"**
2. Trage ein: `zaehlmarke.de`
3. Region: **EU (Ireland)** wählen, dann bleiben die Daten in Europa
4. Auf **„Add"** klicken

### 2.3 Die DNS-Einträge übernehmen

Resend zeigt dir jetzt eine Tabelle mit drei bis vier Zeilen. Sie sieht ungefähr
so aus:

| Type | Name | Value |
|---|---|---|
| TXT | `send` | `v=spf1 include:amazonses.com ~all` |
| TXT | `resend._domainkey` | `p=MIGfMA0GCSq...` (sehr lang) |
| MX | `send` | `feedback-smtp.eu-west-1.amazonses.com` |

**Diese Werte musst du bei dem Anbieter eintragen, bei dem du zaehlmarke.de
gekauft hast.** Das ist nicht Resend, sondern dein Domain-Anbieter.

Die Domain zeigt aktuell auf die IP `85.13.154.65`. Falls du nicht mehr weißt,
wo du sie registriert hast: Diese IP gehört zu einem deutschen Hoster. Schau in
deinen E-Mails nach einer Rechnung, oder gib die Domain auf
**https://www.denic.de/webwhois/** ein, dort steht der zuständige Anbieter.

Bei den meisten Anbietern findest du das unter **Domains → zaehlmarke.de →
DNS-Einstellungen** oder **Nameserver-Einträge**.

Für jede Zeile aus der Resend-Tabelle legst du dort einen neuen Eintrag an und
kopierst Typ, Name und Wert **exakt** so, wie Resend sie anzeigt.

> **Stolperfalle:** Manche Anbieter hängen die Domain automatisch an. Wenn du
> `send` einträgst und der Anbieter daraus `send.zaehlmarke.de` macht, ist das
> richtig. Wenn du `send.zaehlmarke.de` einträgst und daraus
> `send.zaehlmarke.de.zaehlmarke.de` wird, ist es falsch.

### 2.4 Prüfen lassen

Zurück bei Resend auf **„Verify DNS Records"** klicken.

Es kann bis zu einer Stunde dauern, bis die Einträge weltweit bekannt sind.
Wenn zuerst nichts passiert: warten und später nochmal klicken.

**Fertig, wenn:** Bei Resend steht neben der Domain ein grünes **„Verified"**.

### 2.5 Falls du schneller starten willst

Hast du `schoettler.io` bei Resend schon verifiziert, können wir vorübergehend
von dort senden. Sag mir Bescheid, dann stelle ich den Absender um. Für den
richtigen Start solltest du trotzdem `zaehlmarke.de` verifizieren, weil ein
fremder Absender bei Kunden unseriös wirkt.

---

## Schritt 3: Stripe einrichten (20 Minuten)

**Warum:** Ohne Stripe kann niemand bezahlen. Die Tarife werden zwar angezeigt,
der Kaufen-Knopf ist aber ausgegraut.

**Gute Nachricht:** Den fehleranfälligsten Teil übernehme ich. Die sechs Preise
lege ich per Skript an, damit die Steuereinstellung garantiert stimmt. Von Hand
wird genau die gern falsch gesetzt, und dann bucht Stripe einen anderen Betrag
ab, als auf deiner Preisseite steht.

### 3.1 Konto anlegen oder anmelden

Gehe auf **https://dashboard.stripe.com/register**

Trage deine Geschäftsdaten ein:

```
Michael Schöttler
schoettler.io | kreatives digitales Marketing
Straße der Jungen Pioniere 70
16767 Leegebruch
USt-IdNr. DE434468232
```

### 3.2 Wichtig: im Testmodus bleiben

Oben rechts im Stripe-Dashboard gibt es einen Schalter **„Test mode"**. Der muss
**an** sein. Im Testmodus kannst du alles ausprobieren, ohne dass echtes Geld
fließt. Auf Live stellen wir erst ganz am Ende um.

### 3.3 Den Testschlüssel holen

Gehe auf **https://dashboard.stripe.com/test/apikeys**

Dort stehen zwei Schlüssel. Du brauchst den **„Secret key"**, er beginnt mit
`sk_test_`. Klicke auf **„Reveal test key"** und kopiere ihn.

### 3.4 Schlüssel eintragen

Öffne die Datei `.env.local` im Projektordner mit einem Texteditor.
Suche die Zeile:

```
STRIPE_SECRET_KEY=
```

und schreibe deinen Schlüssel dahinter:

```
STRIPE_SECRET_KEY=sk_test_51ABC...
```

Speichern.

> **Warum du das selbst machst:** Ein Zahlungsschlüssel gehört in niemandes Hände
> außer deine. Ich fasse ihn bewusst nicht an.

### 3.5 Sag mir Bescheid

Dann lege ich die sechs Preise an (Solo, Pro und Agentur, jeweils monatlich und
jährlich), trage die Preis-IDs in `.env.local` ein und prüfe das Ergebnis.

### 3.6 AGB-Adresse bei Stripe hinterlegen

Gehe auf **https://dashboard.stripe.com/settings/public**

Trage unter **„Terms of service URL"** ein:

```
https://zaehlmarke.de/agb
```

**Warum das nötig ist:** Im Bezahlvorgang muss der Kunde bestätigen, dass der
Dienst sofort starten darf. Ohne diese Bestätigung dürftest du erst nach 14 Tagen
Widerrufsfrist mit der Leistung beginnen. Ohne hinterlegte AGB-Adresse zeigt
Stripe die Bestätigung nicht an.

### 3.7 Stripe Tax aktivieren

Gehe auf **https://dashboard.stripe.com/settings/tax**

Aktiviere Stripe Tax und trage Deutschland als Standort ein. Damit weist Stripe
die 19 % Umsatzsteuer korrekt aus und Geschäftskunden können ihre USt-IdNr.
angeben.

**Fertig, wenn:** In `.env.local` alle acht `STRIPE_`-Zeilen ausgefüllt sind.
`npm run env:check` zeigt dir das.

---

## Schritt 4: Ins Internet stellen (30 Minuten)

**Warum:** Bisher läuft die Seite nur auf deinem Rechner. Vercel ist der Server,
der sie öffentlich erreichbar macht.

Die Vercel-CLI ist auf diesem Rechner bereits als `schoettlerio` angemeldet, das
spart uns die Anmeldung.

### 4.1 Projekt anlegen

Sag mir Bescheid, ich lege das Projekt per Befehl an. Es entsteht zunächst eine
Adresse wie `zaehlmarke-xyz.vercel.app`. Deine echte Domain kommt in Schritt 5.

### 4.2 Die Umgebungsvariablen eintragen

**Das ist der Teil, den du selbst machen musst.** Es geht um Passwörter und
Schlüssel, die ich bewusst nicht anfasse.

Gehe auf **https://vercel.com/dashboard**, klicke auf das Projekt, dann auf
**Settings → Environment Variables**.

Öffne parallel die Datei `.env.local` in einem Texteditor. Für **jede** Zeile
darin, die nicht mit `#` beginnt und einen Wert hat:

1. Bei Vercel auf **„Add Another"** klicken
2. Links den Namen eintragen (z. B. `DATABASE_URL`)
3. Rechts den Wert einfügen
4. Bei **Environment** alle drei Haken setzen: Production, Preview, Development

Zwei Werte sind für die Produktion **anders** als lokal:

| Name | Lokal | Bei Vercel |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | `https://zaehlmarke.de` |
| `AUTH_URL` | `http://localhost:3000` | `https://zaehlmarke.de` |

Alle anderen Werte übernimmst du unverändert.

> **Wichtig zum `ENCRYPTION_KEY`:** Der muss bei Vercel exakt derselbe sein wie
> lokal. Mit ihm werden die VG-WORT-Schlüssel deiner Kunden ver- und
> entschlüsselt. Ein anderer Wert macht sie unlesbar.

### 4.3 Veröffentlichen

Sag mir Bescheid, ich starte die Veröffentlichung und prüfe danach, ob alle
Seiten laden.

**Fertig, wenn:** Deine `.vercel.app`-Adresse im Browser die Startseite zeigt.

---

## Schritt 5: Deine Domain verbinden (15 Minuten + Wartezeit)

### 5.1 Bei Vercel eintragen

Im Vercel-Projekt auf **Settings → Domains**, dort `zaehlmarke.de` eintragen und
auf **„Add"** klicken.

### 5.2 Beim Domain-Anbieter umstellen

Vercel zeigt dir jetzt, was du eintragen musst, meist:

| Type | Name | Value |
|---|---|---|
| A | `@` | `76.76.21.21` |
| CNAME | `www` | `cname.vercel-dns.com` |

Das trägst du beim selben Anbieter ein wie die Resend-Einträge aus Schritt 2.

> **Achtung:** Die Domain zeigt aktuell auf `85.13.154.65`. Dieser bestehende
> A-Eintrag muss **ersetzt** werden, nicht ergänzt. Falls dort noch eine alte
> Seite von dir liegt, ist sie danach nicht mehr erreichbar.

**Fertig, wenn:** `https://zaehlmarke.de` deine Startseite zeigt und das
Schloss-Symbol im Browser erscheint. Das Sicherheitszertifikat richtet Vercel
automatisch ein, das kann einige Minuten dauern.

---

## Schritt 6: Stripe-Webhook einrichten (10 Minuten)

**Warum:** Wenn ein Kunde bezahlt, muss Stripe uns das mitteilen, damit der Tarif
freigeschaltet wird. Dieser Rückkanal heißt Webhook. Ohne ihn zahlt der Kunde und
bekommt nichts.

Das geht erst jetzt, weil Stripe eine öffentlich erreichbare Adresse braucht.

1. Gehe auf **https://dashboard.stripe.com/test/webhooks**
2. Auf **„Add endpoint"** klicken
3. Bei **Endpoint URL** eintragen: `https://zaehlmarke.de/api/billing/webhook`
4. Bei **Select events** diese acht auswählen:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `customer.subscription.paused`
   - `customer.subscription.resumed`
   - `invoice.paid`
   - `invoice.payment_failed`
5. Auf **„Add endpoint"** klicken
6. Auf der nächsten Seite bei **„Signing secret"** auf **„Reveal"** klicken und
   den Wert kopieren, er beginnt mit `whsec_`
7. Diesen Wert bei Vercel als `STRIPE_WEBHOOK_SECRET` eintragen (wie in
   Schritt 4.2) und auch in deine lokale `.env.local`

**Fertig, wenn:** Bei Stripe unter dem Endpunkt Ereignisse mit grünem Haken
auftauchen, sobald du einen Testkauf machst.

---

## Schritt 7: Testkauf machen (10 Minuten)

1. Öffne `https://zaehlmarke.de/register` und lege dir ein Konto an
2. Bestätige die E-Mail (die sollte jetzt ankommen)
3. Gehe auf **Tarif** und wähle **Solo, jährlich**
4. Im Stripe-Bezahlfenster diese Testkarte verwenden:
   ```
   Kartennummer: 4242 4242 4242 4242
   Ablaufdatum:  ein beliebiges Datum in der Zukunft
   Prüfziffer:   beliebige 3 Ziffern
   ```
5. Bezahlen

**Fertig, wenn:** Nach ein paar Sekunden steht auf der Tarif-Seite **Solo** statt
Free, und die Grenze liegt bei 50 Texten statt 10.

Klappt das nicht, sag mir Bescheid. Ich schaue mir die Webhook-Protokolle an.

---

## Schritt 8: VG WORT testen (20 Minuten)

**Das ist der wichtigste Test überhaupt.** Die gesamte Anbindung an die VG WORT
ist nach deren Dokumentation gebaut, hat aber noch nie mit dem echten System
gesprochen. Ob sie funktioniert, weiß erst dieser Test.

1. Gehe auf `https://zaehlmarke.de/dashboard/sites/new`
2. Trage deine echten Daten ein:
   - Name des Projekts
   - Adresse deiner Website
   - Deine Zähldomain aus dem T.O.M.-Portal (Format `123456.met.vgwort.de`)
   - Deinen VG-WORT-API-Schlüssel
3. Speichern
4. Auf der Site-Seite auf **„Verbindung testen"** klicken

**Fertig, wenn:** Dort steht „Verbindung zu T.O.M. erfolgreich."

Danach:

5. Auf **„50 Marken bestellen"** klicken
6. Einen echten Text anlegen, mindestens 1.800 Zeichen
7. Den angezeigten Embed-Code auf der entsprechenden Seite deiner Website
   einbauen

> **Die Site bleibt im Dry-Run.** Das heißt: Der Status wird täglich geprüft,
> aber es wird nichts an die VG WORT gemeldet. Genau so soll es sein, bis du
> sicher bist.

Sag mir Bescheid, ich löse dann einen Testlauf aus und zeige dir, was passieren
würde.

---

## Schritt 9: Scharf schalten

Erst wenn alles davor funktioniert hat:

- [ ] Rechtstexte von einer Anwältin oder einem Anwalt prüfen lassen
      (AGB, Widerruf, AVV, Datenschutz). Danach sage ich dir, welche eine Zeile
      im Code du umstellst.
- [ ] Bei Stripe von Test auf Live umstellen und die Live-Schlüssel bei Vercel
      eintragen. Die Preise musst du im Live-Modus erneut anlegen, sag mir
      Bescheid, ich mache das wieder per Skript.
- [ ] Den Webhook aus Schritt 6 auch im Live-Modus einrichten.
- [ ] Bei der Site im Dashboard den Dry-Run ausschalten.

---

## Was ich für dich mache und was nicht

**Ich mache:** Alles im Code, das Anlegen der Stripe-Preise per Skript, das
Veröffentlichen bei Vercel, alle Prüfungen und die Fehlersuche.

**Du machst:** Alles, wo ein Passwort oder ein geheimer Schlüssel eingetippt
wird. Also die Anmeldungen bei Resend, Stripe und deinem Domain-Anbieter, und
das Eintragen der Werte bei Vercel.

Das ist kein Formalismus. Deine Zahlungs- und Verschlüsselungsschlüssel gehören
in niemandes Hände außer deine.

---

## Wenn du nicht weiterkommst

Sag mir, bei welcher Nummer du stehst und was auf dem Bildschirm steht.
Am besten wörtlich abgetippt oder als Bildschirmfoto.
