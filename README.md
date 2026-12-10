# Schichtplan – Dienstplan-App für den Ordnungsdienst bei den Kongressen der Zeugen Jehovas

Diese App dient der **Verwaltung von Mitarbeitern und deren Schichtzuteilung** für das Service-Department bei Veranstaltungen (z. B. Kongressen der Zeugen Jehovas).

**Öffentliche Seiten:** Die <a href="https://odschichtplan.vercel.app/landingPage" target="_blank" rel="noopener noreferrer">Präsentationsseite</a> stellt die App vor und ist ohne Anmeldung erreichbar; die <a href="https://odschichtplan.vercel.app/datenschutz" target="_blank" rel="noopener noreferrer">Datenschutzerklärung</a> ist ebenfalls öffentlich. Besucher ohne Konto und ohne Zugangscode werden automatisch auf `/landingPage` geleitet.

## Funktionen

- **Mitarbeiterverwaltung:** Namen, Team-Zugehörigkeit, Verfügbarkeit (Tage & Uhrzeiten), Sprachen, Qualifikationen (Funk, Ältester), Extraschicht und interne Notizen.
- **Positionen & Schichten:** Positionen mit beliebig vielen Zeitfenstern pro Tag, Team-Zuordnung, Sprachsektor und Anforderungen (Funk, Älteste, Dauerposition, offenes Ende, Wegweiser/Link, Rich-Text-Details).
- **Räumungshelfer / Räumungspositionen (vorgesehen):** Qualifikation „Räumungshelfer" für Mitarbeiter und Räumungsanforderungen für Positionen. *Derzeit noch nicht implementiert.*
- **Intelligente Zuweisung:** Beim Zuweisen wird geprüft, ob die Person die Anforderungen erfüllt, verfügbar ist und keine Überschneidungen entstehen.
- **Automatische Zuweisung:** Offene Schichten gleichmäßig verteilen – optional mit Sprachfilter.
- **Übersichten:**
  - **Meine Schichten** (Startseite) – eigene Schichten, aktuelle/nächste Schicht und offene Schichten des eigenen Teams
  - **Schichtverlauf** (`/uebersicht/zeitstrahl`) – zeitlicher Verlauf aller Positionen, auch als Druckansicht; zeigt den aktiven Zeitraum an
  - **Schichtplanung** (`/schichten`, Admin oder Hauptordner) und **Schichtübersicht** (`/uebersicht/schichten`) – Schichtplanung und Schichtverlauf zeigen den aktiven Zeitraum im Datumsformat der gewählten Sprache
  - **Dauerpositionen** – Filter in Schichtplanung und Schichtübersicht
  - **Räumungshelfer** (Admin, vorgesehen) – Alle Positionen mit Räumungsanforderung; *derzeit noch nicht implementiert*
  - **Parkausweise** (`/uebersicht/parkausweise`, Admin/Hauptordner, auch bearbeitbar)
  - **Statistik** – Kennzahlen zu Mitarbeitern, Positionen und Schichten; Personalbedarf konfigurierbar (offene Schichten je Mitarbeiter, Standard 3)
  - **Anleitungen** (`/anleitung`) – die passenden Anleitungen als Tabs, abhängig von der Rolle (Benutzer, Hauptordner, Admin, Sysadmin)
