# Hauptordner-Anleitung – Schichtplan

Diese Anleitung richtet sich an **Hauptordner**. Ein Hauptordner ist wie ein normaler Benutzer – siehst also **Meine Schichten**, **Schichtverlauf** und **Statistik** – erhält aber zusätzlich Zugriff auf die **Schichtplanung**. Dort darf er **ausschließlich Schichten zuweisen**. Er ist **kein Admin**.

> Die Rolle wird vom Sysadmin über einen Einladungscode vergeben (`/admin-registrieren?code=...`). Für alle Verwaltungsaufgaben (Mitarbeiter, Positionen, Einstellungen, Teams) bleibt der Admin zuständig: [`ANLEITUNG_ADMIN.md`](./ANLEITUNG_ADMIN.md).

---

## 1. Anmelden

Melde dich in der zentralen Login-Maske mit der **E-Mail-Adresse** und dem Passwort an, die du bei der Registrierung erhalten hast. Die Maske erkennt automatisch an der E-Mail, dass es sich um ein Firebase-Konto handelt – eine extra Auswahl ist nicht nötig. Enter bestätigt die Eingabe.

In der Navigation siehst du zusätzlich **Schichtplanung**, **Abteilung**, **Parkausweise** und **Mitarbeiter**. Über **Anleitungen** (`/anleitung`) kannst du diese und die Benutzeranleitung in Tabs lesen. Die Menüpunkte **Einstellungen** und **Systemverwaltung** sind für Hauptordner nicht verfügbar.

---

## 2. Was du darfst – und was nicht

| Bereich | Erlaubt |
|---|---|
| Schichten zuweisen | ✅ Ja |
| Zuweisung entfernen („Nicht zugewiesen") | ✅ Ja |
| **Automatisch zuweisen** | ✅ Ja |
| Filtern, suchen, zoomen, „Jetzt" anzeigen | ✅ Ja |
| Positionen anlegen, bearbeiten, kopieren, löschen | ❌ Nein |
| Mitarbeiter ansehen | ✅ Ja (read-only) |
| Mitarbeiter anlegen, bearbeiten, löschen | ❌ Nein |
| Abteilungs-Info, externe Links und Team-Info/Team-Links bearbeiten (`/abteilung`) | ✅ Ja |
| Teams anlegen/löschen/umbenennen oder Farbe ändern, Einstellungen, Import/Export, Backup | ❌ Nein |
| Parkausweise ansehen und Status (Abgegeben/Erhalten) ändern | ✅ Ja |
| Systemverwaltung, Migration | ❌ Nein |

Fehlende Schaltflächen („Neue Position hinzufügen", Stift, Dokument, Mülleimer) sind also **gewollt** – nicht kaputt.

---

## 3. Schichten zuweisen (`/schichten`)

1. Klicke auf ein Zeitfenster in der Positionskarte. Es öffnet sich ein Popover mit Suchfeld.
2. Suche einen Namen und wähle die Person aus. Mit **„Nicht zugewiesen"** entfernst du eine Zuweisung wieder.
3. Vorgeschlagen werden nur Mitarbeiter, die zum Team passen, die erforderlichen Qualifikationen (z. B. Funk) haben, zeitlich verfügbar sind und keine Überschneidung mit anderen Schichten haben. Bei Sprachkonflikten erscheint ein Warnhinweis – die Zuweisung ist aber möglich.

Mit **„Automatisch zuweisen"** kannst du offene Schichten gleichmäßig an verfügbare Mitarbeiter verteilen; optional mit Sprachfilter.

Über der Planung siehst du den **aktiven Zeitraum** aus den Einstellungen (lesend, im Datumsformat der gewählten Sprache).

### Filter und Ansicht

Die Filterleiste bietet Suche nach Position und Mitarbeiter, Team, Sprachsektor, Tag, Funk, Älteste, Dauerpositionen und offene Schichten. Mit den Steuerelementen kannst du den Zeitstrahl vergrößern/verkleinern und mit **„Jetzt"** zur aktuellen Uhrzeit springen.

---

## 4. Abteilung (`/abteilung`)

Über die Seitenleiste kommst du zur **Abteilung**. Dort darfst du die **Abteilungs-Info**, die **externe Links der Abteilung** sowie die **Info und Links der einzelnen Teams** bearbeiten (Änderungen werden sofort gespeichert). Das Anlegen/Löschen von Teams, Name und Farbe der Teams sowie alle weiteren Einstellungen bleiben dem Admin vorbehalten. Über die Schaltfläche **Zur Mitarbeiterverwaltung** gelangst du zur Mitarbeiterliste, die du ansehen, aber nicht bearbeiten kannst.

---

## 5. Hinweise

- Änderungen an Zuweisungen werden **sofort gespeichert** und für alle sichtbar.
- Wenn du eine Position ändern oder eine neue anlegen möchtest, wende dich an den Admin deiner Abteilung.
- Als *vorgesehen* markierte Funktionen (Räumungshelfer, Räumungsposition, Toggles „Räumung aktiv"/„Älteste aktiv") sind noch nicht implementiert.
- Weitere Dokumentation: [`README.md`](./README.md), [`ANLEITUNG_BENUTZER.md`](./ANLEITUNG_BENUTZER.md), [`ANLEITUNG_ADMIN.md`](./ANLEITUNG_ADMIN.md), [`ANLEITUNG_SYSADMIN.md`](./ANLEITUNG_SYSADMIN.md).


> **Anzeige & Tastatur:** Oben rechts schaltet das Sonnen-/Mond-Symbol zwischen hellem und dunklem Design (Auswahl wird im Browser gespeichert, sonst gilt die Systemeinstellung). Dialoge lassen sich mit Esc schließen; mit Tab und Enter ist die Oberfläche vollständig bedienbar.
