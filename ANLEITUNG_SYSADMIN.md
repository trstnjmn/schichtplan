# Systemadministrator-Anleitung – Schichtplan

Diese Anleitung richtet sich an **Systemadministratoren (Sysadmins)**. Ein Sysadmin ist nicht an eine einzelne Abteilung gebunden: Er sieht alle Abteilungen, legt neue an, bearbeitet und löscht sie und lädt Admins ein. Für die Arbeit **innerhalb** einer Abteilung siehe [`ANLEITUNG_ADMIN.md`](./ANLEITUNG_ADMIN.md).

> **Rollen:** `sysadmin` (alle Abteilungen), `admin` (genau eine Abteilung, volle Verwaltung), `hauptordner` (wie Benutzer, nur Zuweisungen in der Schichtplanung – siehe [`ANLEITUNG_HAUPTORDNER.md`](./ANLEITUNG_HAUPTORDNER.md)), `member` (Leser mit Firebase-Konto). Admin- und Hauptordner-Konten entstehen ausschließlich über einen Einladungscode.

---

## 1. Anmelden

Melde dich in der zentralen Login-Maske mit deiner **E-Mail-Adresse** und deinem Passwort an. Die Maske erkennt automatisch, dass es sich um ein Firebase-Konto handelt; als Sysadmin wirst du anschließend direkt zum Dashboard weitergeleitet. Enter bestätigt die Eingabe.

Als Sysadmin ohne geöffnete Abteilung wirst du automatisch auf **`/sysadmin`** weitergeleitet. In der Navigation siehst du **Systemverwaltung**; die Abteilung-Navigation erscheint erst, wenn du eine Abteilung geöffnet hast. Über den Link **Systemverwaltung** kommst du jederzeit zurück. Die **Anleitungen** (`/anleitung`) sind auch ohne geöffnete Abteilung erreichbar und zeigen dir die Sysadmin-, Admin-, Hauptordner- und Benutzeranleitung als Tabs.

> Den ersten Sysadmin legst du über eine Bootstrap-Einladung an – das Vorgehen steht in der [`README.md`](./README.md) unter „Ersten Sysadmin anlegen".

---

## 2. Dashboard (`/sysadmin`)

Die Tabelle **Abteilungen** listet alle Abteilungen mit:

| Spalte | Bedeutung |
|---|---|
| **Name** | Anzeigename der Abteilung; der Zusatz *inaktiv* bedeutet, dass der Plan nicht freigegeben ist |
| **ID** | Zugangscode der Abteilung (`tenantId`) |
| **Mitarbeiter / Positionen / Teams** | Aktuelle Anzahl (aktualisiert sich automatisch) |
| **Admins** | E-Mail-Adressen der Admins und Hauptordner dieser Abteilung |

Jede Zeile bietet drei Aktionen:

- **Öffnen** – öffnet die Abteilung über `/?tenant=<ID>`; dort kannst du wie ein Admin arbeiten (Schichtplanung, Mitarbeiter, Einstellungen).
- **Bearbeiten** – öffnet den Dialog zur Abteilungverwaltung (siehe Abschnitt 4).
- **Löschen** – löscht die Abteilung unwiderruflich (siehe Abschnitt 6).

---

## 3. Neue Abteilung anlegen

Im Formular **Neue Abteilung anlegen** gibst du einen **Namen** ein und optional die **E-Mail des ersten Admins**.

Beim Anlegen passiert Folgendes:

1. Es wird eine Abteilungs-ID erzeugt (Kleinbuchstaben, Bindestriche und ein zufälliger Suffix, z. B. `kongress-abc123`).
2. Die Standard-Einstellungen werden angelegt: Die App ist **aktiv**, der App-Name entspricht dem eingegebenen Namen, das Parkausweis-Limit steht auf `08:30`, es gibt keine Sprachen, Links oder Passwörter.
3. Falls du eine E-Mail angegeben hast, wird sofort eine Admin-Einladung erzeugt.
4. Der **Einladungslink wird einmalig angezeigt** und kann über **Kopieren** in die Zwischenablage kopiert werden. Danach ist er nur noch über die Einladungstabelle erreichbar.

---

## 4. Abteilung bearbeiten

