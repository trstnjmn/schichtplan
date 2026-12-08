<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Projekt: Schichtplan

Die folgenden Hinweise sind projektspezifisch und stehen bewusst **außerhalb** der von `next dev` verwalteten Blöcke. Diese Blöcke nicht manuell ändern – `next dev` schreibt sie beim Start aus `node_modules/next/dist/server/lib/generate-agent-files.js` neu.

## Realer Stack (Stand 2026-12-08)

- Next.js 16.5.1 (App Router), React 19, Node.js ≥ 22.23.4, npm ≥ 10, TypeScript `strict`.
- Tailwind CSS 4 + FlyonUI (`app/globals.css`), Iconify/Tabler. Kein daisyUI.
- Firebase 11 (Auth + Firestore), clientseitig initialisiert in `app/lib/firebase.ts`.
- Eigene i18n in `app/lib/i18n.tsx` mit `messages/{de,en,ru}.json`. `next-intl` ist gelistet, wird aber nicht verwendet.
- Kein automatisiertes Test-Setup; Änderungen im Browser prüfen.

## Kommandos

- `npm run dev`, `npm run build`, `npm run start`.
- Lint: `npx eslint .` – das Script `npm run lint` verweist noch auf das unter Next 16 nicht mehr gültige `next lint`.
- Vor Änderungen an Next-APIs/-Conventions die lokale Doku unter `node_modules/next/dist/docs/01-app/` lesen.

## Architektur / wichtige Dateien

- `app/page.tsx` redirectet auf `/meine-schichten`. Für alle Nutzer sichtbar (bei Freigabe): `/meine-schichten`, `/uebersicht/zeitstrahl`, `/uebersicht/schichten`, `/uebersicht/statistik`.
- Admin-only via `AdminGate`: `/einsatzplan`, `/schichten`, `/mitarbeiter`, `/settings`, `/uebersicht/parkausweise`. Systemseiten: `/sysadmin`, `/migration`, `/admin-registrieren`.
- `app/components/ClientShell.tsx` enthält das Zugangs-Gate (Zugangscode + Passwort-Hash), das Admin-Login und den Dev-Modus. `app/layout.tsx` ist nur der Einstieg.
- `app/lib/TenantProvider.tsx`: Firebase-Auth, Rollen (`sysadmin`/`admin`/`member`), Tenant-Override. `app/lib/DataProvider.tsx`: zentrale `onSnapshot`-Listener für Mitarbeiter/Positionen/Teams/Settings.
- Firestore-Pfade immer über `app/lib/firestorePaths.ts`: `tenants/{tenantId}/{mitarbeiter,position,team,settings,public}` sowie global `users` und `invites`. Root-Collections `mitarbeiter`/`position`/`team`/`settings` gibt es nur als Legacy für `/migration`.
- Adapter in `app/lib/get*.ts` normieren Firestore-Docs in die Typen aus `app/lib/types.ts`. Achtung: `DataProvider` nutzt `getPositions.ts`; `getPosition.ts` ist der korrektere, aber ungenutzte Adapter – nicht unbedacht umstellen.
- UI-Texte liegen in `messages/de.json` (plus `en`/`ru`); neue Labels dort ergänzen statt hart zu codieren.

## Konventionen

- Deutsche Fachbegriffe beibehalten (`Mitarbeiter`, `Position`, `Schicht`, `Dauerposition`, `Freigabe-Link`, `Zugangscode`).
- Keine Klartext-Passwörter in Firestore, URLs oder Logs. `appPassword` in `AppSettings` ist deprecated; nur `appPasswordHash` verwenden.
- `firestore.rules` ist die eigentliche Sicherheitsgrenze; clientseitige Gates (`AdminGate`, Login-Card) sind nur Komfort. Änderungen an Regeln immer auf Tenant-Isolation und Rollen prüfen.
- Bei Feature-Änderungen Doku mitziehen: `README.md`, `ANLEITUNG_BENUTZER.md`, `ANLEITUNG_ADMIN.md`, `ANLEITUNG_SYSADMIN.md`, `.github/copilot-instructions.md` und `messages/*.json`.
- Als *vorgesehen* dokumentierte Funktionen (Räumungshelfer, Räumungsposition, Toggles „Räumung aktiv"/„Älteste aktiv") sind noch nicht implementiert – nicht als aktuellen Stand behandeln, aber in der Doku erhalten.
- Performance: keine Firestore-Listener pro Listenelement; teure Berechnungen in `useMemo`; keine Seiteneffekte in State-Updatern; `DataProvider` zentral nutzen.
- Kleine, fokussierte Änderungen; `.env.local` und Dev-Zugänge nie committen oder auf Vercel setzen.

## Bekannte Baustellen (Stand 2026-12-08, noch nicht behoben)

- `firestore.rules:67–69`: Mandantensammlungen öffentlich lesbar; das Passwort-Gate in `ClientShell.tsx` ist rein clientseitig.
- `firestore.rules:44–48`: Admin-Invites können beliebige Rollen enthalten (Eskalation zu `sysadmin`).
- `app/lib/password.ts:17`: `matchesPassword()` gibt bei fehlendem Hash `true` zurück; Hash ungesalzen und öffentlich lesbar.
- `getPositions.ts` normalisiert Legacy-Docs nicht wie `getPosition.ts` → Verlust von Zuweisungen beim Einlesen.
- `useTime.ts` wird von fünf Stellen (u. a. jeder Mitarbeiterkarte) abonniert; `computeAvailableMitarbeiter` läuft im Render von `/schichten` → Re-Render-Kosten.

