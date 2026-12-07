# Schichtplan – Dienstplan-App für Ordnungsdienst bei den Kongressen der Zeugen Jehovas

Diese App dient der **Verwaltung von Mitarbeitern und deren Schichtzuteilung** für den Service-Department bei Veranstaltungen (z. B. Kongresse der Zeugen Jehovas).

## Funktionen

- **Mitarbeiterverwaltung:** Erfasse Namen, Team-Zugehörigkeit, Verfügbarkeit (Tage & Uhrzeiten), Sprachen und Qualifikationen (Funk, Räumungshelfer, Ältester).
- **Positionen & Schichten:** Lege Positionen mit beliebig vielen Zeitfenstern pro Tag an, ordne sie einem Team zu und hinterlege Anforderungen (Funk, Räumung, Ältester, Sitzplatz, Sprache).
- **Intelligente Zuweisung:** Beim Zuweisen eines Mitarbeiters wird automatisch geprüft, ob er die Anforderungen erfüllt, zur Verfügbarkeit passt und keine Überschneidungen entstehen.
- **Zufallsverteilung:** Weise offene Schichten per Zufallsgenerator zu – mit Filter nach Sprache.
- **Übersichten:**
  - **Einsatzplan** – Gesamtansicht aller Mitarbeiter mit ihren Zuweisungen
  - **Schichten** – Alle Positionen nach Team und Typ gefiltert
  - **Parkausweise** – Übersicht der ausgegebenen Parkausweise
  - **Räumungshelfer** (Admin) – Alle Positionen mit Räumungsanforderung
  - **Sitzplätze** (Admin) – Alle Sitzplatz-Positionen
  - **Statistik** – Verteilung und Auslastung der Mitarbeiter
- **CSV-Import / -Export:** Importiere Mitarbeiter und Positionen aus CSV-Dateien und exportiere sie zur Weiterverarbeitung.
- **Backup & Restore:** Sichere alle Daten (Mitarbeiter, Positionen, Teams, Einstellungen) als JSON und stelle sie wieder her.
- **Massenlöschung:** Lösche alle Zuweisungen, Positionen oder Mitarbeiter auf einmal (mit Bestätigung).
- **Teams:** Verwalte Teams mit Name, Farbe und konfigurierbaren Links.
- **App-Einstellungen:** Aktiviere/Deaktiviere die App, konfiguriere Sprachen, verwalte externe Links und schalte optionale Features frei (Räumung, Älteste).
- **Firebase Auth:** Administratoren melden sich per E-Mail/Passwort an.
- **Mehrere Instanzen (Tenants):** Jeder Admin bewirtschaftet seine eigenen Teams; alle Daten sind pro Instanz getrennt.
- **Sysadmin-Dashboard:** Ein Systemadministrator sieht alle Instanzen, legt neue an und lädt Admins per Einladungscode ein.
- **Responsive Design:** Optimiert für Desktop und Mobilgeräte.

## Technologie-Stack

