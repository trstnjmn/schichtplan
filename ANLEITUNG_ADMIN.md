# Administrator-Anleitung – Schichtplan

Diese Anleitung richtet sich an **Administratoren** der Schichtplan-App. Als Admin hast du Zugriff auf alle Verwaltungsfunktionen deiner eigenen Instanz.

> **Mehrere Instanzen:** Jeder Admin hat seine eigenen Teams, Mitarbeiter und Positionen. Ein **Sysadmin** verwaltet unter `/sysadmin` alle Instanzen, legt neue an und verschickt Einladungen. Ein Admin-Konto entsteht ausschließlich über einen Einladungscode (`/admin-registrieren?code=...`). Mitarbeiter ohne Firebase-Konto melden sich mit dem Zugangscode der Instanz und dem von dir gesetzten Passwort an.

---

## 1. Login

Klicke oben rechts auf **Admin Login** und melde dich mit E-Mail und Passwort an. Die Zugangsdaten werden in Firebase Authentication verwaltet.

- **"Angemeldet bleiben"** – speichert die Session auch nach Schließen des Browsers.
- Nach dem Login siehst du zusätzliche Menüpunkte: **Positionen**, **Mitarbeiter**, **Einstellungen**.

---

## 2. Mitarbeiter verwalten (`/mitarbeiter`)

### Neuen Mitarbeiter anlegen

Klicke auf **"Neuen Mitarbeiter hinzufügen"**. Erfasse folgende Daten:

| Feld | Beschreibung |
|---|---|
| **Name** | Vor- und Nachname |
| **Team** | Auswahl des Teams (z. B. Blau, Rot, Gelb) |
| **Verfügbarkeit** | Pro Tag die Uhrzeit-Slots, an denen der Mitarbeiter eingesetzt werden kann (z. B. Mo 08:00–16:00). "Ganztägig" markiert den ganzen Tag als verfügbar. |
| **Sprachen** | Eine oder mehrere Sprachen, die der Mitarbeiter spricht |
| **Extraschicht** | Markiert den Mitarbeiter für Zusatzschichten |
| **Funk** | Besitzt Funkausbildung? |
| **Räumungshelfer** | Für Räumungspositionen qualifiziert? |
| **Ältester** | Ist Ältester? |
| **Details** | Interne Notizen (z. B. besondere Hinweise) |

### Mitarbeiter bearbeiten / löschen

- Klicke auf das **Bearbeiten-Symbol** (Stift) neben einem Mitarbeiter, um seine Daten zu ändern.
- Klicke auf das **Löschen-Symbol** (Mülleimer), um ihn zu entfernen. Beim Löschen werden auch alle Zuweisungen dieser Person in den Positionen entfernt.

### Filter

Du kannst die Mitarbeiterliste nach Team, Sprache, Name und Verfügbarkeit durchsuchen sowie nach Qualifikationen filtern.

---

## 3. Positionen & Schichten (`/schichten`)

Hier legst du Positionen (z. B. "Eingang Nord", "Parkplatz Ost") an und weist Mitarbeiter zu.

### Neue Position anlegen

Klicke auf **"Neue Position hinzufügen"**. Erfasse:

| Feld | Beschreibung |
|---|---|
| **Position** | Name der Position (z. B. "Infostand") |
| **Team** | Zu welchem Team gehört die Position |
| **Sprache** | Erforderliche Sprache für diese Position |
| **Tags / Schichten** | Wähle Wochentage und definiere pro Tag ein oder mehrere Zeitfenster (z. B. 09:00–13:00, 13:00–17:00) |
| **Funk** | Benötigt diese Position Funk-Qualifikation? |
| **Räumungsposition** | Ist dies eine Räumungsposition? |
| **Ältester** | Nur Älteste können zugewiesen werden? |
| **Sitzplatz** | Handelt es sich um eine Sitzplatz-Position? |
| **Wegweiser / Wegweiser URL** | Optionaler Hinweistext und Link |
| **Details** | Interne Notizen im Rich-Text-Format |

### Schichten zuweisen

1. Wähle in der Positionskarte pro Zeitfenster einen verfügbaren Mitarbeiter aus der Dropdown-Liste aus.
2. Die App zeigt nur Mitarbeiter an, die:
   - zum gleichen Team gehören (falls bei der Position gesetzt)
   - die erforderlichen Qualifikationen besitzen
   - zeitlich verfügbar sind
   - keine Überschneidungen mit anderen Zuweisungen haben
   - die erforderliche Sprache können (mit Warnhinweis bei Sprachkonflikt)
3. Bereits zugewiesene Mitarbeiter werden mit der Anzahl ihrer Schichten an dem Tag angezeigt.

