# Schichtplan 2.0 — Vollständiges Neuschreib-Prompt

## 1. Projektübersicht

Erstelle eine moderne **Schichtplanungs-Webapplikation** ("Schichtplan") für die Koordination von Mitarbeitern bei mehrtägigen Veranstaltungen (typischerweise Freitag–Sonntag). Die App wird primär für Jehovas Zeugen Kongresse eingesetzt, soll aber als generisches Mehrpersonen-Schichtplanungstool konzipiert sein.

Die App muss **multi-tenant** funktionieren: Mehrere Firmen/Organisationen können die gleiche Instanz nutzen und sehen jeweils nur ihre eigenen Daten.

---

## 2. Tech-Stack

| Layer | Technologie | Begründung |
|---|---|---|
| **Framework** | Next.js 15 (App Router) | SSR/SSG, Server Actions, Middleware für Tenant-Isolation |
| **Sprache** | TypeScript (strict) | Typsicherheit für komplexe Datenmodelle |
| **UI** | React 19 | Server Components + Client Components |
| **Styling** | Tailwind CSS 4 + shadcn/ui | Modernes, anpassbares Design-System, besser als FlyonUI |
| **Icons** | Lucide React (via shadcn) | Leichtgewichtig, konsistent |
| **Datenbank** | PostgreSQL | Relational, robust, ideal für Multi-Tenant mit Row-Level Security |
| **ORM** | Drizzle ORM | Typsicher, performant, SQL-nah, ideal mit PostgreSQL |
| **Auth** | NextAuth.js (Auth.js v5) | Session-basiert, mehrere Provider, Rollen-System |
| **API** | Next.js Server Actions + Route Handlers | Kein separates Backend nötig |
| **Email** | Resend oder Amazon SES | Transaktions-Emails (Einladungen, Benachrichtigungen) |
| **WhatsApp** | WhatsApp Business API (via Twilio oder direct Cloud API) | Optional: Push-Benachrichtigungen |
| **Deployment** | Vercel + Neon/Supabase (PostgreSQL) | Serverlos, skaliert automatisch |
| **Validierung** | Zod | Schema-Validierung für Forms und API |
| **State** | Server State via Server Components, minimales Client State | Reduziert Client-Komplexität |
| **Kalender** | Eigenbau oder `react-big-calendar` | Für Schichtübersicht |

---

## 3. Multi-Tenant Architektur

### 3.1 Tenant-Modell
- **Shared Database, Shared Schema** mit `organizationId` auf jeder Tabelle
- Jede Organisation hat eigene: Mitarbeiter, Positionen, Teams, Settings
- Tenant-Isolation über **Row-Level Security (RLS)** in PostgreSQL + Middleware

### 3.2 Tenant-Routing
- **Pfad-basiert**: `/org/[slug]/...` — Einfach zu handhaben, kein DNS-Setup nötig
- Next.js Middleware extrahiert den Slug, lädt Tenant-Config, prüft Aktivstatus

### 3.3 Datenbank-Schema (Drizzle)