Der Dialog **Abteilung bearbeiten** bietet:

| Feld | Beschreibung |
|---|---|
| **Name** | Anzeigename der Abteilung (auch im Browser der Benutzer sichtbar) |
| **Abteilung aktiv (Plan freigegeben)** | Nur wenn aktiviert, sehen Benutzer den Schichtplan; Admins sehen ihn immer |
| **Mitarbeiter-Passwort** | Optional: Neues Passwort setzen (leer lassen = unverändert). Es wird nur als Hash gespeichert. |
| **Passwort entfernen** | Entfernt den Passwortschutz – die Abteilung ist dann ohne Passwort zugänglich |
| **Admins** | Liste der Admins und Hauptordner dieser Abteilung; einzelne Konten können über **Löschen** entfernt werden |

Mit **Speichern** werden die Änderungen übernommen. Das Passwort wird im öffentlich lesbaren Dokument `tenants/{ID}/public/access` als Hash hinterlegt – behandle den Freigabe-Link mit Passwort deshalb wie ein Passwort.

---

## 5. Admins und Hauptordner einladen und verwalten

### Einladung erstellen

Im Formular **Admin oder Hauptordner einladen**:

1. Abteilung auswählen.
2. **Rolle** wählen: **Admin** (volle Verwaltung) oder **Hauptordner** (nur Schichten zuweisen).
3. E-Mail-Adresse eingeben.
4. **Einladung erstellen** klicken.

Der Einladungslink `/admin-registrieren?code=<code>` wird einmalig angezeigt und kann kopiert werden. Jeder Einladungscode ist **einmalig** und an die E-Mail-Adresse gebunden.

### Registrierung

Die eingeladene Person öffnet den Link und:

- gibt E-Mail und Passwort ein (neues Firebase-Konto), **oder**
- verknüpft die Einladung mit einem bereits bestehenden Firebase-Konto (die E-Mail muss übereinstimmen).

Nach der Registrierung wird sie abgemeldet und zum Admin-Login geschickt. In der Tabelle **Einladungen** siehst du Status **Ausstehend** bzw. **Verwendet**, kannst den Link erneut kopieren oder eine ausstehende Einladung **widerrufen**.

### Admin entfernen

Im Bearbeitungsdialog der Abteilung kannst du Admins einzeln entfernen. Beim Löschen einer Abteilung werden Sysadmin-Konten grundsätzlich **nicht** mitgelöscht, selbst wenn ihnen die Abteilungs-ID zugeordnet ist.

---

## 6. Abteilung löschen

**Löschen** in der Abteilungstabelle fragt zuvor zur Bestätigung. Dabei werden unwiderruflich gelöscht:

- alle Mitarbeiter, Positionen, Teams, Einstellungen und öffentlichen Zugangsdaten der Abteilung
- alle Einladungen dieser Abteilung
- alle Admin-Konten (`role: admin`) dieser Abteilung

> Vor dem Löschen unbedingt ein Backup erstellen (als Admin der Abteilung unter **Einstellungen → Backup erstellen**). Es gibt kein Rückgängigmachen. Sysadmin-Konten bleiben erhalten.

---

## 7. Migration alter Daten

Unter **Werkzeuge → Alte Daten migrieren** (Route `/migration`) kannst du Daten aus der alten Single-Instance-Version in eine Abteilung kopieren.

1. Ziel-Abteilung eingeben (vorbelegt mit der gerade geöffneten Abteilung, falls vorhanden).
2. **Migration starten** klicken.

Kopiert werden die Root-Collections `mitarbeiter`, `position`, `team` und `settings`. Das Mitarbeiter-Passwort wird als Hash übernommen.

> **Vorsicht:** Die Migration überschreibt vorhandene Dokumente mit gleicher ID im Ziel. Alte Positionsdokumente im `schicht`-Format können beim Einlesen Zuweisungen verlieren. Erstelle vorher ein Backup und prüfe danach die betroffene Abteilung. Die Migration ist auch für Admins zugänglich, nicht nur für Sysadmins.

---

## 8. Benutzer verwalten (`/sysadmin/users`)

