# Schichtplan – Dienstplan-App für den Ordnungsdienst bei den Kongressen der Zeugen Jehovas

Diese App dient der **Verwaltung von Mitarbeitern und deren Schichtzuteilung** für das Service-Department bei Veranstaltungen (z. B. Kongressen der Zeugen Jehovas).

## Funktionen

- **Mitarbeiterverwaltung:** Namen, Team-Zugehörigkeit, Verfügbarkeit (Tage & Uhrzeiten), Sprachen, Qualifikationen (Funk, Ältester), Extraschicht und interne Notizen.
- **Positionen & Schichten:** Positionen mit beliebig vielen Zeitfenstern pro Tag, Team-Zuordnung, Sprachsektor und Anforderungen (Funk, Älteste, Dauerposition, offenes Ende, Wegweiser/Link, Rich-Text-Details).
- **Räumungshelfer / Räumungspositionen (vorgesehen):** Qualifikation „Räumungshelfer" für Mitarbeiter und Räumungsanforderungen für Positionen. *Derzeit noch nicht implementiert.*
- **Intelligente Zuweisung:** Beim Zuweisen wird geprüft, ob die Person die Anforderungen erfüllt, verfügbar ist und keine Überschneidungen entstehen.
- **Automatische Zuweisung:** Offene Schichten gleichmäßig verteilen – optional mit Sprachfilter.
- **Übersichten:**
  - **Meine Schichten** (Startseite) – eigene Schichten, aktuelle/nächste Schicht und offene Schichten des eigenen Teams
  - **Schichtverlauf** (`/uebersicht/zeitstrahl`) – zeitlicher Verlauf aller Positionen, auch als Druckansicht
  - **Schichtplanung** (`/schichten`, Admin) und **Schichtübersicht** (`/uebersicht/schichten`)
  - **Dauerpositionen** – Filter in Schichtplanung und Schichtübersicht
  - **Räumungshelfer** (Admin, vorgesehen) – Alle Positionen mit Räumungsanforderung; *derzeit noch nicht implementiert*
  - **Parkausweise** (`/uebersicht/parkausweise`, Admin)
  - **Statistik** – Kennzahlen zu Mitarbeitern, Positionen und Schichten
- **TSV-Import / -Export:** Mitarbeiter und Positionen tabgetrennt importieren und exportieren (Dateiendung `.tsv`; `.csv` wird akzeptiert, aber mit Tab separiert geparst).
- **Backup & Restore:** Alle Daten (Mitarbeiter, Positionen, Teams, Einstellungen) als JSON sichern und wiederherstellen.
- **Massenlöschung:** Alle Zuweisungen, Positionen oder Mitarbeiter auf einmal löschen (mit Bestätigung; optional Dauerpositionen ausnehmen).
- **Teams:** Verwalte Teams mit Name, Farbe und konfigurierbaren Links.
- **App-Einstellungen:** App-Name, App aktivieren/deaktivieren, Sprachen, aktiver Zeitraum, aktive Tage, externe Links und Zugangs-Passwort mit Freigabe-Link. *Vorgesehen: Schalter „Räumung aktiv" und „Älteste aktiv" – derzeit nicht implementiert.*
- **Firebase Auth:** Administratoren melden sich per E-Mail/Passwort an; neue Admin-Konten nur per Einladungscode.
- **Mehrere Instanzen (Tenants):** Jeder Admin bewirtschaftet seine eigenen Teams; alle Daten sind pro Instanz getrennt.
- **Sysadmin-Dashboard:** Ein Systemadministrator sieht alle Instanzen, legt neue an, bearbeitet/löscht sie und lädt Admins per Einladungscode ein.
- **Migration:** Alte Daten aus der Single-Instance-Version können unter `/migration` in eine Instanz kopiert werden.
- **Sprachen:** Deutsch, Englisch und Russisch (eigene i18n mit `messages/*.json`).
- **Responsive Design:** Optimiert für Desktop und Mobilgeräte.

## Technologie-Stack