```typescript
// organisations
{
  id: uuid (PK)
  name: string
  slug: string (unique)
  logoUrl?: string
  plan: 'free' | 'pro' | 'enterprise'
  isActive: boolean
  settings: jsonb // app-spezifische Settings
  createdAt: timestamp
  updatedAt: timestamp
}

// users (Auth + Profil)
{
  id: uuid (PK)
  email: string (unique)
  name: string
  passwordHash?: string // für Email-Passwort-Login
  avatarUrl?: string
  phone?: string // für WhatsApp-Benachrichtigungen
  emailNotifications: boolean (default true)
  whatsappNotifications: boolean (default false)
  createdAt: timestamp
}

// organization_members (Zuordnung User ↔ Org + Rolle)
{
  id: uuid (PK)
  organizationId: uuid (FK → organisations)
  userId: uuid (FK → users)
  role: 'owner' | 'admin' | 'member' | 'viewer'
  invitedAt?: timestamp
  joinedAt?: timestamp
}

// mitarbeiter (Organisation-spezifische Mitarbeiter)
{
  id: uuid (PK)
  organizationId: uuid (FK → organisations, RLS)
  userId?: uuid (FK → users) // optional: verknüpft mit Login-Account
  name: string
  team?: string
  languages: text[]
  verfuegbareSchichten: jsonb // [{tag, timeSlots: [{von, bis}], ganztagig}]
  funk: boolean (default false)
  raeumungsposition: boolean (default false)
  elder: boolean (default false)
  extraschicht: boolean (default false)
  details?: text
  createdAt: timestamp
  updatedAt: timestamp
}

// positionen
{
  id: uuid (PK)
  organizationId: uuid (FK → organisations, RLS)
  position: string // Positionsname
  team?: string
  language?: string
  tags: jsonb // [{tag, timeSlots: [{von, bis}]}]
  funk: boolean (default false)
  raeumungsposition: boolean (default false)
  elder: boolean (default false)
  sitzplatz: boolean (default false)
  details?: text // Rich Text (Markdown)
  wegweiser?: string
  wegweiserUrl?: string
  createdAt: timestamp
  updatedAt: timestamp
}

// assignments (Schichtzuweisungen)
{
  id: uuid (PK)
  organizationId: uuid (FK → organisations, RLS)
  positionId: uuid (FK → positionen)
  mitarbeiterId: uuid (FK → mitarbeiter)
  tag: string // 'Freitag' | 'Samstag' | 'Sonntag'
  timeSlotKey: string // z.B. "08:00-12:00"
  parkausweisAbgegeben: boolean (default false)
  parkausweisErhalten: boolean (default false)
  createdAt: timestamp
}

// teams
{
  id: uuid (PK)
  organizationId: uuid (FK → organisations, RLS)
  name: string
  color: string // Hex-Farbe
  links: jsonb // [{title, url}]
  createdAt: timestamp
}

// notifications (Benachrichtigungs-Log)
{
  id: uuid (PK)
  organizationId: uuid (FK → organisations)
  mitarbeiterId: uuid (FK → mitarbeiter)
  userId?: uuid (FK → users)
  type: 'email' | 'whatsapp'
  channel: 'assignment' | 'change' | 'reminder' | 'cancellation'
  subject: string
  body: text
  sentAt: timestamp
  status: 'sent' | 'failed' | 'pending'
}

// events (Veranstaltungen/Mehrtages-Events)
{
  id: uuid (PK)
  organizationId: uuid (FK → organisations, RLS)
  name: string
  days: jsonb // [{name: 'Freitag', date: '2026-07-24'}]
  isActive: boolean (default true)
  createdAt: timestamp
}
```

### 3.4 Row-Level Security (RLS)

```sql
-- Jede Tabelle mit organizationId bekommt eine RLS-Policy:
CREATE POLICY org_isolation ON mitarbeiter
  USING (organizationId = current_setting('app.current_org')::uuid);

-- Alle Queries automatisch nach org filtern:
-- Das Drizzle-Schema enforcebt dies über Middleware + Helper
```

---

## 4. Rollen-System

| Rolle | Berechtigungen |
|---|---|
| **Owner** | Alles + Organisation löschen + Owner-Rolle übertragen |
| **Admin** | CRUD für Mitarbeiter, Positionen, Teams, Settings, Import/Export, Backup |
| **Member** | Schichten zuweisen, Übersichten sehen,自己的 Daten bearbeiten |
| **Viewer** | Nur lesen: Einsatzplan, Übersichten, Statistiken |

---

## 5. Kernfunktionen

### 5.1 Authentifizierung & Benutzerverwaltung
- **Login**: Email + Passwort (Primary), optional: Google OAuth
- **Registrierung**: Account erstellen → Organisation anlegen oder beitreten
- **Einladung**: Admin lädt Mitglieder per Email ein (Token-basiert)
- **Profil**: Name, Email, Telefon (für WhatsApp), Benachrichtigungs-Präferenzen
- **Passwort-Reset**: Via Email