### Zufallsverteilung

Klicke auf **"Zufallszuweisung"**, um offene Schichten automatisch und gleichmäßig an verfügbare Mitarbeiter zu verteilen. Du kannst einen Sprachfilter setzen, damit nur Mitarbeiter mit einer bestimmten Sprache berücksichtigt werden.

### Position bearbeiten / kopieren / löschen

- **Bearbeiten** (Stift) – Ändere die Positionseigenschaften. Bei relevanten Änderungen (Team, Qualifikation) werden betroffene Zuweisungen automatisch entfernt und gemeldet.
- **Kopieren** (Dokument) – Erstelle eine Kopie der Position (ohne Zuweisungen).
- **Löschen** (Mülleimer) – Entferne die Position unwiderruflich.
- **"Alle Mitarbeiter entfernen"** – Löscht alle Zuweisungen dieser Position auf einmal.

---

## 4. Einstellungen (`/settings`)

### App-Einstellungen

| Einstellung | Beschreibung |
|---|---|
| **App-Name** | Name der App, der im Header angezeigt wird |
| **Sprachen** | Verfügbare Sprachen für Mitarbeiter und Positionen |
| **Aktiv** | Nur wenn aktiv, sehen Benutzer den Schichtplan. Admins sehen ihn immer. |
| **Räumung aktiv** | Schaltet die Räumungshelfer-Funktion ein/aus |
| **Älteste aktiv** | Schaltet die Ältesten-Funktion ein/aus |
| **Parkausweis-Limit** | Uhrzeit, bis zu der Parkausweise gültig sind |

### Teams verwalten

Lege Teams an, vergebe eine Farbe und hinterlege Links (z. B. zu WhatsApp-Gruppen oder Infomaterial). Teams werden in allen Filtern und Ansichten verwendet.

### Import / Export

| Funktion | Beschreibung |
|---|---|
| **Positionen importieren (CSV)** | Lade mehrere Positionen auf einmal aus einer CSV-Datei hoch. |
| **Positionen exportieren (CSV)** | Lade alle Positionen als CSV herunter. |
| **Mitarbeiter importieren (CSV)** | Lade mehrere Mitarbeiter auf einmal aus einer CSV-Datei hoch. |
| **Mitarbeiter exportieren (CSV)** | Lade alle Mitarbeiter als CSV herunter. |

### Massenlöschungen

| Aktion | Beschreibung |
|---|---|
| **Alle Positionen löschen** | Entfernt alle Positionsdokumente unwiderruflich. Vorher exportieren! |
| **Alle Zuweisungen löschen** | Entfernt alle Mitarbeiter-Zuweisungen. Positionen bleiben erhalten. Optional: Sitzplätze behalten ihre Zuweisungen. |
| **Alle Mitarbeiter löschen** | Entfernt alle Mitarbeiter-Dokumente und leert alle Zuweisungen. Vorher exportieren! |

### Backup & Restore

- **Backup erstellen** – Lädt alle Daten (Mitarbeiter, Positionen, Teams, Einstellungen) als JSON-Datei herunter.
- **Wiederherstellen** – Lade eine Backup-Datei hoch, um alle Daten zu ersetzen. Die vorhandenen Daten werden überschrieben.

Nutze Backups regelmäßig, besonders vor Massenlöschungen.

---

## 5. Übersichtsseiten (Admin)

### Räumungshelfer (`/uebersicht/raeumungshelfer`)

Zeigt alle Positionen, die als Räumungsposition markiert sind, mit den zugewiesenen Mitarbeitern – nur sichtbar, wenn "Räumung aktiv" eingeschaltet ist.

### Sitzplätze (`/uebersicht/sitzplaetze`)

Listet alle Sitzplatz-Positionen mit den zugewiesenen Mitarbeitern auf. Kann als Tabelle heruntergeladen werden.

### Statistik (`/uebersicht/statistik`)

Zeigt Kennzahlen wie Anzahl Mitarbeiter pro Team, Anzahl Positionen, offene vs. besetzte Schichten, etc.

---

## 6. Tipps

- **Freigabe:** Vergiss nicht, die App in den Einstellungen zu **aktivieren**, damit Benutzer den Plan sehen können.
- **CSV-Vorlagen:** Exportiere zunächst eine leere Struktur, um das CSV-Format zu sehen, bevor du eigene Daten importierst.
- **Backup vor Änderungen:** Erstelle immer ein Backup, bevor du Massenlöschungen oder große Importe durchführst.
- **Favoriten:** Auch ohne Login können Benutzer Mitarbeiter als Favoriten markieren (gespeichert im Browser).