| Technologie | Zweck |
|---|---|
| [Next.js](https://nextjs.org/) 16.5.1 (App Router) | React-Framework |
| [React](https://react.dev/) 19 | UI-Bibliothek |
| TypeScript (`strict`) | Typisierung |
| [Firebase Firestore](https://firebase.google.com/) | Echtzeit-Datenbank |
| [Firebase Auth](https://firebase.google.com/) | Authentifizierung |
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

### Firebase einrichten

1. Projekt in der [Firebase Console](https://console.firebase.google.com/) anlegen und eine Web-App hinzufügen.
2. **Firestore Database** aktivieren (Startmodus: Produktion).
3. **Authentication** > Sign-in-Method > **E-Mail/Passwort** aktivieren.
4. **Datenmodell (multi-tenant):** Alle Fachdaten liegen pro Instanz:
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
   Rollen: `sysadmin` (sieht alles, legt Instanzen an, lädt Admins ein), `admin` (eine Instanz), `member`.
   Das Mitarbeiter-Passwort wird nur als SHA-256-Hash gespeichert (`appPasswordHash`); das Feld `appPassword` ist veraltet.
5. **Sicherheitsregeln:** Den Inhalt von [`firestore.rules`](./firestore.rules) in die Firebase Console kopieren (Firestore > Regeln) und veröffentlichen.
6. **Ersten Sysadmin anlegen (bootstrap):**
   - In Firestore eine Einladung in der Collection `invites` anlegen; Dokument-ID = geheimer Code (z. B. `bootstrap-...`), Felder:
     `tenantId` = `"sysadmin"`, `role` = `"sysadmin"`, `email` = `<deine E-Mail>`, `createdBy` = `"bootstrap"`, `createdAt` = Zeitstempel.
   - `/admin-registrieren?code=<code>` öffnen und E-Mail/Passwort eingeben – das Firebase-Konto wird automatisch angelegt.
   - Danach in der Login-Maske den Tab **Admin** wählen (oder unten in der Navigation das Anmelde-Symbol nutzen). Das Dashboard liegt unter `/sysadmin`.
   - Dort können weitere Instanzen und Admins angelegt werden. Alte Daten aus der Single-Instance-Version können unter `/migration` in eine Instanz kopiert werden.
7. **Mitarbeiter-Zugang:** Die Admins teilen pro Instanz einen Freigabe-Link mit `?tenant=<tenantId>` (und ggf. `?password=...`). Ohne Firebase-Konto geben Besucher Zugangscode und Passwort ein; Enter bestätigt die Eingabe.

> **Sicherheitshinweis:** Der `tenantId` fungiert als Zugangscode. Die Sammlungen `mitarbeiter`, `position` und `team` sind derzeit laut `firestore.rules` auch ohne Firebase-Konto lesbar; das Passwort-Gate in der App ist rein clientseitig. Schreibzugriff haben ausschließlich Admins/Sysadmins der jeweiligen Instanz. Gäste sollten künftig auf Firebase-Accounts (Rolle `member`) und serverseitig geprüfte Leserechte umgestellt werden.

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
| `/meine-schichten` | Eigene Schichten, aktuelle/nächste Schicht | alle (bei Freigabe) |
| `/uebersicht/zeitstrahl` | Schichtverlauf, Druckansicht | alle (bei Freigabe) |
| `/uebersicht/schichten` | Schichtübersicht | alle (bei Freigabe) |
| `/uebersicht/statistik` | Statistik | alle (bei Freigabe) |
| `/einsatzplan` | Gesamtübersicht aller Mitarbeiter, Favoriten | Admin |
| `/schichten` | Schichtplanung | Admin |
| `/mitarbeiter` | Mitarbeiterverwaltung | Admin |
| `/settings` | Einstellungen, Import/Export, Backup | Admin |
| `/uebersicht/parkausweise` | Parkausweise | Admin |
| `/sysadmin` | Instanz- und Admin-Verwaltung | Sysadmin |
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

## Lizenz

MIT
