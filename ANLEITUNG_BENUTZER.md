# Benutzeranleitung – Schichtplan

Du brauchst kein Konto; du siehst den Plan nach Freigabe durch einen Administrator.

> Als *vorgesehen* markierte Funktionen (Räumungshelfer, Räumungsposition) sind in der aktuellen Version noch nicht umgesetzt.

> **Hauptordner:** Ein Hauptordner sieht dieselben Seiten wie du, hat aber zusätzlich Zugriff auf die Schichtplanung und darf dort Schichten zuweisen – siehe [`ANLEITUNG_HAUPTORDNER.md`](./ANLEITUNG_HAUPTORDNER.md).

---

## 1. Zugang

Öffne den Freigabe-Link, den du vom Hauptordner/Administrator erhalten hast, und gib bei Bedarf **Zugangscode der Abteilung** und **Passwort** ein. Enter bestätigt die Eingabe. Das Login-Feld erkennt automatisch, ob du eine E-Mail-Adresse (Firebase-Konto, z. B. Hauptordner oder Admin) oder einen Zugangscode eingibst – du musst nichts auswählen.

> Der Schichtplan muss vom Admin unter **Einstellungen → App aktivieren** freigegeben sein. Andernfalls siehst du eine entsprechende Meldung.

---

## 2. Meine Schichten (Startseite)

Die Startseite leitet dich auf **Meine Schichten** weiter.

### Eigene Person auswählen

Wähle oben über die Namensauswahl deinen Namen aus. Die Auswahl wird in deinem Browser gespeichert und ist beim nächsten Besuch wieder da.

### Was du siehst

- **Team, Sprachsektor und Funk** der ausgewählten Person
- **Deine aktuelle Schicht** (grün hervorgehoben) und **deine nächste Schicht** (blau, wenn sie in höchstens 60 Minuten beginnt)
- **Deine Schichten**, nach Tagen gruppiert, mit Position, Uhrzeit und Details
- **Offene Schichten meines Teams** – Schichten, die noch besetzt werden können; melde dich dafür beim Hauptordner
- **Meine verfügbaren Zeiten** und **Informationen zu meinem Team** inklusive hinterlegter Links
- Ausklappbare **Info-Cards** mit Texten des Admins: eine für dein Team und eine („Information zu meiner Abteilung") für die gesamte Abteilung. Die Abteilungs-Card erscheint, wenn ein Info-Text oder externe Links hinterlegt sind; die externen Links stehen dort statt in Header und Seitenleiste.

### Symbole an den Schichten

| Symbol / Hinweis | Bedeutung |
|---|---|
| Sessel / **Dauerposition** | Lang andauernde Position (auch „Sitzplatz" genannt) |
| Headset / **Funk** | Funkposition |
| **Erste / Letzte Schicht** | Erste bzw. letzte Schicht dieser Position am Tag |
| **Keine Ablöse nötig** | Keine Übergabe erforderlich |
| **Offenes Ende** | Letzte Schicht des Tages – erst beenden, wenn du die Freigabe bekommst |
| **Parkausweis** | Parkausweis vorhanden (bei früher Ankunft vor dem Parkausweis-Limit) |

---

## 3. Menü und Übersichten

In der Navigation findest du **Meine Schichten**, **Schichtverlauf**, **Schichtplanung** und **Statistik**; das Menü enthält zusätzlich **Parkausweise**, **Mitarbeiter**, **Anleitungen** und **Einstellungen**. Einige Ansichten sind Admins vorbehalten.

Über **Anleitungen** (`/anleitung`) liest du diese und weitere Anleitungen als Tabs – je nach Rolle kommen **Hauptordner**, **Admin** oder **Sysadmin** hinzu.

### Für alle Nutzer (bei Freigabe)

| Ansicht | Beschreibung |
|---|---|
| **Schichtverlauf** | Alle Positionen im zeitlichen Verlauf. Über der Ansicht steht der **aktive Zeitraum** (falls vom Admin festgelegt), im Datumsformat der gewählten Sprache. Filter für Team, Sprache, Tag, Uhrzeit, offene Schichten und Dauerpositionen. Über die Browser-Druckfunktion kannst du die Ansicht ausdrucken oder als PDF speichern. |
| **Schichten** | Alle Positionen mit Tag, Uhrzeit und zugewiesener Person (oder „Offen"), filterbar nach Team, Sprache, Uhrzeit und Dauerpositionen. |
| **Statistik** | Kennzahlen zu Mitarbeitern, Positionen, Schichten und Verteilung. Der Personalbedarf je Team basiert auf dem von Admins festgelegten Wert „Offene Schichten je Mitarbeiter". |
| **Räumungshelfer** (vorgesehen) | Soll Positionen mit Räumungsanforderung und zugewiesene Helfer zeigen; derzeit nicht verfügbar. |

---

## 4. Favoriten

In **Schichtverlauf** kannst du deine Person über das **Stern-Symbol** als schnell finden. Durch das klicken auf "Meine Schichten" siehst du nur deine Schichten. Mit klick auf "Alle Schichten" siehst du alle Schichten deines Teams.

---

## 5. Hinweise

- **Live-Daten:** Alle Änderungen werden sofort synchronisiert; du siehst aktuelle Zuweisungen ohne neu zu laden.
- **Filter:** Suche und Filter lassen sich über die Filterleiste kombinieren und mit **„Filter zurücksetzen"** leeren.
- **Keine Zuweisung möglich?** Melde dich bei deinem Hauptordner – die Admin-Anleitung beschreibt, wie Schichten vergeben werden.
- **Sprache wechseln:** Über das Sprach-Symbol oben rechts kannst du zwischen Deutsch, Englisch und Russisch umschalten.
- **Design wechseln:** Das Sonnen-/Mond-Symbol oben rechts schaltet zwischen hellem und dunklem Design. Ohne eigene Wahl wird die Systemeinstellung verwendet; deine Wahl bleibt in diesem Browser gespeichert.
- **Tastatur:** Mit `Tab` wanderst du durch die Oberfläche, `Enter` öffnet Buttons und Schichtkarten, `Esc` schließt Menüs und Dialoge. Ein versteckter „Zum Inhalt springen"-Link erscheint beim ersten `Tab`.
- **Hilfe:** Das Fragezeichen oben rechts öffnet Hinweise zur jeweiligen Seite.
