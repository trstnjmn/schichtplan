# Benutzeranleitung – Schichtplan

Diese Anleitung richtet sich an **Benutzer ohne Admin-Rechte**. Du brauchst kein Firebase-Konto; du siehst den Plan nach Freigabe durch einen Administrator.

> Als *vorgesehen* markierte Funktionen (Räumungshelfer, Räumungsposition) sind in der aktuellen Version noch nicht umgesetzt.

> **Hauptordner:** Ein Hauptordner sieht dieselben Seiten wie du, hat aber zusätzlich Zugriff auf die Schichtplanung und darf dort Schichten zuweisen – siehe [`ANLEITUNG_HAUPTORDNER.md`](./ANLEITUNG_HAUPTORDNER.md).

---

## 1. Zugang

Öffne den Freigabe-Link, den du vom Hauptordner/Administrator erhalten hast, und gib bei Bedarf **Zugangscode der Instanz** und **Passwort** ein. Enter bestätigt die Eingabe. Das Login-Feld erkennt automatisch, ob du eine E-Mail-Adresse (Firebase-Konto, z. B. Hauptordner oder Admin) oder einen Zugangscode eingibst – du musst nichts auswählen.

> Der Schichtplan muss vom Admin unter **Einstellungen → App aktivieren** freigegeben sein. Andernfalls siehst du eine entsprechende Meldung.

---

## 2. Meine Schichten (Startseite)

Die Startseite (`/`) leitet dich auf **Meine Schichten** weiter.

### Eigene Person auswählen

Wähle oben über die Namensauswahl deinen Namen aus. Die Auswahl wird in deinem Browser gespeichert und ist beim nächsten Besuch wieder da.

### Was du siehst

- **Team, Sprachsektor und Funk** der ausgewählten Person
- **Räumungshelfer** *(vorgesehen)* – Qualifikation für Räumungspositionen; wird derzeit nicht angezeigt
- **Deine aktuelle Schicht** (grün hervorgehoben) und **deine nächste Schicht** (blau, wenn sie in höchstens 60 Minuten beginnt)
- **Deine Schichten**, nach Tagen gruppiert, mit Position, Uhrzeit und Details
- **Offene Schichten meines Teams** – Schichten, die noch besetzt werden können; melde dich dafür beim Hauptordner
- **Meine verfügbaren Zeiten** und **Informationen zu meinem Team** inklusive hinterlegter Links

### Symbole an den Schichten

| Symbol / Hinweis | Bedeutung |
|---|---|
| Sessel / **Dauerposition** | Lang andauernde Position (früher „Sitzplatz") |
| Headset / **Funk** | Funkposition |
| **Erste / Letzte Schicht** | Erste bzw. letzte Schicht dieser Position am Tag |
| **Keine Ablöse nötig** | Keine Übergabe erforderlich |
| **Offenes Ende** | Letzte Schicht des Tages – erst beenden, wenn du die Freigabe bekommst |
| **Parkausweis** | Parkausweis vorhanden (bei früher Ankunft vor dem Parkausweis-Limit) |

---

## 3. Menü und Übersichten

In der Navigation findest du **Meine Schichten**, **Schichtverlauf**, **Schichtplanung** und **Statistik**; das Menü enthält zusätzlich **Parkausweise**, **Mitarbeiter** und **Einstellungen**. Einige Ansichten sind Admins vorbehalten.

### Für alle Nutzer (bei Freigabe)

| Ansicht | Beschreibung |
|---|---|
| **Schichtverlauf** (`/uebersicht/zeitstrahl`) | Alle Positionen im zeitlichen Verlauf. Filter für Team, Sprache, Tag, Uhrzeit, offene Schichten und Dauerpositionen. Über die Browser-Druckfunktion kannst du die Ansicht ausdrucken oder als PDF speichern. |
| **Schichten** (`/uebersicht/schichten`) | Alle Positionen mit Tag, Uhrzeit und zugewiesener Person (oder „Offen"), filterbar nach Team, Sprache, Uhrzeit und Dauerpositionen. |
| **Statistik** (`/uebersicht/statistik`) | Kennzahlen zu Mitarbeitern, Positionen, Schichten und Verteilung. |
| **Räumungshelfer** (`/uebersicht/raeumungshelfer`, vorgesehen) | Soll Positionen mit Räumungsanforderung und zugewiesene Helfer zeigen; derzeit nicht verfügbar. |

### Nur für Admins

**Schichtplanung** (`/schichten`), **Mitarbeiter** (`/mitarbeiter`), **Einstellungen** (`/settings`), **Parkausweise** (`/uebersicht/parkausweise`) und die **Gesamtübersicht aller Mitarbeiter** (`/einsatzplan`).

---

## 4. Favoriten

In der Gesamtübersicht (`/einsatzplan`, nur für Admins) kannst du eine Person über das **Herz-Symbol** als Favorit markieren. Favoriten erscheinen oben in der Liste und werden im Browser gespeichert (`favoriteMitarbeiterIds`). Für Benutzer ohne Admin-Rechte ist die Gesamtübersicht derzeit nicht zugänglich; die Favoritenfunktion ist daher praktisch nur für Admins nutzbar.

---

## 5. Hinweise

- **Live-Daten:** Alle Änderungen werden sofort synchronisiert; du siehst aktuelle Zuweisungen ohne neu zu laden.
- **Filter:** Suche und Filter lassen sich über die Filterleiste kombinieren und mit **„Filter zurücksetzen"** leeren.
- **Keine Zuweisung möglich?** Melde dich bei deinem Hauptordner – die Admin-Anleitung beschreibt, wie Schichten vergeben werden.
- **Sprache wechseln:** Über das Sprach-Symbol oben rechts kannst du zwischen Deutsch, Englisch und Russisch umschalten.
- **Hilfe:** Das Fragezeichen oben rechts öffnet Hinweise zur jeweiligen Seite.
