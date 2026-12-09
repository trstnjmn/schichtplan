# Administrator-Anleitung – Schichtplan

Diese Anleitung richtet sich an **Administratoren** der Schichtplan-App. Als Admin verwaltest du die Daten deiner eigenen Abteilung: Mitarbeiter, Positionen, Teams und Einstellungen.

> **Mehrere Abteilungen:** Jeder Admin hat seine eigenen Teams, Mitarbeiter und Positionen. Ein **Sysadmin** verwaltet unter `/sysadmin` alle Abteilungen, legt neue an und verschickt Einladungen (siehe [Systemadministrator-Anleitung](./ANLEITUNG_SYSADMIN.md)). Ein Admin-Konto entsteht ausschließlich über einen Einladungscode (`/admin-registrieren?code=...`). Mitarbeiter ohne Firebase-Konto melden sich mit dem Zugangscode der Abteilung und dem von dir gesetzten Passwort an.

> **Hinweis zu vorgesehenen Funktionen:** Die als *vorgesehen* markierten Felder, Schalter und Ansichten (Räumungshelfer, Räumungsposition, „Räumung aktiv" / „Älteste aktiv") sind in der aktuellen Version noch nicht im Code umgesetzt.

---

## 1. Anmelden

Die Anmeldung läuft über die zentrale Login-Maske mit einem einzigen Formular: Gib deine **E-Mail-Adresse** und dein Passwort ein – die Maske erkennt automatisch, dass es sich um ein Firebase-Konto handelt. Benutzer ohne Firebase-Konto nutzen stattdessen den **Zugangscode** ihrer Abteilung. Enter bestätigt die Eingabe.

- **„Angemeldet bleiben"** speichert die Session auch nach Schließen des Browsers.
- Nach dem Login siehst du in der Navigation **Meine Schichten**, **Schichtverlauf**, **Schichtplanung** und **Statistik**. Über das Menü-Symbol (rechts in der Navigation) kommst du zusätzlich zu **Abteilung**, **Parkausweisen**, **Mitarbeitern**, **Anleitungen** (`/anleitung`) und **Einstellungen**. In **Anleitungen** findest du die Anleitungen für Benutzer, Hauptordner und Admin als Tabs; als Sysadmin kommt die Systemadministrator-Anleitung hinzu.
- Sysadmins sehen zusätzlich **Systemverwaltung**. Solange kein Tenant geöffnet ist, werden keine Abteilung-Navigationselemente angezeigt.

---

## 2. Abteilungen, Admins und Einladungen (Sysadmin)

Das Dashboard unter **`/sysadmin`** ist nur für Sysadmins erreichbar. Es zeigt alle Abteilungen mit Name, Status, Passwort-Schutz sowie Anzahl Mitarbeiter, Positionen, Teams und Admins.

| Aktion | Beschreibung |
|---|---|
| **Neue Abteilung anlegen** | Name eingeben; optional E-Mail des ersten Admins – dafür wird sofort ein Einladungslink erzeugt. |
| **Abteilung bearbeiten** | Name ändern, Abteilung aktivieren/deaktivieren, Mitarbeiter-Passwort setzen oder entfernen. |
| **Abteilung löschen** | Löscht die Abteilung unwiderruflich samt Mitarbeitern, Positionen, Teams, Einstellungen und Einladungen. |
| **Admin oder Hauptordner einladen** | Abteilung, **Rolle** (Admin oder Hauptordner) und E-Mail wählen; der Einladungslink wird einmalig angezeigt. |
| **Einladungen** | Zeigt ausstehende und verwendete Einladungen; ausstehende können widerrufen werden. |
| **Admins entfernen** | Entfernt die Rechte des Firebase-Kontos für diese Abteilung. |
| **Alte Daten migrieren** | `/migration` kopiert die Root-Collections `mitarbeiter`, `position`, `team` und `settings` in die gewählte Abteilung; das Passwort wird gehasht übernommen. |

