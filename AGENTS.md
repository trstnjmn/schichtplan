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
- Eigene i18n in `app/lib/i18n.tsx` mit `messages/{de,en,ru}.json` (kein `next-intl`).
- Kein automatisiertes Test-Setup; Änderungen im Browser prüfen.

## Kommandos

- `npm run dev`, `npm run build`, `npm run start`.
- Storybook: `npm run storybook` (http://localhost:6006), `npm run build-storybook` (Artefakt `storybook-static/`). Stories liegen als `*.stories.tsx` neben den Komponenten. `.storybook/main.ts` ersetzt Firebase/`TenantProvider`/`DataProvider` und die `get*`-Adapter durch Mocks, `.storybook/fixtures.ts` liefert Beispieldaten, `.storybook/preview.tsx` bietet Toolbar-Globals `theme`, `locale` und `role`. Neue Komponenten bekommen eine Story.
- Lint: `npx eslint .` – das Script `npm run lint` verweist noch auf das unter Next 16 nicht mehr gültige `next lint`.
- Vor Änderungen an Next-APIs/-Conventions die lokale Doku unter `node_modules/next/dist/docs/01-app/` lesen.

## Architektur / wichtige Dateien

- `app/page.tsx` redirectet auf `/meine-schichten`. Für alle Nutzer sichtbar (bei Freigabe): `/meine-schichten`, `/uebersicht/zeitstrahl`, `/uebersicht/schichten`, `/uebersicht/statistik`.
- Admin-only via `AdminGate`: `/einsatzplan`, `/mitarbeiter`, `/settings`, `/uebersicht/parkausweise`. `/schichten` nutzt `PlanningGate` (Admin **oder** Hauptordner); die Seite blendet für Hauptordner alle Positions-Änderungen aus und erlaubt nur Zuweisungen. Systemseiten: `/sysadmin`, `/migration`, `/admin-registrieren`.
- `app/components/ClientShell.tsx` enthält das Zugangs-Gate (Zugangscode + Passwort-Hash), das Admin-Login und den Dev-Modus. `app/layout.tsx` ist nur der Einstieg.
- `app/lib/TenantProvider.tsx`: Firebase-Auth, Rollen (`sysadmin`/`admin`/`hauptordner`/`member`), Tenant-Override. `app/lib/DataProvider.tsx`: zentrale `onSnapshot`-Listener für Mitarbeiter/Positionen/Teams/Settings.
- Rolle `hauptordner`: darf `/schichten` öffnen und dort nur das Feld `assignments` ändern (`firestore.rules` erlaubt nur diesen Update-Pfad). Keine Positionen/Mitarbeiter/Einstellungen verwalten.
- Firestore-Pfade immer über `app/lib/firestorePaths.ts`: `tenants/{tenantId}/{mitarbeiter,position,team,settings,public}` sowie global `users` und `invites`. Root-Collections `mitarbeiter`/`position`/`team`/`settings` gibt es nur als Legacy für `/migration`.
- Serverseitige Admin-Operationen: `app/lib/firebaseAdmin.ts` + `app/lib/requireSysadmin.ts` + Routes `/api/admin/users` und `/api/admin/users/reset-password` (Sysadmin-Panel `/sysadmin/users`). `FIREBASE_SERVICE_ACCOUNT` ist serverseitig – niemals `NEXT_PUBLIC_` prefixen.
- Adapter in `app/lib/get*.ts` normieren Firestore-Docs in die Typen aus `app/lib/types.ts`. Achtung: `DataProvider` nutzt `getPositions.ts`; `getPosition.ts` ist der korrektere, aber ungenutzte Adapter – nicht unbedacht umstellen.
- UI-Texte liegen in `messages/de.json` (plus `en`/`ru`); neue Labels dort ergänzen statt hart zu codieren.

## Konventionen

- Deutsche Fachbegriffe beibehalten (`Mitarbeiter`, `Position`, `Schicht`, `Dauerposition`, `Freigabe-Link`, `Zugangscode`).
- Keine Klartext-Passwörter in Firestore, URLs oder Logs. `appPassword` in `AppSettings` ist deprecated; nur `appPasswordHash` verwenden.
- `firestore.rules` ist die eigentliche Sicherheitsgrenze; clientseitige Gates (`AdminGate`, Login-Card) sind nur Komfort. Änderungen an Regeln immer auf Tenant-Isolation und Rollen prüfen.
- Bei Feature-Änderungen Doku mitziehen: `README.md`, `ANLEITUNG_BENUTZER.md`, `ANLEITUNG_HAUPTORDNER.md`, `ANLEITUNG_ADMIN.md`, `ANLEITUNG_SYSADMIN.md`, `.github/copilot-instructions.md` und `messages/*.json`.
- **OpenSpec** ist seit 2026-12-10 für geplante Änderungen eingerichtet: `openspec/config.yaml` enthält den Projektkontext, `openspec/specs/` die fachlichen Soll-Regeln, `openspec/changes/` laufende Änderungen. Workflows: `/openspec-propose`, `/openspec-apply-change`, `/openspec-archive-change`. Specs = Fachverhalten, Bedienung bleibt in `README.md`/`ANLEITUNG_*.md` – keine Doppelpflege. Die Skills liegen global unter `~/.agents/skills/` (nicht im Repo), committet wird nur `openspec/`.
- Als *vorgesehen* dokumentierte Funktionen (Räumungshelfer, Räumungsposition, Toggles „Räumung aktiv"/„Älteste aktiv") sind noch nicht implementiert – nicht als aktuellen Stand behandeln, aber in der Doku erhalten.
- Performance: keine Firestore-Listener pro Listenelement; teure Berechnungen in `useMemo`; keine Seiteneffekte in State-Updatern; `DataProvider` zentral nutzen.
- Kleine, fokussierte Änderungen; `.env.local` und Dev-Zugänge nie committen oder auf Vercel setzen.
- **Regelmäßig committen:** Nach jeder abgeschlossenen, in sich stimmigen Änderung einen eigenen Commit erstellen (ein logischer Schritt = ein Commit), nicht mehrere unabhängige Änderungen sammeln und keine Änderung ungecommittet liegen lassen. Vor dem Commit `npx tsc --noEmit` und `npx eslint .` laufen lassen; bei UI-Änderungen zusätzlich `npm run build`. Pushen nur auf ausdrückliche Anfrage.

## Bekannte Baustellen (Stand 2026-12-08, noch nicht behoben)

- `firestore.rules:67–69`: Mandantensammlungen öffentlich lesbar; das Passwort-Gate in `ClientShell.tsx` ist rein clientseitig.
- `firestore.rules`: Admin-Invites sind inzwischen auf `admin`/`hauptordner` begrenzt (vorher Eskalation zu `sysadmin` möglich); generelle Leserechte auf Mandantensammlungen weiterhin offen.
- `app/lib/password.ts:17`: `matchesPassword()` gibt bei fehlendem Hash `true` zurück; Hash ungesalzen und öffentlich lesbar.
- `getPositions.ts` normalisiert Legacy-Docs nicht wie `getPosition.ts` → Verlust von Zuweisungen beim Einlesen.
- `useTime.ts` wird von fünf Stellen (u. a. jeder Mitarbeiterkarte) abonniert → Minuten-Tick mit Re-Render-Kosten; die Verfügbarkeitsberechnung in `/schichten` ist inzwischen gecacht.