### 5.2 Organisations-Management
- Organisation anlegen (bei Registrierung)
- Name, Logo, Slug konfigurieren
- Mitglieder verwalten (einladen, Rollen ändern, entfernen)
- Plan & Billing (optional für später)

### 5.3 Mitarbeiter-Verwaltung
- **CRUD**: Name, Team, Sprachen, Verfügbarkeit (pro Tag + Zeitfenster), Qualifikationen (Funk, Räumungshelfer, Ältester, Extraschicht), Details
- **Filterung**: Nach Team, Sprache, Qualifikation, Suchbegriff
- **Pagination**: Für große Listen
- **CSV/TSV Import**: Mitarbeiter aus Datei importieren
- **CSV Export**: Mitarbeiterliste exportieren
- **Zuordnung zu User-Account**: Mitarbeiter kann mit Login-Account verknüpft werden (für eigenes Dashboard)

### 5.4 Positions- & Schichtenverwaltung
- **CRUD**: Positionsname, Team, Sprache, Zeitfenster (pro Tag), Qualifikationsanforderungen, Details (Markdown/WYSIWYG), Wegweiser
- **Tag-System**: Freitag, Samstag, Sonntag (konfigurierbar)
- **Zeitfenster**: Pro Tag individuelle Zeitbereiche definieren
- **Rich-Text Details**: Markdown-Editor für Positionsbeschreibungen

### 5.5 Schichtzuweisung (Admin)
- **Manuelle Zuweisung**: Mitarbeiter auf Position+Zeitslot ziehen
- **Validierung** (automatisch):
  - Team-Match (Position muss zum Team passen)
  - Qualifikations-Match (Funk, Räumung, etc.)
  - Zeitliche Verfügbarkeit (Mitarbeiter muss im Zeitfenster verfügbar sein)
  - Keine Überschneidungen (kein Doppelbelegung)
  - Sprach-Match (Warnung bei Mismatch, kein Block)
- **Automatische Zuweisung** ("Zufällig zuweisen"):
  - Max. 2 Schichten pro Tag pro Person
  - Max. 5 Schichten über alle Tage verteilt
  - Keine Überschneidungen
  - Constraint Propagation: Schwerst-zu-besetzende Slots zuerst
  - Scoring: Kontinuität (+5), Team-Match (+1), Sprach-Mismatch (-3)
  - Sitzplatz-Positionen werden zuerst allokiert
- **Sprach-Filter** bei Auto-Zuweisung: Nur muttersprachliche Mitarbeiter

### 5.6 Einsatzplan (Mitarbeiter-Ansicht)
- **Kartenansicht**: Alle Mitarbeiter als Cards mit Zuweisungen
- **Favorit**: Mitarbeiter kann "favorisieren" → wird oben angeheftet
- **Aktive Schicht**: Grün hervorgehoben (aktuelle Zeit liegt im Slot)
- **Nächste Schicht**: Blau hervorgehoben (innerhalb von 60 Minuten)
- **Countdown**: Nächste Schicht wird angezeigt
- **Filter**: Nach Team, Sprache, Suche
- **Pagination**: Für große Teams

### 5.7 Übersichten (Read-Only)
- **Schichtübersicht**: Gruppiert nach Position, Tabelle mit allen Zeitslots und zugewiesenen Mitarbeitern
- **Parkausweis-Übersicht**: Frühschichten (vor konfigurierbarer Uhrzeit), Status ob Parkausweis abgegeben/erhalten
- **Räumungshelfer-Übersicht**: Positionen mit Räumungspflicht
- **Sitzplätze-Übersicht**: Sitzplatz-Positionen
- **Statistik-Dashboard**:
  - Personalbedarf vs. Verfügbarkeit pro Team
  - Offene vs. besetzte Schichten
  - Doppel-Schicht-Warnungen
  - Schichten pro Wochentag
  - Durchschnittliche Schichten pro Mitarbeiter
  - Funk/Älteste/Räumungshelfer-Abdeckung