Die eingeladene Person (Admin oder Hauptordner) öffnet `/admin-registrieren?code=<code>`, gibt E-Mail/Passwort ein (oder verknüpft ein bestehendes Konto) und wird anschließend zum Login geschickt. Ein Einladungscode kann nur einmal verwendet werden.

**Rollen:** `sysadmin` (alle Abteilungen), `admin` (genau eine Abteilung, volle Verwaltung), `hauptordner` (wie Benutzer, darf in der Schichtplanung nur Schichten zuweisen – siehe [Hauptordner-Anleitung](./ANLEITUNG_HAUPTORDNER.md)), `member` (Leser mit Firebase-Konto).

---

## 3. Mitarbeiter verwalten (`/mitarbeiter`)

### Neuen Mitarbeiter anlegen

Klicke auf **„Neuen Mitarbeiter hinzufügen"**. Folgende Felder stehen zur Verfügung:

| Feld | Beschreibung |
|---|---|
| **Name** | Vor- und Nachname |
| **Team** | Auswahl des Teams (z. B. Blau, Rot, Gelb) |
| **Verfügbarkeit** | Über **„Tag hinzufügen ..."** pro Wochentag ein oder mehrere Zeitfenster (z. B. 08:00–16:00) erfassen. Der Wert `ganztägig` kommt nur im TSV-Import/-Export vor. |
| **Sprachen** | Eine oder mehrere Sprachen, die der Mitarbeiter spricht |
| **Extraschicht** | Markiert den Mitarbeiter für Zusatzschichten |
| **Funkposition** | Besitzt Funkausbildung? |
| **Ältester** | Ist Ältester? |
| **Räumungshelfer** *(vorgesehen)* | Für Räumungspositionen qualifiziert? Noch nicht im Formular vorhanden. |
| **Details** | Interne Notizen (z. B. besondere Hinweise) |

### Bearbeiten, löschen, filtern

- Der Stift öffnet die Bearbeitung. Wenn sich die Verfügbarkeit ändert, werden betroffene Zuweisungen automatisch entfernt und gemeldet.
- Der Mülleimer löscht den Mitarbeiter; alle seine Zuweisungen werden ebenfalls entfernt.
- Die Liste lässt sich nach Name, Team, Sprache, Funk, Ältesten-Status und Verfügbarkeit filtern und als Karten oder Tabelle anzeigen.

---

## 4. Schichtplanung (`/schichten`)

Über der Planung wird der **aktive Zeitraum** aus den Einstellungen angezeigt (im Datumsformat der gewählten Sprache). Geändert wird er weiterhin unter **Einstellungen → Aktiver Zeitraum**.

### Neue Position anlegen

Klicke auf **„Neue Position hinzufügen"**:

