<!-- Copilot / AI agent instructions for the schichtplan repo -->
# Project-specific guidance for automated coding agents

Be concise and make small, safe edits. This file highlights the repository's architecture, conventions, and important files so an AI agent can be productive immediately.

- Runtime and build
  - This is a Next.js app (see `package.json`). Use the project scripts: `npm run dev`, `npm run build`, `npm run start`, and `npm run lint`.
  - Node 18+ is expected. The project uses Next (v15.x), React 19, and TypeScript (strict mode).

- App architecture (big picture)
  - Uses the Next `app/` router. Entrypoint UI and client gating live in `app/layout.tsx`.
  - UI components are in `app/components/` and page UIs under feature folders like `app/mitarbeiter/`, `app/schichten/`, `app/settings/`.
  - Client-side Firebase integration lives in `app/lib/firebase.ts`. Firestore reads use real-time listeners (see `app/lib/getMitarbeiter.ts`).
  - Data collections used by the app: at least `mitarbeiter`, `team`, and `position` (look for these names in `app/lib/*`).

- Important conventions and patterns
  - Files using React hooks or browser APIs are explicit client components via `'use client'` at the top of the file (e.g. `app/mitarbeiter/page.tsx`).
  - Environment variables intended for the browser are prefixed with `NEXT_PUBLIC_`. The app also uses a client-side app password: `NEXT_PUBLIC_APP_PASSWORD` (see `app/layout.tsx`).
  - Path alias: `@/` maps to project root (configured in `tsconfig.json`). Use `@/app/...` imports when editing.
  - Naming is German-heavy (e.g. `mitarbeiter`, `verfuegbareSchichten`, `raeumungsposition`) — preserve these terms to avoid confusion.
  - Tailwind + daisyUI classes are used throughout. Keep styling class patterns consistent.

- Firebase and data flow notes (critical)
  - Initialization: `app/lib/firebase.ts` uses modular Firebase imports (`@firebase/*`) and initializes the app using `NEXT_PUBLIC_*` env vars. Do not move secrets into client code.
  - Real-time listeners: functions like `getMitarbeiter` use `onSnapshot` to listen to Firestore updates and adapt documents to the app's TypeScript types. Example: `getMitarbeiter(callback)` maps Firestore docs into `Mitarbeiter` objects (see `app/lib/getMitarbeiter.ts`).
  - Collections and field shapes:
  ```typescript
  // Collection: 'mitarbeiter'
  interface Mitarbeiter {
    mitarbeiterId?: string;          // Document ID
    name: string;                    // Name of the employee
    extraschicht: boolean;           // Extra shift flag
    funk: boolean;                   // Radio position flag
    raeumungsposition: boolean;      // Evacuation helper flag
    elder: boolean;                  // Elder flag
    verfuegbareSchichten: Array<{    // Available shifts
      tag: string;                   // Day (e.g., "Samstag")
      timeSlots: Array<{
        von: string;                 // Start time (e.g., "08:00")
        bis: string;                 // End time (e.g., "12:00")
      }>;
      ganztagig?: boolean;          // Full day availability
    }>;
    details: string;                 // Additional notes
    team: string;                    // Team assignment (e.g., "Blau")
    languages: string[];             // Spoken languages
  }

  // Collection: 'team'
  interface Team {
    teamId: string;                  // Document ID
    team: string;                    // Team name (e.g., "Blau")
    links: Array<{                   // Related resources
      title: string;                 // Link description
      link: string;                  // URL
    }>;
  }

  // Collection: 'position'
  interface Position {
    positionsId?: string;           // Document ID
    position: string;               // Position name
    tags: Array<{                   // Shift days/times like verfuegbareSchichten
      tag: string;
      timeSlots: Array<{von: string; bis: string}>;
    }>;
    funk: boolean;                  // Requires radio
    raeumungsposition: boolean;     // Evacuation position
    elder: boolean;                 // Requires elder
    details: string;                // Position details
    team: string;                   // Assigned team
    mitarbeiter: string;            // Assigned employee ID
    wegweiser: string;              // Guide info
    wegweiserUrl: string;           // Guide URL
    language: string;               // Required language
    assignments?: {                 // Shift assignments
      [timeSlotKey: string]: {
        mitarbeiterId: string;
        parkausweisAbgegeben?: boolean;
        parkausweisErhalten?: boolean;
      };
    };
  }
  ```

- Auth and routing
  - The app uses a lightweight client-side password gate in `app/layout.tsx` that stores `isAuthenticated` in `localStorage`. Many pages also check Firebase `auth.onAuthStateChanged` to redirect to `/login` (see `app/mitarbeiter/page.tsx`).
  - If implementing server-only auth or server components, move secrets to non-`NEXT_PUBLIC_` env vars and adjust the layout gating accordingly.

- TypeScript and safety
  - `tsconfig.json` has `strict: true`. Keep explicit types and null/undefined guards when touching logic.
  - Use existing helper/adaptor patterns (e.g., `adaptMitarbeiterData` in `getMitarbeiter.ts`) to normalize Firestore documents before passing data into components.

- Quick examples (where to look)
  - Firebase init: `app/lib/firebase.ts`
  - Realtime listener + adapter: `app/lib/getMitarbeiter.ts`
  - Client-password gating and layout: `app/layout.tsx`
  - Employee administration UI: `app/mitarbeiter/page.tsx` and `app/mitarbeiter/MitarbeiterListe.tsx`

- How to make changes safely
  - Prefer small, focused PRs. Run `npm run dev` locally to verify UI changes.
  - Keep `.env.local` secrets out of commits. The README documents required `NEXT_PUBLIC_` keys.
  - Run `npm run lint` before committing. There are no automated tests in the repo—manual verification in the browser is expected.

If anything in this guidance is unclear or you want more examples (for example, data model samples or common component idioms), say which area to expand and I will iterate. 