### 5.8 Import & Export
- **Mitarbeiter Import**: CSV/TSV mit Trennzeichen-Erkennung
- **Positionen Import**: CSV/TSV
- **Export**: Mitarbeiter und Positionen als CSV/TSV
- **JSON Backup**: Kompletter Datenbank-Export aller Collections einer Organisation
- **JSON Restore**: Import mit Validierung

### 5.9 Bulk-Operationen
- Alle Zuweisungen löschen (mit Option: Sitzplatz-Zuweisungen beibehalten)
- Alle Positionen löschen
- Alle Mitarbeiter löschen
- Mit Bestätigungsdialogen für jede Operation

### 5.10 Benachrichtigungssystem (Optional)

#### E-Mail-Benachrichtigungen
- **Trigger**: Neue Zuweisung, Änderung, Stornierung, Erinnerung (24h vor Schicht)
- **Empfänger**: Mitarbeiter mit verknüpftem User-Account + aktiver Email-Benachrichtigung
- **Template**: Professionelles HTML-Email mit Schichtdetails
- **Log**: Alle gesendeten Benachrichtigungen werden geloggt

#### WhatsApp-Benachrichtigungen (Optional)
- Über WhatsApp Business API (Twilio oder direct)
- Gleiche Trigger wie Email
- Einfache Textnachrichten mit Schichtdetails
- Opt-in per User-Profil

#### Benachrichtigungs-Einstellungen (pro Organisation)
- Admin kann Benachrichtigungstypen aktivieren/deaktivieren
- Admin kann Templates anpassen
- Erinnerungs-Intervall konfigurieren (24h, 12h, 2h vor Schicht)

---

## 6. Design-Richtlinien

### 6.1 Visueller Stil
- **Modernes, cleanes Design** mit ausreichend Weißraum
- **Farbpalette**: Primärfarbe (konfigurierbar pro Organisation), neutrale Grautöne, Erfolg/Gelb/Info/Fehler für Status
- **shadcn/ui** als Component-Library: Schmale, elegante Elemente
- **Typography**: Inter (Google Font) als Hauptfont, Monospace für Code
- **Dark Mode**: Optional, Toggle in Header
- **Responsive**: Mobile-first, funktioniert auf Tablet und Desktop gleichermaßen

### 6.2 Navigation
- **Desktop**: Sidebar (links) mit Icons + Labels, einklappbar
- **Mobile**: Bottom Navigation oder Hamburger-Drawer
- **Breadcrumbs**: Für Tiefenavigation

### 6.3 Seiten-Layout

#### Dashboard (Startseite)
```
┌─────────────────────────────────────────┐
│  Header: Org-Name | Suche | User-Menü  │
├────────┬────────────────────────────────┤
│        │  Welcome Card                  │
│  Side  │  ┌──────────┐ ┌──────────┐    │
│  bar   │  │ Offene   │ │ Besetzte │    │
│        │  │ Schichten│ │ Schichten│    │
│        │  └──────────┘ └──────────┘    │
│        │  ┌──────────┐ ┌──────────┐    │
│        │  │ Mitarbeiter│ │ Nächste  │   │
│        │  │ Gesamt    │ │ Schicht  │   │
│        │  └──────────┘ └──────────┘    │
│        │                                │
│        │  Quick Actions:                │
│        │  [Mitarbeiter] [Positionen]    │
│        │  [Schichten]   [Statistik]     │
└────────┴────────────────────────────────┘
```

#### Einsatzplan (Mitarbeiter-Karten)
- Grid aus Cards (2–4 Spalten je nach Bildschirm)
- Jede Card zeigt: Name, Team (Farbbalken), aktuelle/nächste Schicht, Qualifikationen als Badges
- Favorit wird oben angeheftet mit Highlights
- Filter-Leiste oben: Team-Dropdown, Sprach-Dropdown, Suchfeld, Qualifikations-Filter

#### Schichtzuweisung (Admin)
- Zwei-Spalten-Layout: Links verfügbare Mitarbeiter, rechts Positionen mit Zeitslots
- Drag & Drop oder Klick-zum-Zuweisen
- Farbliche Hinterlegung: Grün = OK, Gelb = Warnung (z.B. Sprache), Rot = Blockiert
- Auto-Zuweisungs-Button mit Fortschrittsanzeige

