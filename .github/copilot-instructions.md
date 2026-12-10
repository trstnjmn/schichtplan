<!-- Copilot / AI agent instructions for the schichtplan repo -->
# Project-specific guidance for automated coding agents

Be concise and make small, safe edits. This file highlights the repository's actual architecture, conventions, and important files so an AI agent can be productive immediately. The German `AGENTS.md` in the repo root carries additional project rules.

## Runtime and build

- Next.js 16.5.1 (App Router), React 19, Node.js ≥ 22.23.4, npm ≥ 10, TypeScript `strict`.
- Styling: Tailwind CSS 4 + FlyonUI (`app/globals.css`), Iconify/Tabler icons. There is no daisyUI dependency.
- Scripts: `npm run dev`, `npm run build`, `npm run start`. Use `npx eslint .` for linting – `npm run lint` still points to the removed `next lint` command.
- Storybook 11 (`@storybook/nextjs-vite`): `npm run storybook` (port 6006), `npm run build-storybook`. Stories are `*.stories.tsx` next to components. `.storybook/main.ts` aliases Firebase/TenantProvider/DataProvider and the `get*` adapters to mocks; `.storybook/fixtures.ts` holds sample data; `.storybook/preview.tsx` adds global `theme`, `locale` and `role` toolbar switches. Every component should have a story.
- No automated test suite; verify changes in the browser. Read `node_modules/next/dist/docs/01-app/` before changing Next.js APIs or conventions.

## App architecture

- `/` still redirects to `/meine-schichten`. `/landingPage` is the public presentation page (`app/components/PublicLanding.tsx`) and `/datenschutz` the public privacy page. `ClientShell` skips the access gate there and redirects visitors without account or `?tenant=` code to `/landingPage`; `?login=1` and `?tenant=...` keep the login gate reachable. Other pages (when released): `/meine-schichten`, `/uebersicht/zeitstrahl`, `/uebersicht/schichten`, `/uebersicht/statistik`. `/anleitung` shows the root `ANLEITUNG_*.md` files as role-based tabs (imported as text via `turbopack.rules` / webpack `asset/source` in `next.config.ts`, rendered with `react-markdown` + `remark-gfm`).
- Admin-only via `app/components/AdminGate.tsx`: `/einsatzplan`, `/mitarbeiter`, `/settings`, `/uebersicht/parkausweise`. `/schichten` uses `PlanningGate` (admin or `hauptordner`); the page hides all position mutations for `hauptordner`. System: `/sysadmin`, `/migration`, `/admin-registrieren`.
- `app/components/ClientShell.tsx` owns the guest password gate (tenant code + password hash), the admin login and dev auto-login. `app/layout.tsx` only mounts the shell.
- `app/lib/TenantProvider.tsx` holds Firebase auth, roles (`sysadmin` / `admin` / `hauptordner` / `member`) and the tenant override. `hauptordner` may open `/schichten` but Firestore only permits updating the `assignments` field for that role.
- `app/lib/DataProvider.tsx` owns the central `onSnapshot` listeners for employees, positions, teams and settings. Do not add per-card listeners.
- UI copy lives in `messages/{de,en,ru}.json` via `app/lib/i18n.tsx` (a custom context; no `next-intl`). Add new labels there instead of hardcoding them.
- Path alias `@/` maps to the project root (`tsconfig.json`).

## Firebase and data flow

- Initialization: `app/lib/firebase.ts` uses modular Firebase 11 imports and `NEXT_PUBLIC_*` env vars. Never move secrets into client code.
- All collection references come from `app/lib/firestorePaths.ts`: `tenants/{tenantId}/{mitarbeiter,position,team,settings,public}`, plus global `users` and `invites`. Root-level `mitarbeiter`/`position`/`team`/`settings` are legacy only, used by `/migration`.
- Server-only admin operations live in `app/lib/firebaseAdmin.ts` + `app/lib/requireSysadmin.ts` and the routes `/api/admin/users` and `/api/admin/users/reset-password` (panel `/sysadmin/users`). `FIREBASE_SERVICE_ACCOUNT` must never be a `NEXT_PUBLIC_*` variable.
- Adapters in `app/lib/get*.ts` normalize Firestore documents into the types from `app/lib/types.ts`. Note: `DataProvider` currently uses `getPositions.ts`; `getPosition.ts` is the more complete but unused adapter – do not swap blindly.
- `tenants/{tenantId}/public/access` holds `appPasswordHash` and is publicly readable by design; the guest gate in `ClientShell.tsx` is client-side only. `firestore.rules` is the real security boundary – always check tenant isolation and roles when touching it.
- Never store plaintext passwords (`appPassword` is deprecated), in URLs, or in logs.

```typescript
interface Mitarbeiter {
  mitarbeiterId?: string;
  name: string;
  extraschicht: boolean;
  funk: boolean;
  elder: boolean;
  verfuegbareSchichten: DayWithTimeSlots[];
  details: string;
  team: string;
  languages: string[];
}

interface Position {
  positionsId?: string;
  position: string;
  tags: DayWithTimeSlots[];
  funk: boolean;
  elder: boolean;
  sitzplatz: boolean;       // UI label: "Dauerposition"
  openEnd?: boolean;
  details: string;
  team: string;
  mitarbeiter: string;
  wegweiser: string;
  wegweiserUrl: string;
  language: string;
  assignments?: { [timeSlotKey: string]: { mitarbeiterId: string; parkausweisAbgegeben?: boolean; parkausweisErhalten?: boolean } };
}

interface Teams { teamId: string; team: string; links: { title: string; link: string }[]; color?: string }

interface AppSettings {
  active: boolean;
  appName: string;
  languages: string[];
  links: { title: string; link: string }[];
  activeDays: string[];
  startDate?: string;
  endDate?: string;
  parkausweisLimit?: string;
  appPasswordHash?: string;
  appPassword?: string; // deprecated
  offeneSchichtenProMitarbeiter?: number; // staff-demand divisor in statistics, default 3
}
```