- **TSV-Import / -Export:** Mitarbeiter und Positionen tabgetrennt importieren und exportieren (Dateiendung `.tsv`; `.csv` wird akzeptiert, aber mit Tab separiert geparst).
- **Backup & Restore:** Alle Daten (Mitarbeiter, Positionen, Teams, Einstellungen) als JSON sichern und wiederherstellen.
- **Massenlöschung:** Alle Zuweisungen, Positionen oder Mitarbeiter auf einmal löschen (mit Bestätigung; optional Dauerpositionen ausnehmen).
- **Teams:** Verwalte Teams mit Name, Farbe, konfigurierbaren Links und einer Richtext-Info, die auf `/meine-schichten` als ausklappbare Card erscheint.
- **App-Einstellungen:** App-Name, App aktivieren/deaktivieren, Sprachen, aktiver Zeitraum, aktive Tage, externe Links, Richtext-Info für die gesamte Abteilung, Zugangs-Passwort mit Freigabe-Link und **Personalbedarf** (offene Schichten je Mitarbeiter für die Statistik, Standard 3). *Vorgesehen: Schalter „Räumung aktiv" und „Älteste aktiv" – derzeit nicht implementiert.*
- **Firebase Auth:** Admins und Hauptordner melden sich per E-Mail/Passwort an; neue Konten nur per Einladungscode.
- **Mehrere Abteilungen (Tenants):** Jeder Admin bewirtschaftet seine eigenen Teams; alle Daten sind pro Abteilung getrennt.
- **Sysadmin-Dashboard:** Ein Systemadministrator sieht alle Abteilungen, legt neue an, bearbeitet/löscht sie und lädt Admins oder Hauptordner per Einladungscode ein.
- **Benutzerverwaltung (Sysadmin):** Unter `/sysadmin/users` alle Firebase-Auth-Konten samt Anzeigename, Abteilung und Rolle anzeigen; Name und Rolle ändern, Passwörter zurücksetzen und Konten löschen. Der Anzeigename wird bei der Registrierung von Sysadmin/Admin/Hauptordner vergeben.
- **Hauptordner-Rolle:** Wie ein normaler Benutzer, darf aber in der Schichtplanung Schichten zuweisen – keine Positionen anlegen, bearbeiten oder löschen.
- **Migration:** Alte Daten aus der Single-Instance-Version können unter `/migration` in eine Abteilung kopiert werden.
- **Sprachen:** Deutsch, Englisch und Russisch (eigene i18n mit `messages/*.json`).
- **Responsive Design:** Optimiert für Desktop und Mobilgeräte.
- **Helles/dunkles Design:** Umschalter in der Kopfzeile (Sonnen-/Mond-Symbol). Ohne eigene Wahl gilt die Systemeinstellung; die Auswahl wird im Browser gespeichert.
- **Barrierefreiheit:** Tastaturbedienung mit sichtbarem Fokus, Skip-Link, Dialoge mit Fokus-Trap und Escape, beschriftete Formularfelder, Live-Regionen für Statusmeldungen und kontrastreiche Theme-Farben in beiden Designs.

## Technologie-Stack