#### Übersichten
- Tabellarisch mit Gruppierung nach Position/Tag
- Farbliche Markierungen für Status (aktiv, kommend, leer)
- Sticky Headers für horizontales Scrollen

### 6.4 Komponenten-Muster
- **Cards**: Abgerundete Ecken (rounded-xl), dezenter Schatten, Farbbalken für Team
- **Badges**: Für Qualifikationen (Funk, Räumung, etc.) in unterschiedlichen Farben
- **Modals**: Für Formulare (Create/Edit), mit Validierung
- **Tables**: Striped, sortable, mit Pagination
- **Buttons**: Primär (Action), Sekundär (Navigation), Gefahr (Löschen)
- **Toast**: Für Erfolgs-/Fehlermeldungen
- **Skeleton Loading**: Für Ladezustände
- **Empty States**: Hilfreiche Nachrichten wenn keine Daten vorhanden

---

## 7. Verzeichnisstruktur

```
schichtplan/
├── src/
│   ├── app/
│   │   ├── (auth)/                    # Auth-Routen (kein Layout)
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   └── reset-password/page.tsx
│   │   ├── (marketing)/               # Öffentliche Seiten
│   │   │   ├── page.tsx               # Landing Page
│   │   │   └── pricing/page.tsx
│   │   ├── (platform)/                # Auth-geschützt
│   │   │   ├── layout.tsx             # Sidebar + Header Layout
│   │   │   ├── dashboard/
│   │   │   │   └── page.tsx
│   │   │   ├── mitarbeiter/
│   │   │   │   ├── page.tsx           # Liste + CRUD
│   │   │   │   └── [id]/page.tsx      # Detail-Ansicht
│   │   │   ├── positionen/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [id]/page.tsx
│   │   │   ├── schichten/
│   │   │   │   └── page.tsx           # Zuweisungs-Editor
│   │   │   ├── einsatzplan/
│   │   │   │   └── page.tsx           # Mitarbeiter-Karten (auch public)
│   │   │   ├── uebersicht/
│   │   │   │   ├── schichten/page.tsx
│   │   │   │   ├── parkausweise/page.tsx
│   │   │   │   ├── raeumungshelfer/page.tsx
│   │   │   │   ├── sitzplaetze/page.tsx
│   │   │   │   └── statistik/page.tsx
│   │   │   ├── settings/
│   │   │   │   ├── page.tsx           # Tabs: App, Teams, Import/Export, etc.
│   │   │   │   ├── teams/page.tsx
│   │   │   │   ├── mitglieder/page.tsx
│   │   │   │   └── benachrichtigungen/page.tsx
│   │   │   └── profil/
│   │   │       └── page.tsx
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/route.ts
│   │   │   ├── import/
│   │   │   │   ├── mitarbeiter/route.ts
│   │   │   │   └── positionen/route.ts
│   │   │   ├── export/
│   │   │   │   ├── mitarbeiter/route.ts
│   │   │   │   └── positionen/route.ts
│   │   │   ├── backup/route.ts
│   │   │   ├── notifications/
│   │   │   │   ├── send/route.ts
│   │   │   │   └── webhook/route.ts
│   │   │   └── organizations/route.ts
│   │   ├── layout.tsx                 # Root Layout (Fonts, Providers)
│   │   └── globals.css
│   ├── components/
│   │   ├── ui/                        # shadcn/ui Komponenten
│   │   ├── layout/
│   │   │   ├── Sidebar.tsx
│   │   │   ├── Header.tsx
│   │   │   ├── MobileNav.tsx
│   │   │   └── Breadcrumbs.tsx
│   │   ├── mitarbeiter/
│   │   │   ├── MitarbeiterCard.tsx
│   │   │   ├── MitarbeiterForm.tsx
│   │   │   ├── MitarbeiterTabelle.tsx
│   │   │   └── MitarbeiterFilter.tsx
│   │   ├── positionen/
│   │   │   ├── PositionCard.tsx
│   │   │   ├── PositionForm.tsx
│   │   │   └── PositionTabelle.tsx
│   │   ├── schichten/
│   │   │   ├── AssignmentsEditor.tsx
│   │   │   ├── AssignmentCard.tsx
│   │   │   ├── RandomAssignmentButton.tsx
│   │   │   ├── TimeSlotGrid.tsx
│   │   │   └── ValidationBadge.tsx
│   │   ├── einsatzplan/
│   │   │   ├── EinsatzplanCard.tsx
│   │   │   ├── ActiveShiftHighlight.tsx
│   │   │   └── FavoriteButton.tsx
│   │   ├── uebersicht/
│   │   │   ├── SchichtenTabelle.tsx
│   │   │   ├── ParkausweisTabelle.tsx
│   │   │   ├── StatistikDashboard.tsx
│   │   │   └── StatCard.tsx
│   │   ├── settings/
│   │   │   ├── AppSettings.tsx
│   │   │   ├── TeamsManager.tsx
│   │   │   ├── ImportExport.tsx
│   │   │   ├── BackupRestore.tsx
│   │   │   └── BulkDelete.tsx
│   │   ├── notifications/
│   │   │   ├── NotificationSettings.tsx
│   │   │   └── NotificationLog.tsx
│   │   └── shared/
│   │       ├── Pagination.tsx
│   │       ├── SearchInput.tsx
│   │       ├── EmptyState.tsx
│   │       ├── LoadingSkeleton.tsx
│   │       ├── ConfirmDialog.tsx
│   │       ├── MarkdownEditor.tsx
│   │       └── DataTable.tsx
│   ├── lib/
│   │   ├── db/
│   │   │   ├── schema.ts             # Drizzle Schema
│   │   │   ├── index.ts              # DB Connection
│   │   │   └── migrations/           # Drizzle Migrations
│   │   ├── auth/
│   │   │   ├── auth.ts               # NextAuth Config
│   │   │   ├── session.ts            # Session Helper
│   │   │   └── permissions.ts        # Rollen-Check
│   │   ├── tenant/
│   │   │   ├── context.ts            # Tenant Context Provider
│   │   │   ├── middleware.ts          # Tenant-Extraction
│   │   │   └── queries.ts            # Tenant-scoped DB Queries
│   │   ├── notifications/
│   │   │   ├── email.ts              # Resend/SES Integration
│   │   │   ├── whatsapp.ts           # WhatsApp API Integration
│   │   │   ├── templates.ts          # Email/WhatsApp Templates
│   │   │   └── scheduler.ts          # Benachrichtigungs-Trigger
│   │   ├── validation/
│   │   │   ├── mitarbeiter.ts        # Zod Schemas
│   │   │   ├── position.ts
│   │   │   ├── assignment.ts
│   │   │   └── organization.ts
│   │   ├── business-logic/
│   │   │   ├── assignment-validation.ts  # Schicht-Zuweisungsvalidierung
│   │   │   ├── random-assignment.ts      # Auto-Zuweisungsalgorithmus
│   │   │   ├── statistics.ts             # Statistik-Berechnungen
│   │   │   └── time-utils.ts             # Zeitberechnungen
│   │   └── utils.ts
│   ├── hooks/
│   │   ├── useCurrentOrg.ts
│   │   ├── useTime.ts
│   │   ├── useDebounce.ts
│   │   └── usePagination.ts
│   └── types/
│       └── index.ts
├── public/
├── drizzle.config.ts
├── tailwind.config.ts
├── next.config.ts
├── package.json
├── tsconfig.json
├── .env.example
└── README.md
```

