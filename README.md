# Schichtplan – Dienstplan-App für den Service-Department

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

   NEXT_PUBLIC_APP_PASSWORD=DeinPasswort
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
5. Lege in der Firestore folgende Collections an:
   - `team` – Dokumente mit Feldern `team` (string), `color` (string), `links` (array)
   - `mitarbeiter` – Mitarbeiterdokumente
   - `position` – Positionsdokumente
   - `settings` – Ein Dokument `app_settings` mit Feldern `active`, `appName`, etc.

6. **Sicherheitsregeln** anpassen (Firestore > Regeln):
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /{document=**} {
         allow read: if true;
         allow write: if request.auth != null;
       }
     }
   }
   ```
   > Für Produktion empfehlen sich granularere Regeln.

### Deployment auf Vercel

1. Push den Code auf GitHub/GitLab.
2. Gehe zu [vercel.com/new](https://vercel.com/new) und importiere das Repository.
3. Füge unter **Environment Variables** alle `NEXT_PUBLIC_*` Variablen aus `.env.local` hinzu.
4. Klicke **Deploy** – fertig.

## Lizenz

MIT