| Technologie | Zweck |
|---|---|
| [Next.js](https://nextjs.org/) 16.5.1 (App Router) | React-Framework |
| [React](https://react.dev/) 19 | UI-Bibliothek |
| TypeScript (`strict`) | Typisierung |
| [Firebase Firestore](https://firebase.google.com/) | Echtzeit-Datenbank |
| [Firebase Auth](https://firebase.google.com/) | Authentifizierung |
| Firebase Admin SDK | Serverseitige Benutzerverwaltung (Sysadmin-Panel) |
| [Tailwind CSS](https://tailwindcss.com/) 4 | Styling |
| [FlyonUI](https://flyonui.com/) | UI-Komponenten (inkl. Flatpickr-Styles) |
| [PapaParse](https://www.papaparse.com/) | TSV-Parsing |
| [Tiptap](https://tiptap.dev/) | Rich-Text-Editor |
| [Iconify (Tabler Icons)](https://iconify.design/) | Icons |

Druck/PDF läuft über die Browser-Druckfunktion (`window.print()`), nicht über eine PDF-Bibliothek. Für Übersetzungen wird eine eigene i18n mit `messages/*.json` genutzt (kein `next-intl`).

## Erste Schritte

### Voraussetzungen

- Node.js ≥ 22.23.4 und npm ≥ 10 (`engines` in `package.json`)
- Git
- Ein Firebase-Projekt (kostenloser Tarif reicht)

### Lokale Einrichtung

1. **Repository klonen:**
   ```bash
   git clone <REPO-URL>
   cd schichtplan
   ```
2. **Abhängigkeiten installieren:** `npm install`
3. **Umgebungsvariablen konfigurieren:** `.env.example` nach `.env.local` kopieren und die Firebase-Konfiguration eintragen:
   ```env
   NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSy...
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=dein-projekt.firebaseapp.com
   NEXT_PUBLIC_FIREBASE_DATABASE_URL=https://dein-projekt-default-rtdb.europe-west1.firebasedatabase.app
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=dein-projekt-id
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=dein-projekt.appspot.com
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=1234567890
   NEXT_PUBLIC_FIREBASE_APP_ID=1:1234567890:web:abcdef123456
   NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=G-ABCDEFG
   ```
4. **Entwicklungsserver starten:** `npm run dev`
5. Im Browser unter [http://localhost:3000](http://localhost:3000) öffnen. Die Startseite leitet auf `/meine-schichten` weiter.

**Lint:** `npx eslint .` (das Script `npm run lint` verweist noch auf das unter Next 16 nicht mehr gültige `next lint`). Es gibt keine automatisierten Tests.

### Storybook

Komponenten können isoliert mit `npm run storybook` (http://localhost:6006) betrachtet werden; `npm run build-storybook` erzeugt ein statisches Build in `storybook-static/`. Die Konfiguration liegt in `.storybook/`: Firebase, `TenantProvider`, `DataProvider` und die `get*`-Adapter werden durch Mocks ersetzt, Beispieldaten liegen in `.storybook/fixtures.ts`. Über die Toolbar lassen sich **Theme** (hell/dunkel), **Sprache** (de/en/ru) und **Rolle** (admin/hauptordner/member/sysadmin) global umschalten. Stories liegen direkt neben den Komponenten als `*.stories.tsx`.

### Firebase einrichten

1. Projekt in der [Firebase Console](https://console.firebase.google.com/) anlegen und eine Web-App hinzufügen.
2. **Firestore Database** aktivieren (Startmodus: Produktion).
3. **Authentication** > Sign-in-Method > **E-Mail/Passwort** aktivieren.
4. **Datenmodell (multi-tenant):** Alle Fachdaten liegen pro Abteilung:
   ```
   users/{uid}                              { email, tenantId, role, inviteCode?, createdAt }
   invites/{code}                           { tenantId, role, email?, createdBy, usedBy? }
   tenants/{tenantId}                       { appName, createdBy, createdAt }
   tenants/{tenantId}/mitarbeiter/{id}
   tenants/{tenantId}/position/{id}
   tenants/{tenantId}/team/{id}
   tenants/{tenantId}/settings/app_settings
   tenants/{tenantId}/public/access         { appPasswordHash }
   ```
   Rollen: `sysadmin` (sieht alles, legt Abteilungen an, lädt Admins/Hauptordner ein), `admin` (eine Abteilung, volle Verwaltung), `hauptordner` (wie Benutzer, darf in `/schichten` nur Schichten zuweisen), `member` (Leser mit Firebase-Konto).
   Das Mitarbeiter-Passwort wird nur als SHA-256-Hash gespeichert (`appPasswordHash`); das Feld `appPassword` ist veraltet.
5. **Sicherheitsregeln:** Den Inhalt von [`firestore.rules`](./firestore.rules) in die Firebase Console kopieren (Firestore > Regeln) und veröffentlichen. **Nach jeder Änderung der Regeln erneut veröffentlichen** – solange die alten Regeln aktiv sind, erhält der Hauptordner `Missing or insufficient permissions` (auch bei Schichtzuweisungen). Mit Firebase CLI: `firebase deploy --only firestore:rules --project <projekt-id>`.
6. **Ersten Sysadmin anlegen (bootstrap):**
   - In Firestore eine Einladung in der Collection `invites` anlegen; Dokument-ID = geheimer Code (z. B. `bootstrap-...`), Felder:
     `tenantId` = `"sysadmin"`, `role` = `"sysadmin"`, `email` = `<deine E-Mail>`, `createdBy` = `"bootstrap"`, `createdAt` = Zeitstempel.
   - `/admin-registrieren?code=<code>` öffnen und E-Mail/Passwort eingeben – das Firebase-Konto wird automatisch angelegt.
   - Danach in der zentralen Login-Maske die E-Mail-Adresse eingeben (das System erkennt automatisch, dass es sich um ein Firebase-Konto handelt). Das Dashboard liegt unter `/sysadmin`.
   - Dort können weitere Abteilungen und Admins angelegt werden. Alte Daten aus der Single-Instance-Version können unter `/migration` in eine Abteilung kopiert werden.
7. **Mitarbeiter-Zugang:** Die Admins teilen pro Abteilung einen Freigabe-Link mit `?tenant=<tenantId>` (und ggf. `?password=...`). Ohne Firebase-Konto geben Besucher Zugangscode und Passwort ein; Enter bestätigt die Eingabe.

> **Sicherheitshinweis:** Der `tenantId` fungiert als Zugangscode. Die Sammlungen `mitarbeiter`, `position` und `team` sind derzeit laut `firestore.rules` auch ohne Firebase-Konto lesbar; das Passwort-Gate in der App ist rein clientseitig. Schreibzugriff haben Admins/Sysadmins sowie Hauptordner – letztere nur für `assignments` von Positionen, `info`/`links` der Teams und `info`/`links` in den Einstellungen (bzw. `info` im öffentlichen Dokument). Hauptordner dürfen die Einstellungen lesen (sie brauchen aktive Tage und Sprachen); dadurch ist für sie auch das dort gespeicherte Passwort lesbar. Gäste sollten künftig auf Firebase-Accounts (Rolle `member`) und serverseitig geprüfte Leserechte umgestellt werden.

### Benutzerverwaltung einrichten (Sysadmin)

Das Panel `/sysadmin/users` braucht das **Firebase Admin SDK** mit einem Service Account:

1. Firebase Console → **Projekteinstellungen → Dienstkonten** → „Neuen privaten Schlüssel generieren" (JSON-Datei).
2. Das JSON **base64-kodieren** und als `FIREBASE_SERVICE_ACCOUNT_BASE64` in `.env.local` eintragen. In PowerShell:
   ```powershell
   $json = Get-Content -Raw .\service-account.json
   [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($json))
   ```
   Auf Vercel denselben Wert als Environment Variable setzen. **Nicht** das rohe JSON unquoted einfügen – sonst bricht der dotenv-Parser mit `DotEnvTokenType ... expected, got '}'` ab. Alternativ funktionieren `FIREBASE_SERVICE_ACCOUNT_PATH` (lokale Datei) oder `FIREBASE_SERVICE_ACCOUNT` mit dem JSON in **einfachen Anführungszeichen**.
3. **Nie** `NEXT_PUBLIC_FIREBASE_SERVICE_ACCOUNT` verwenden – der Schlüssel darf nicht ins Browser-Bundle gelangen. Die `.env.local` ist gitignored.

Danach kann der Sysadmin unter **Werkzeuge → Benutzer verwalten**:

- alle Firebase-Auth-Konten mit E-Mail, UID, Rolle, Abteilung, Status und Anmeldezeit sehen,
- Auth-Konten ohne Firestore-Dokument erkennen (`Nur Auth`),
- Rollen ändern (`sysadmin` / `admin` / `hauptordner` / `member` oder **Ohne Rolle** – das `role`-Feld wird entfernt) – die eigene Rolle und die des letzten Sysadmins sind gesperrt,
- Passwörter zurücksetzen (der Nutzer muss das neue Passwort separat und sicher erhalten),
- Konten löschen (Auth + Firestore-Dokument; das eigene Konto ist gesperrt).

Die API-Routen unter `/api/admin/users` prüfen serverseitig den Firebase-ID-Token und die Rolle `sysadmin`; die clientseitige Navigation ist nur Komfort. Ohne Service Account sind die Routen nicht nutzbar (klare Fehlermeldung im Panel).

### Lokale Entwicklung ohne Firebase-Login

In der lokalen `.env.local` kann `NEXT_PUBLIC_DEV_MODE=true` gesetzt werden; `.env.example` steht bewusst auf `false`. Die drei Testkonten (`sysadmin@test.local`, `admin1@test.local`, `admin2@test.local`, alle `DevPass123!`) sind in `NEXT_PUBLIC_DEV_ACCOUNTS` vorbereitet. Die App meldet sich beim Start automatisch an; unten links kannst du zwischen `Sysadmin`, `Admin 1`, `Admin 2` und `Aus` umschalten.

**Einmalige Einrichtung (ganz ohne Einladung):**

Die drei Auth-Konten existieren bereits in Firebase. Du musst ihnen nur in Firestore die Rollen geben – die Console umgeht die Sicherheitsregeln:

1. **Firebase Console → Authentication → Users:** Bei jedem der drei Konten über das ⋮-Menü → **„Passwort zurücksetzen"** → `DevPass123!` setzen.
2. In derselben Liste die **UID** jedes Users kopieren.
3. **Firebase Console → Firestore Database → Daten:** Sammlung `users` anlegen (falls noch nicht da) und drei Dokumente hinzufügen:

   | Dokument-ID | Felder |
   |---|---|
   | UID von `sysadmin@test.local` | `email` = `sysadmin@test.local`, `tenantId` = `sysadmin`, `role` = `sysadmin` |
   | UID von `admin1@test.local` | `email` = `admin1@test.local`, `tenantId` = `test-team-1`, `role` = `admin` |
   | UID von `admin2@test.local` | `email` = `admin2@test.local`, `tenantId` = `test-team-2`, `role` = `admin` |

4. Browser neu laden. Der Auto-Login meldet jetzt automatisch an.

Ab jetzt genügt `npm run dev` – kein manuelles Login mehr nötig.

> **Wichtig:** `NEXT_PUBLIC_DEV_MODE` und `NEXT_PUBLIC_DEV_ACCOUNTS` dürfen **nie** bei Vercel gesetzt werden (die Werte stehen im Browser-Bundle). Zusätzlich wirkt der Auto-Login nur auf `localhost` / `127.0.0.1`.

### Routen

| Route | Zweck | Zugang |
|---|---|---|
| `/` | Redirect auf `/meine-schichten` | alle |
| `/landingPage` | Öffentliche Präsentationsseite (ohne Zugangsprüfung) | alle |
| `/datenschutz` | Datenschutzerklärung | alle |
| `/meine-schichten` | Eigene Schichten, aktuelle/nächste Schicht | alle (bei Freigabe) |
| `/uebersicht/zeitstrahl` | Schichtverlauf, Druckansicht | alle (bei Freigabe) |
| `/uebersicht/schichten` | Schichtübersicht | alle (bei Freigabe) |
| `/uebersicht/statistik` | Statistik | alle (bei Freigabe) |
| `/anleitung` | Anleitungen je Rolle in Tabs | alle (auch Sysadmin ohne Tenant) |
| `/einsatzplan` | Gesamtübersicht aller Mitarbeiter, Favoriten | Admin |
| `/schichten` | Schichtplanung | Admin (voll) oder Hauptordner (nur Zuweisungen) |
| `/mitarbeiter` | Mitarbeiterverwaltung | Admin (voll) oder Hauptordner (nur lesen) |
| `/abteilung` | Abteilungs-Info, Teams, externe Links, Sprung zu Mitarbeitern | Admin/Sysadmin (voll), Hauptordner (nur Infos) |
| `/settings` | Einstellungen, Import/Export, Backup | Admin |
| `/uebersicht/parkausweise` | Parkausweise (auch bearbeitbar) | Admin oder Hauptordner |
| `/sysadmin` | Abteilung- und Admin-Verwaltung | Sysadmin |
| `/sysadmin/users` | Alle Auth-/Firestore-User, Passwort-Reset, Löschen | Sysadmin |
| `/migration` | Migration alter Daten | Sysadmin/Admin |
| `/admin-registrieren?code=...` | Admin-Registrierung per Einladung | mit gültigem Code |

### Deployment auf Vercel

1. Code auf GitHub/GitLab pushen.
2. Auf [vercel.com/new](https://vercel.com/new) das Repository importieren.
3. Unter **Environment Variables** alle `NEXT_PUBLIC_*`-Variablen aus `.env.local` hinzufügen – außer den Dev-Variablen.
4. **Deploy** klicken.

## Weitere Anleitungen

- [Benutzeranleitung](./ANLEITUNG_BENUTZER.md)
- [Administrator-Anleitung](./ANLEITUNG_ADMIN.md)
- [Systemadministrator-Anleitung](./ANLEITUNG_SYSADMIN.md)
- [Hauptordner-Anleitung](./ANLEITUNG_HAUPTORDNER.md)
- <a href="https://odschichtplan.vercel.app/landingPage" target="_blank" rel="noopener noreferrer">Öffentliche Präsentationsseite</a>
- <a href="https://odschichtplan.vercel.app/datenschutz" target="_blank" rel="noopener noreferrer">Datenschutzerklärung</a>

## Lizenz

MIT