| Technologie  | Zweck |
|---|---|
| [Next.js](https://nextjs.org/) 15 (App Router) | React-Framework |
| [React](https://react.dev/) 19 | UI-Bibliothek |
| [Firebase Firestore](https://firebase.google.com/) | Echtzeit-Datenbank |
| [Firebase Auth](https://firebase.google.com/) | Authentifizierung |
| [Tailwind CSS](https://tailwindcss.com/) 4 | Styling |
| [FlyonUI](https://flyonui.com/) | UI-Komponenten |
| [Flatpickr](https://flatpickr.js.org/) | Datums-/Zeitpicker |
| [jsPDF](https://github.com/parallax/jsPDF) | PDF-Export |
| [PapaParse](https://www.papaparse.com/) | CSV-Parsing |
| [Tiptap](https://tiptap.dev/) | Rich-Text-Editor |
| [Iconify (Tabler Icons)](https://iconify.design/) | Icons |

## Erste Schritte

### Voraussetzungen

- Node.js 18+
- npm, yarn, pnpm oder bun
- Git
- Ein Firebase-Projekt (kostenloser Tarif reicht)

### Lokale Einrichtung

1. **Repository klonen:**
   ```bash
   git clone <REPO-URL>
   cd schichtplan
   ```

2. **Abhängigkeiten installieren:**
   ```bash
   npm install
   ```

3. **Umgebungsvariablen konfigurieren:**
   - Kopiere `.env.example` nach `.env.local`
   - Trage deine Firebase-Konfiguration und dein Admin-Passwort ein:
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

4. **Entwicklungsserver starten:**
   ```bash
   npm run dev
   ```

5. Im Browser unter [http://localhost:3000](http://localhost:3000) öffnen.

### Firebase einrichten

1. Erstelle ein Projekt in der [Firebase Console](https://console.firebase.google.com/).
2. Füge eine Web-App hinzu und kopiere die Konfigurationsdaten.
3. Aktiviere **Firestore Database** (Startmodus: Produktion).
4. Aktiviere **Authentication** > Sign-in-Method > **E-Mail/Passwort**.
5. **Datenmodell (multi-tenant):** Die Daten liegen nicht mehr in Root-Collections, sondern pro Instanz:
   ```
   users/{uid}                              { email, tenantId, role }
   invites/{code}                           { tenantId, role, email, usedBy? }
   tenants/{tenantId}                       { appName, createdAt }
   tenants/{tenantId}/mitarbeiter/{id}
   tenants/{tenantId}/position/{id}
   tenants/{tenantId}/team/{id}
   tenants/{tenantId}/settings/app_settings
   ```
   Rollen: `sysadmin` (sieht alles, lädt Admins ein), `admin` (eine Instanz), `member`.
   Das Mitarbeiter-Passwort wird nur als SHA-256-Hash gespeichert (`appPasswordHash`).

6. **Sicherheitsregeln:** Den Inhalt von [`firestore.rules`](./firestore.rules) in die Firebase Console kopieren (Firestore > Regeln) und veröffentlichen. Die Regeln erzwingen die Trennung der Instanzen und dass neue Konten nur über eine gültige Einladung angelegt werden können.

7. **Ersten Sysadmin anlegen (bootstrap):**
   - In Firestore eine Einladung anlegen: Collection `invites`, Dokument-ID = geheimer Code (z. B. `bootstrap-...`), Felder:
     `tenantId` = `"sysadmin"`, `role` = `"sysadmin"`, `email` = `<deine E-Mail>`, `createdAt` = Zeitstempel.
   - `/admin-registrieren?code=<code>` öffnen, E-Mail/Passwort eingeben — das Firebase-Konto wird dabei automatisch angelegt.
   - Nach der Registrierung über **Admin → Anmelden** einloggen. Das Dashboard liegt unter `/sysadmin`.
   - Dort können weitere Instanzen und Admins angelegt werden.
   - Alte Daten aus der bisherigen Single-Instance-Version können unter `/migration` in eine Instanz kopiert werden.

8. **Mitarbeiter-Zugang:** Die Admins teilen pro Instanz einen Link mit `?tenant=<tenantId>` (und ggf. `?password=...`). Ohne Firebase-Konto geben Besucher Zugangscode + Passwort ein.
   > Hinweis: Der `tenantId` fungiert als Zugangscode; die Daten einer Instanz sind dadurch für Gäste lesbar, die den Code kennen. **Schreibzugriff haben ausschließlich Admins/Sysadmins der jeweiligen Instanz.** Wer vollständig abgesicherte Leserechte braucht, sollte Gäste künftig auf Firebase-Accounts (Rolle `member`) umstellen.

### Lokale Entwicklung ohne Firebase-Login

`.env.local` enthält vorbereitet `NEXT_PUBLIC_DEV_MODE=true` und drei feste Testkonten
(`sysadmin@test.local`, `admin1@test.local`, `admin2@test.local`, alle `DevPass123!`).
Die App meldet sich beim Start automatisch an; unten links kannst du zwischen den
drei Identitäten umschalten.

**Einmalige Einrichtung (ganz ohne Einladung):**

Die drei Auth-Konten existieren bereits in Firebase. Du musst ihnen nur in
Firestore die Rollen geben — die Console umgeht die Sicherheitsregeln:

1. **Firebase Console → Authentication → Users:** Bei jedem der drei Konten
   über das ⋮-Menü → **„Passwort zurücksetzen"** → `DevPass123!` setzen.
2. In derselben Liste die **UID** jedes Users kopieren.
3. **Firebase Console → Firestore Database → Daten:** Sammlung `users` anlegen
   (falls noch nicht da) und drei Dokumente hinzufügen:

   | Dokument-ID | Felder |
   |---|---|
   | UID von `sysadmin@test.local` | `email` = `sysadmin@test.local`, `tenantId` = `sysadmin`, `role` = `sysadmin` |
   | UID von `admin1@test.local` | `email` = `admin1@test.local`, `tenantId` = `test-team-1`, `role` = `admin` |
   | UID von `admin2@test.local` | `email` = `admin2@test.local`, `tenantId` = `test-team-2`, `role` = `admin` |

4. Browser neu laden. Der Auto-Login meldet jetzt automatisch an; unten links
   kannst du zwischen `Sysadmin`, `Admin 1` und `Admin 2` wechseln.

Ab jetzt genügt `npm run dev` — kein manuelles Login mehr nötig.

> **Wichtig:** `NEXT_PUBLIC_DEV_MODE` und `NEXT_PUBLIC_DEV_ACCOUNTS` dürfen
> **nie** bei Vercel gesetzt werden (die Werte stehen im Browser-Bundle).
> Zusätzlich wirkt der Auto-Login nur auf `localhost` / `127.0.0.1`.

### Deployment auf Vercel

1. Push den Code auf GitHub/GitLab.
2. Gehe zu [vercel.com/new](https://vercel.com/new) und importiere das Repository.
3. Füge unter **Environment Variables** alle `NEXT_PUBLIC_*` Variablen aus `.env.local` hinzu.
4. Klicke **Deploy** – fertig.

## Lizenz

MIT