| Feld | Beschreibung |
|---|---|
| **Position Name** | Name der Position (z. B. „Infostand") |
| **Team** | Zu welchem Team gehört die Position |
| **Sprachsektor** | Erforderliche Sprache für diese Position |
| **Tage & Zeitfenster** | Über **„Tag hinzufügen ..."** Wochentage und pro Tag ein oder mehrere Zeitfenster (z. B. 09:00–13:00, 13:00–17:00) festlegen |
| **Funk** | Benötigt diese Position Funk-Qualifikation? |
| **Ältestenposition** | Nur Älteste können zugewiesen werden? |
| **Räumungsposition** *(vorgesehen)* | Markiert eine Position mit Räumungsanforderung. Noch nicht vorhanden. |
| **Dauerposition** | Markiert eine lang andauernde Position (früher „Sitzplatz") |
| **Offenes Ende** | Letzte Schicht des Tages ohne feste Ablöse |
| **Wegweiser / Wegweiser-URL** | Optionaler Hinweistext und Link |
| **Details** | Interne Notizen im Rich-Text-Format |

### Schichten zuweisen

1. Klicke auf ein Zeitfenster in der Positionskarte. Es öffnet sich ein Popover mit Suchfeld.
2. Suche einen Namen und wähle die Person aus. „**Nicht zugewiesen**" entfernt die Zuweisung wieder.
3. Vorgeschlagen werden nur Mitarbeiter, die zum Team passen, die erforderlichen Qualifikationen haben, zeitlich verfügbar sind und keine Überschneidungen haben. Bei Sprachkonflikten erscheint ein Warnhinweis.

### Automatische Zuweisung

**„Automatisch zuweisen"** verteilt offene Schichten gleichmäßig an verfügbare Mitarbeiter. Optional kann ein Sprachfilter gesetzt werden.

### Position bearbeiten, kopieren, löschen

- **Bearbeiten** (Stift): Ändert die Positionseigenschaften. Bei relevanten Änderungen (Team, Qualifikation) werden betroffene Zuweisungen automatisch entfernt und gemeldet.
- **Kopieren** (Dokument): Erstellt eine Kopie ohne Zuweisungen.
- **Löschen** (Mülleimer): Entfernt die Position unwiderruflich.
- Zum Entfernen **aller** Zuweisungen nutze **Einstellungen → Alle Zuweisungen löschen**.

---

## 5. Einstellungen (`/settings`)

Die Seite **Abteilung** (`/abteilung`, in der Seitenleiste) bündelt die Team-Verwaltung, die Abteilungs-Info und die externen Links und verlinkt zur Mitarbeiterverwaltung. Die externen Links erscheinen nicht mehr in Header/Seitenleiste, sondern in der Card „Information zu meiner Abteilung" auf **Meine Schichten**. Hauptordner dürfen auf `/abteilung` die Abteilungs-Info, die externen Links sowie Info und Links der Teams bearbeiten; du als Admin hast vollen Zugriff.

### App-Einstellungen

| Einstellung | Beschreibung |
|---|---|
| **App Name** | Name der App, der in der Navigation und auf dem Startbildschirm angezeigt wird |
| **App aktivieren** | Für alle Benutzer sichtbar; Admins sehen den Plan immer |
| **Parkausweis-Limit:** | Mitarbeiter mit Parkausweis, die vor dieser Uhrzeit eintreffen, erhalten einen Parkausweis |
| **Personalbedarf (Statistik)** | Offene Schichten je benötigtem Mitarbeiter (Standard 3). Die Statistik teilt die offenen Schichten eines Teams durch diesen Wert und rundet auf. |
| **Zugangs-Passwort** | Passwort für Benutzer ohne Firebase-Konto; es wird nur als Hash gespeichert |
| **Freigabe-Link** | Link mit Zugangscode (und ggf. Passwort), der Benutzer direkt anmeldet |
| **Aktiver Zeitraum** / **Aktive Tage** | Nur innerhalb dieses Zeitraums bzw. an diesen Tagen werden aktive Schichten farbig hervorgehoben und der Plan angezeigt |
| **Sprachen** | Verfügbare Sprachen für Mitarbeiter und Positionen (auch in Filtern und bei der Zuweisung) |
| **Links** | Externe Links, die in der Navigation für alle Nutzer erscheinen |
| **Info** | Richtext-Text für die gesamte Abteilung; erscheint auf `/meine-schichten` in der ausklappbaren Card „Information zu meiner Abteilung" (zusammen mit den externen Links), wenn Text oder Links hinterlegt sind |
| **Räumung aktiv** *(vorgesehen)* | Schaltet die Räumungshelfer-Funktion ein/aus. Derzeit nicht implementiert. |
| **Älteste aktiv** *(vorgesehen)* | Schaltet die Ältesten-Funktion ein/aus. Derzeit nicht implementiert. |

### Teams verwalten

Lege Teams an, vergebe eine Farbe, hinterlege Links (z. B. zu Gruppen oder Infomaterial) und verfasse im Feld **Info** einen Richtext-Text. Die Team-Info erscheint auf `/meine-schichten` unter „Informationen zu meinem Team" als ausklappbare Card – nur für das Team der ausgewählten Person und nur wenn Text hinterlegt ist. Teams werden in allen Filtern und Ansichten verwendet.

### Import / Export (TSV)

Die Dateien sind **tabgetrennt** (`.tsv`; `.csv` wird akzeptiert, aber mit Tab geparst).

| Funktion | Beschreibung |
|---|---|
| **Mitarbeiter per TSV importieren** | Mehrere Mitarbeiter auf einmal hochladen |
| **Mitarbeiter exportieren** | Alle Mitarbeiter als TSV herunterladen |
| **Positionen per TSV importieren** | Mehrere Positionen auf einmal hochladen |
| **Positionen exportieren** | Alle Positionen als TSV herunterladen |

### Massenlöschungen

| Aktion | Beschreibung |
|---|---|
| **Alle Positionen löschen** | Entfernt alle Positionsdokumente unwiderruflich. Vorher exportieren! |
| **Alle Zuweisungen löschen** | Entfernt alle Mitarbeiter-Zuweisungen; Positionen und Mitarbeiter bleiben. Optional: **Dauerpositionen behalten ihre Zuweisungen**. |
| **Alle Mitarbeiter löschen** | Entfernt alle Mitarbeiter und leert alle Zuweisungen. Vorher exportieren! |

### Backup & Restore

- **Backup erstellen** lädt alle Daten (Mitarbeiter, Positionen, Teams, Einstellungen) als JSON herunter.
- **Wiederherstellen** ersetzt alle vorhandenen Daten durch den Inhalt der Backup-Datei.

Nutze Backups regelmäßig, besonders vor Massenlöschungen und großen Importen.

---

## 6. Übersichten

| Ansicht | Beschreibung |
|---|---|
| **Schichtverlauf** (`/uebersicht/zeitstrahl`) | Zeitlicher Verlauf aller Positionen; filterbar nach Team, Sprache, Tag und Dauerpositionen; Druck über den Browser. |
| **Schichten** (`/uebersicht/schichten`) | Alle Positionen mit Zuweisungen, filterbar nach Team, Sprache, Uhrzeit, offenen Schichten und Dauerpositionen. |
| **Statistik** (`/uebersicht/statistik`) | Kennzahlen wie Mitarbeiter pro Team, Positionen, offene/besetzte Schichten, Doppelschichten. Der angezeigte Mitarbeiterbedarf nutzt den Wert aus **Einstellungen → Personalbedarf (Statistik)**. |
| **Dauerpositionen** | Kein eigener Menüpunkt; Filter „Dauerpositionen" in `/schichten` und `/uebersicht/schichten`. |
| **Räumungshelfer** (`/uebersicht/raeumungshelfer`, vorgesehen) | Soll alle Positionen mit Räumungsanforderung und die zugewiesenen Helfer zeigen. Route und Feature existieren derzeit nicht. |
| **Parkausweise** (`/uebersicht/parkausweise`) | Nur für Admins; Liste der ausgegebenen Parkausweise, paginiert mit 30 Einträgen pro Seite. Der Tabelle-Download exportiert weiterhin alle gefilterten Einträge. |
| **Gesamtübersicht** (`/einsatzplan`) | Nur für Admins; zeigt alle Mitarbeiter mit Zuweisungen und erlaubt Favoriten-Markierungen. |

---

## 7. Tipps

- **Freigabe:** Aktiviere die App in den Einstellungen (**App aktivieren**), damit Benutzer den Plan sehen können. Admins sehen ihn immer.
- **TSV-Vorlagen:** Exportiere zuerst die leere Struktur, um das Format zu sehen, bevor du eigene Daten importierst.
- **Backup vor Änderungen:** Erstelle immer ein Backup, bevor du Massenlöschungen oder große Importe durchführst.
- **Freigabe-Link:** Wer ihn öffnet, wird direkt angemeldet. Wenn ein Passwort im Link steht, ist er wie ein Passwort zu behandeln.
- **Enter-Taste:** Im zentralen Anmelde-Dialog bestätigt Enter Zugangscode/Passwort bzw. E-Mail/Passwort.


> **Anzeige & Tastatur:** Oben rechts schaltet das Sonnen-/Mond-Symbol zwischen hellem und dunklem Design (Auswahl wird im Browser gespeichert, sonst gilt die Systemeinstellung). Dialoge lassen sich mit Esc schließen; mit Tab und Enter ist die Oberfläche vollständig bedienbar.