---

## 8. UI/UX Best Practices

Basierend auf Research zu Kalender- und Schichtplanungs-Interfaces:

1. **Mobile-First Responsive Design**: Alle Funktionen auf Mobile nutzbar, Desktop erweitert um Mehrspalten-Layouts
2. **Sofortiges Feedback**: Optimistic Updates, Loading States, Toast-Benachrichtigungen
3. **Intuitive Filterung**: Immer sichtbare Filter-Leiste, Quick-Filter für häufige Aktionen
4. **Kalender-Ansicht**: Für Schichtübersicht, nicht nur Tabellen
5. **Drag & Drop**: Für Schichtzuweisung (intuitiver als Formulare)
6. **Micro-Interactions**: Hover-Effekte, Smooth Transitions, Animated State Changes
7. **Empty States**: Hilfreiche Nachrichten + CTA wenn keine Daten vorhanden
8. **Skeleton Loading**: Statt generischer Spinner, zeigt Layout schon beim Laden
9. **Keyboard Shortcuts**: Für Power-User (z.B. Ctrl+K für Suche)
10. **Farbcodierung**: Konsistente Farben für Teams, Status, Qualifikationen
11. **Sticky Headers**: Bei Tabellen mit horizontalem Scrollen
12. **Progressive Disclosure**: Komplexe Features erst bei Bedarf zeigen
13. **Onboarding**: Erklärkarten für neue Benutzer (dismissible)
14. **Dark Mode**: Optional, System-Präferenz erkennen
15. **Barrierefreiheit**: ARIA-Labels, Keyboard-Navigation, Farbkontraste