## Conventions

- Keep German domain terms (`Mitarbeiter`, `Position`, `Schicht`, `Dauerposition`, `Freigabe-Link`, `Zugangscode`). `sitzplatz` is shown as `Dauerposition`. Räumungshelfer / `raeumungsposition` and the toggles „Räumung aktiv" / „Älteste aktiv" are planned features, not present in the current code; docs mark them as *vorgesehen*.
- Use explicit types and null guards (`strict: true`).
- Keep expensive work in `useMemo`; never put side effects (Firestore writes, modals) inside state updater functions.
- Rich-text `info` fields exist on teams (`Teams.info`, edited in `AddTeam.tsx`) and for the whole department (`AppSettings.info`, edited in `AppSettings.tsx`). Both use `ClientTipTap`/`TipTap` and are rendered with `RichTextContent`. Department info is additionally mirrored to `tenants/{id}/public/access.info` because ordinary users cannot read the settings doc; `DataProvider` exposes it as `instanceInfo`. Only render info cards when `hasRichTextContent()` is true.
- `/abteilung` is linked from the sidebar for `isAdmin || isHauptordner`. The external links (`settings.links`) are NOT rendered in `Header.tsx` (desktop or drawer); they appear in the collapsible "Information zu meiner Abteilung" card on `/meine-schichten`, which is shown when the info text or any links exist. `/uebersicht/parkausweise` uses `DepartmentGate` and `canEdit = isAdmin || isHauptordner`; no rules change needed (existing `position.assignments` grant covers the park-pass checkboxes).
- `users/{uid}.name` is the display name for sysadmin/admin/hauptordner: entered at registration (`/api/register`, prefilled from invite), editable by sysadmin in `/sysadmin/users` via PATCH `/api/admin/users` with `{ uid, name }`. The sysadmin API also joins `tenants/{id}.appName` for the department column. Registration is server-side (Admin SDK), so rules do not apply; `create` keys still include `name`.
- `/abteilung` bundles team management, department info and external links. `DepartmentGate` allows `isAdmin || isHauptordner`; hauptordner get `TeamsList limited` / `AddTeam limited` (info + team links, no add/delete/name/color) and may also edit the department links. Firestore rules allow hauptordner updates only to `settings.info`/`settings.links`, `public/access.info` and `team.info`/`team.links` via `affectedKeys().hasOnly([...])`. `/mitarbeiter` uses `DepartmentGate` with `MitarbeiterListe readOnly` for hauptordner.
- When features change, update `README.md`, `ANLEITUNG_BENUTZER.md`, `ANLEITUNG_HAUPTORDNER.md`, `ANLEITUNG_ADMIN.md`, `ANLEITUNG_SYSADMIN.md`, this file and the `messages/*.json` keys together.
- Theme: `data-theme="jworg"` stays on `<html>`; light/dark are selected via `data-mode` (inline script in `app/layout.tsx` + `ThemeSwitcher`, stored in `localStorage.theme-mode`). Use theme tokens (`text-muted`, `text-success`, `text-error`, `text-warning`, `text-base-content/70`) instead of fixed gray/status Tailwind colors so both themes keep sufficient contrast.
- Accessibility: use the `useDialogA11y` hook for dialogs (Escape, focus trap, focus restore) plus `role="dialog"`/`aria-modal`/`aria-labelledby`; prefer real `<button>` for clickable cards; label inputs/selects; add `aria-pressed` for toggle filters and live regions for dynamic messages. Keep the skip link and `main#main-content` landmark intact.
- Keep `.env.local` and dev accounts out of commits and never set dev variables on Vercel.

## Known issues (as of 2026-12-08, not yet fixed)

- `firestore.rules` allows unauthenticated reads of tenant `mitarbeiter`/`position`/`team`; invite documents accept arbitrary roles (sysadmin escalation risk).
- `matchesPassword()` returns `true` when no hash is stored; the SHA-256 hash is unsalted and publicly readable.
- `getPositions.ts` loses legacy assignments; `useTime.ts` triggers a full planning re-render every minute; `computeAvailableMitarbeiter` runs in render on `/schichten`.

## OpenSpec (spec-driven workflow)

- OpenSpec 2.x is set up for planned changes. `openspec/config.yaml` holds the project context and rules; `openspec/specs/` holds the current behavioral contracts; `openspec/changes/` holds in-flight deltas.
- When a change is planned with specs, use `/openspec-propose`, `/openspec-apply-change` and `/openspec-archive-change`. Read the relevant spec before changing behavior it covers.
- Specs cover behavioral rules only. User-facing docs stay in README.md and `ANLEITUNG_*.md`; features marked *vorgesehen* (Räumungshelfer, Räumungsposition, "Räumung aktiv"/"Älteste aktiv") are not part of the implemented baseline.
- Skills are installed machine-globally in `~/.agents/skills/` and are not committed; only `openspec/` is versioned.

## Making changes safely

- Commit regularly: one logical change = one commit. Do not leave changes uncommitted or bundle unrelated changes into a single commit.
- Before committing run `npx tsc --noEmit` and `npx eslint .`; for UI changes also `npm run build` and verify in the browser (`npm run dev`). Push only on explicit request.
- Prefer small, focused commits.
- If anything here is unclear, say which area to expand.