Unter **Werkzeuge → Benutzer verwalten** siehst du eine Tabelle **aller Firebase-Auth-Konten** – auch solcher ohne Firestore-Dokument – mit E-Mail, Anzeigename (über den Stift bearbeitbar), UID, Rolle, Abteilung (Anzeigename und ID), Status und letzter Anmeldung. Den Anzeigenamen vergeben Sysadmin, Admin und Hauptordner bereits beim Registrieren über den Einladungscode; er kann optional auch schon in der Einladung vorgegeben werden.

| Aktion | Beschreibung |
|---|---|
| **Rolle ändern** | Dropdown in der Spalte „Rolle": `sysadmin`, `admin`, `hauptordner`, `member` oder **Ohne Rolle** (entfernt das `role`-Feld). Die eigene Rolle und die Rolle des letzten Sysadmins können nicht geändert werden. Konten ohne Firestore-Dokument („Nur Auth") haben keine änderbare Rolle. |
| **Passwort zurücksetzen** | Neues Passwort (mindestens 6 Zeichen) eingeben. Firebase speichert es sofort. Das Passwort wird **nicht** automatisch an den Nutzer gesendet – übermittle es ihm auf einem sicheren Weg. |
| **Löschen** | Löscht das Auth-Konto und das zugehörige Firestore-Dokument. Das eigene Konto kann nicht gelöscht werden. |

Konten ohne Firestore-Dokument sind mit **„Nur Auth"** markiert: Sie haben sich registriert, aber keine Rolle und keine Abteilung zugewiesen.

> **Voraussetzung:** Für dieses Panel muss der Service-Account-Schlüssel des Firebase-Projekts serverseitig hinterlegt sein (`FIREBASE_SERVICE_ACCOUNT`, siehe [`README.md`](./README.md)). Ohne ihn zeigt das Panel eine Fehlermeldung. Die Rechteprüfung läuft serverseitig über den Firebase-ID-Token und die Rolle `sysadmin`.

---

## 9. Hinweise

- **Sysadmin-Konten schützen:** Da ein Sysadmin alle Abteilungen verwaltet, solltest du Einladungen mit der Rolle `sysadmin` ausschließlich selbst erstellen und geheim halten.
- **Zugangscode = Abteilungs-ID:** Wer die ID kennt und kein Passwort gesetzt ist, kann die Daten lesen. Setze bei Bedarf ein Passwort über den Bearbeitungsdialog.
- **Dev-Modus nie in Produktion:** `NEXT_PUBLIC_DEV_MODE` und `NEXT_PUBLIC_DEV_ACCOUNTS` gehören nicht in die Vercel-Umgebung.
- **Öffentliche Präsentationsseite:** `/landingPage` stellt die App ohne Zugangsprüfung vor und verlinkt dein GitHub-Profil für Anfragen neuer Abteilungen; `/datenschutz` ist die öffentliche Datenschutzerklärung.
- **Vorgesehene Funktionen:** Räumungshelfer, Räumungsposition und die Toggles „Räumung aktiv"/„Älteste aktiv" sind in den Anleitungen als *vorgesehen* dokumentiert, aber noch nicht implementiert.
- **Weitere Dokumentation:** [`README.md`](./README.md), [`ANLEITUNG_ADMIN.md`](./ANLEITUNG_ADMIN.md), [`ANLEITUNG_BENUTZER.md`](./ANLEITUNG_BENUTZER.md), [`ANLEITUNG_HAUPTORDNER.md`](./ANLEITUNG_HAUPTORDNER.md).

---

## 10. Kurzcheck nach Änderungen

- [ ] Neue Abteilung geöffnet und Einstellungen geprüft (Name, aktiver Zeitraum, Passwort)
- [ ] Einladung an den Admin versendet und Registrierung getestet
- [ ] Freigabe-Link mit dem richtigen Zugangscode geteilt
- [ ] Nach Massenänderungen oder Migration ein Backup erstellt
- [ ] Bei Löschung einer Abteilung zuvor gesichert


> **Anzeige & Tastatur:** Oben rechts schaltet das Sonnen-/Mond-Symbol zwischen hellem und dunklem Design (Auswahl wird im Browser gespeichert, sonst gilt die Systemeinstellung). Dialoge lassen sich mit Esc schließen; mit Tab und Enter ist die Oberfläche vollständig bedienbar.