---

## 9. Implementierungsreihenfolge

### Phase 1: Fundament (Woche 1–2)
1. Projekt-Setup: Next.js, Tailwind, shadcn/ui, Drizzle, PostgreSQL
2. Datenbank-Schema + Migrations
3. Auth-System: NextAuth mit Email/Passwort + Google
4. Multi-Tenant Middleware + RLS
5. Basis-CRUD für Organisationen

### Phase 2: Kernfunktionen (Woche 3–4)
6. Mitarbeiter-Verwaltung (CRUD, Filter, Pagination)
7. Team-Verwaltung
8. Positions-Verwaltung (CRUD, Zeitfenster, Qualifikationen)
9. Schichtzuweisung (manuell mit Validierung)

### Phase 3: Erweiterte Features (Woche 5–6)
10. Auto-Zuweisungsalgorithmus
11. Einsatzplan-Ansicht (Mitarbeiter-Karten)
12. Übersichten (Schichten, Parkausweise, Statistik)
13. CSV/TSV Import + Export
14. JSON Backup/Restore

### Phase 4: Benachrichtigungen & Polish (Woche 7–8)
15. E-Mail-Benachrichtigungen (Resend)
16. WhatsApp-Benachrichtigungen (optional)
17. Bulk-Operationen
18. Dark Mode
19. Performance-Optimierung
20. Testing (Vitest + Playwright)

---

## 10. Besondere Anforderungen

- **Sprache**: Die gesamte UI ist auf Deutsch (analog zum bestehenden Projekt)
- **Tage**: Freitag, Samstag, Sonntag (standardmäßig, konfigurierbar)
- **Zeitformate**: 24h-Format (HH:MM)
- **Datenisolierung**: Jede Organisation sieht NUR ihre Daten — kein Leakage möglich
- **Backward Compatibility**: CSV-Import muss mit bestehenden Exporten aus der alten App funktionieren
- **Performance**: Real-Time Updates sind nicht zwingend nötig (Polling/Refresh reicht), aber Seiten sollten <2s laden
- **Barrierefreiheit**: WCAG 2.1 AA

---

## 11. Tests

- **Unit Tests**: Business Logic (Validierung, Algorithmus, Statistiken) mit Vitest
- **Integration Tests**: API Routes, DB-Queries mit Vitest
- **E2E Tests**: Kritische Pfade mit Playwright (Login, Zuweisung, Import)
- **Mindestabdeckung**: 80% für Business Logic

---

## 12. Deployment

- **Hosting**: Vercel (Next.js optimiert)
- **Datenbank**: Neon (PostgreSQL, serverless) oder Supabase
- **Email**: Resend (kostenlos bis 3000/Monat)
- **Domain**: Variabel (pro Tenant optional eigene Subdomain)
- **CI/CD**: GitHub Actions (Lint, Typecheck, Tests, Build)
- **Monitoring**: Vercel Analytics + Sentry für Fehler
