# Schichtplan 2.0 – Build-Prompt

> Dieser Prompt ist der Ausgangspunkt für die Entwicklung von "Schichtplan 2.0".
> Er setzt auf dem Code aus dem Fork des bestehenden Schichtplan-Repos auf und
> beschreibt, was umgebaut, ergänzt und in Firebase angepasst werden muss.

---

## 1. Kontext & Zielbild

Du überarbeitest den bestehenden **Schichtplan** (Next.js 15 App Router, React 19,
Firebase Firestore + Auth, Tailwind CSS 4 + FlyonUI, Tiptap, PapaParse, Iconify Tabler).
Der Schichtplan verwaltet **Mitarbeiter ("Ordner")** und deren **Schichtzuteilung auf
Positionen** für Veranstaltungen (z. B. Kongresse der Zeugen Jehovas, Freitag bis Sonntag).

**Ziel von Schichtplan 2.0:** Ein schlankeres, klares, **Mobile-first** Produkt mit
echtem **Rollenkonzept** (Ordner → Hauptordner → Admin → sysAdmin), automatischer
Filterung nach Team für Hauptordner, einem Zeitstrahl-artigen Zuweisungs-Editor und
der Konfiguration von aktiven Schichttagen und Schicht-Aufteilung.

**Grundsatz:** Der Fork behält den Stack und die bewährte Logik. Du *refaktorierst*
statt neu zu schreiben. Bestehende, funktionierende Bausteine (siehe Kapitel 9) werden
wiederverwendet, nicht neu erfunden. Die App bleibt vollständig Client-side (kein
eigener Server) – Berechtigungen werden über Firestore Security Rules erzwungen.

---

## 2. Rollen & Berechtigungen

| Rolle | Beschreibung | Seiten | Schreibrechte |
|---|---|---|---|
| **Ordner** (nicht eingeloggt) | Normale/r Mitarbeiter. Kein Login. Sein "favorisierter User" = er selbst (localStorage). | Meine-Schichten (Home), Zeitstrahl | – (nur Lesen) |
| **Hauptordner** | Teamleiter. Wird einem Team zugeordnet. Sieht **automatisch gefiltert nur sein Team**. | Zeitstrahl, Positionen, Parkausweise, Statistik, Mitarbeiter-Übersicht | Zuweisungen in Positionen seines Teams (Annahme, siehe Offene Fragen); keine Positionen/Stammdaten anlegen |
| **Admin** | Verantwortlicher für Planung + Stammdaten. | Alles von Hauptordner **plus**: Schichten, Mitarbeiter (CRUD), Einstellungen | Alles außer Abteilungen & Account-Verwaltung; darf das Einmal-Passwort ändern |
| **sysAdmin** | Technischer Administrator. | Alles von Admin **plus**: eigenes Dashboard (Abteilungen, Accounts/Rollen) | Alles, inkl. Abteilungen, Teams-Zuordnung, Accounts, Rollen |

**Wichtig:** "eingeloggt" ist nur noch für Hauptordner/Admin/sysAdmin relevant.
Der öffentliche Teil (Ordner) braucht **keinerlei** Login. Das statische
Passwort-Gate von V1 (`ClientShell` mit `NEXT_PUBLIC_APP_PASSWORD`) entfällt als
harte Sperre – es wird ersetzt durch das konfigurierbare **Einmal-Passwort** (siehe 7.3).

---

## 3. Seitenplan & Navigation

### 3.1 Routing

| Route | Seite | Zugriff |
|---|---|---|
| `/` | **Meine-Schichten** (Startseite) | öffentlich |
| `/zeitstrahl` | Zeitstrahl | öffentlich |
| `/positionen` | Positionen zuweisen/bearbeiten (Zeitstrahl-Stil) | Hauptordner+, gefiltert auf Team |
| `/parkausweise` | Parkausweise | Hauptordner+ |
| `/statistik` | Statistik | Hauptordner+ |
| `/mitarbeiter` | Mitarbeiter-Übersicht (Hauptordner) / CRUD (Admin) | Hauptordner+ |
| `/schichten` | Schichten-Übersicht (V1 `/uebersicht/schichten`) | Admin |
| `/einstellungen` | Einstellungen | Admin |
| `/admin` | sysAdmin-Dashboard (Abteilungen, Accounts) | sysAdmin |
| `/login` | Login | – |

- `/` zeigt **Meine-Schichten** (nicht mehr Einsatzplan).
- V1-Umwege (`/uebersicht`, `/uebersicht/*`, `/einsatzplan`, `/schichten`, `/settings`)
  werden auf die neue Struktur umgebogen; die alten Pfade können als Redirect erhalten bleiben.

### 3.2 Navigation (Design)

- **Mobile (primär für Ordner & Hauptordner):** Untere Bottom-Navigation mit max. 5
  Einträgen + "Mehr"-Sheet für weitere Seiten. Ordner: `Meine-Schichten`, `Zeitstrahl`.
  Hauptordner: `Zeitstrahl`, `Positionen`, `Parkausweise`, `Statistik`, `Mitarbeiter` (bzw. "Mehr").
- **Desktop (Admin/sysAdmin):** Schmale Top-Navbar (App-Name, Hauptlinks, Account/Logout),
  zusätzlich ggf. Sub-Navigation je nach Rolle. Keine tief verschachtelten Dropdown-Menüs.
- Einheitliche, **ausklappbare Filterbar** als wiederverwendbare Komponente (siehe 8.3).

---

## 4. Ordner-Ansicht: "Meine-Schichten" (Startseite)

Grundlage: V1 `/meine-schichten` (Favoriten-Mechanik + grün/blau-Logik übernehmen).

- **Favorisierter User = dieser User.** Kein Login. Auswahl wird in `localStorage`
  unter `favoriteMitarbeiterIds` gespeichert (Mechanik aus V1 beibehalten: ein einziger
  Favorit = "der User", auch über mehrere Tabs synchron).
- Auf der Startseite: Auswahl/Anzeige des eigenen Namens (falls nicht gesetzt:
  Onboarding-Hinweis "Wähle deinen Namen"), danach:
  - Persönliche Karte (Team, Sprachen, Qualifikations-Icons, Teamfarbe)
  - **Aktuelle Schicht grün**, **nächste Schicht blau (≤60 min vorher)** – nur an
    **aktiven Tagen** laut Einstellungen (siehe 7.1)
  - Liste "Meine Schichten" nach Tag gruppiert, mit Details-Modal (Zeit, Team, Sprache,
    Icons, Wegweiser, Hinweise, Team-Links) – aus V1 übernehmen
  - **Offene Schichten meines Teams** (Karten-Übersicht aus V1)
  - Information / verfügbare Zeiten (aus V1)

---

## 5. Zeitstrahl

Grundlage: V1 `/uebersicht/zeitstrahl`.

- Tage aus den **aktiven Tagen** der Einstellungen (nicht hart auf
  Freitag/Samstag/Sonntag codiert).
- Gantt-artige Darstellung: Positionen als Zeilen, Zeitblöcke pro Tag, Teamfarben,
  Stundenskala, aktuelle-Uhrzeit-Linie, Tooltip, "Heute"-Badge, Offene-Schichten-Stil
  (gestrichelt/rot) – alles aus V1 übernehmen.
- **Neu:** Der **favorisierte User** (Ordner) bzw. der eingeloggte User wird im Zeitstrahl
  markiert/hervorgehoben (z. B. farbiger Rand oder Badge auf allen seinen Blöcken).
- Für Hauptordner automatisch auf **sein Team** vorgefiltert (Filter nicht änderbar bzw.
  aufs Team beschränkt).

---

## 6. "Positionen" – Zuweisungs- & Konfigurationsseite im Zeitstrahl-Stil

Die zentrale neue Admin/Hauptordner-Seite. V1 `/schichten` (Karten mit Dropdowns) wird
durch eine **Zeitstrahl-Ansicht mit Zuweisungs-Dropdowns** ersetzt.

### 6.1 Darstellung
- Layout wie der Zeitstrahl: pro Tag eine Leiste, Positionen als Zeilen, Zeitblöcke.
- **Jeder Zeitblock hat ein kleines Icon** (z. B. `chevron-down`/`user-plus`), das das
  Dropdown zum Auswählen des Mitarbeiters aufklappt (V1 `MitarbeiterSelect`-Logik inkl.
  Verfügbarkeits-/Kriterien-/Überschneidungsprüfung und Tooltip wiederverwenden).
- Blockzustände klar sichtbar: zugewiesen (Teamfarbe, Name), offen (rot/gestrichelt),
  aktuell laufende Schicht (grün, nur an aktiven Tagen).

### 6.2 Position erstellen/bearbeiten
- Stammdaten wie V1 (Name, Team, Sprache, Wegweiser, Details, Flags Funk/Älteste/Sitzplatz
  **plus** die Admin-definierten Custom-Filter als Checkboxen, siehe 7.5).
- **Hinweis:** Das Räumungshelfer-Flag aus V1 entfällt komplett; Ältesten-Positionen sind
  immer aktiv (kein Toggle).
- **Neu – automatische Schicht-Erzeugung:** Der Admin gibt **Tagesanfang** und
  **Tagesende** sowie die **Anzahl der Schichten** an. Das System erzeugt die
  Zeitslots **gleichmäßig verteilt** über die aktiven Tage.
  - Beispiel: Anfang 06:00, Ende 18:00, 4 Schichten → 06:00–09:00, 09:00–12:00,
    12:00–15:00, 15:00–18:00.
  - Manuelle Nachbearbeitung der Slots pro Tag bleibt möglich (V1 `DayTimeSlotEditor`).
- Positionen werden nur von **Admin** angelegt/geändert/gelöscht (Hauptordner sieht nur sein Team).

### 6.3 Rechte
- **Admin:** alles (anlegen, bearbeiten, löschen, zuweisen).
- **Hauptordner:** darf Mitarbeiter in den Positionen **seines Teams** zu-/abweisen
  (Annahme – siehe Offene Fragen), aber keine Positionen anlegen/bearbeiten/löschen.

---

## 7. Einstellungen (Admin)

Bestehende `settings/app_settings`-Doku (V1 `AppSettings.tsx`, `TeamsList.tsx`) erweitern:

### 7.1 Aktive Schichttage (neu)
- Admin wählt die Wochentage aus, an denen der Schichtplan genutzt wird
  (Standard: Freitag, Samstag, Sonntag).
- **Auswirkungen:** Nur an aktiven Tagen
  - die Funktion "aktuelle Schicht leuchtet grün / nächste blau",
  - der Zeitstrahl zeigt Tage,
  - Positionen/Mitarbeiter bekommen Tage angeboten,
  - die Tag-Zuordnung `GET_DAY_TO_INDEX` wird aus dieser Liste abgeleitet statt hart codiert.
- Abwärtskompatibilität: Bestehende Daten (Positionen mit `tags`) bleiben erhalten.

### 7.2 Positionen-Standardwerte (neu)
- Optionale globale Defaults für "Tagesanfang", "Tagesende", "Anzahl Schichten"
  für den Positions-Dialog (6.2).

### 7.3 Einmal-Passwort (neu/geändert)
- Das bisher statische `NEXT_PUBLIC_APP_PASSWORD`-Gate entfällt.
- Das **Einmal-Passwort wird in den Einstellungen gepflegt** (in Firestore, siehe 10.1).
- Der Admin kann es ändern und einen **Link** generieren, in dem das Passwort bereits
  eingebettet ist (z. B. `https://app.example.com?pw=XXXX` oder `#pw=XXXX`), sodass der
  Empfänger ohne manuelle Passwort-Eingabe Zugriff erhält. Der Link wird als
  Copy-Button/Klick zum Kopieren angeboten (kein eigener Mailserver nötig).

### 7.4 Sonstiges (aus V1 behalten)
- App-Name, Sprachen (mit Cascade-Update), Links, Parkausweis-Limit (Uhrzeit),
  Teams-Verwaltung (Name, Farbe, Links) mit Team-Löschung inkl. Cascade auf
  Mitarbeiter/Positionen.
- **Älteste-Positionen sind immer aktiv** – das Modul-Toggle `eldersActive` aus V1
  entfällt, die Elder-Zuweisung/Kriterien bleiben fix eingeschaltet.
- **Räumungshelfer (`raeumungsposition`) entfällt komplett** – aus Types, UI, Filtern,
  Icons, Zuweisungslogik, Statistik und Datenmodell. Alte Dokumente werden ignoriert.
- CSV-Import/Export (Mitarbeiter, Positionen), Backup/Restore, Massenlöschung
  (Zuweisungen/Positionen/Mitarbeiter) – alles aus V1 übernehmen und an neue
  Struktur anpassen.

### 7.5 Custom Filter (NEU, Admin)
- Der Admin kann in den Einstellungen **eigene Checkbox-Filter** anlegen (beliebiger
  Titel, z. B. "Einweiser", "Kassierer", "Bar"), die dynamisch in der `FilterBar` (8.3)
  als Checkboxen erscheinen.
- Wirkung: Die Custom-Filter werden als **Checkbox-Flags an Positionen UND Mitarbeitern**
  gespeichert (Feld `customFlags: string[]`, siehe 10.1) und als zusätzliches
  Kriterium in Filter- und Zuweisungslogik (9) verwendet: aktivierter Filter ⇒
  die angehakte Person darf nur Positionen mit diesem Flag belegen.
- Verwaltung: Liste im Admin-Bereich (Name hinzufügen/umbenennen/löschen; Löschen
  entfernt das Flag auch aus allen Mitarbeitern/Positionen).
- Die vordefinierten Flags aus V1 (Funk/Älteste/Sitzplatz) bleiben als feste
  Checkboxen erhalten; Custom-Filter sind zusätzlich, nicht stattdessen.

---

## 8. Design & Komponenten

### 8.1 Grundsätze
- **Übersichtlich & schlank:** wenig Chrom, klare Karten, konsistente Abstände,
  Fokus auf wenige, große Touch-Flächen (Mobile).
- Ordner & Hauptordner → **Mobile-first** (Bottom-Nav, große Buttons, einspaltig).
- Admin & sysAdmin → **Desktop-first** (Top-Nav, Tabellen, Mehrspaltigkeit), mobil nutzbar.

### 8.2 Vorschläge (vom Product Owner gewünscht)
1. **Bottom-Navigation** auf Mobile statt Hamburger-Drawer → schneller Daumen-Reichweite,
   weniger versteckte Funktionen.
2. **Filterbar als eigene ausklappbare Komponente** (`FilterBar`): Eine Leiste mit
   "Filter"-Button, der die Filter (Team, Sprache, Tag, Checkboxen, Suche) in ein
   ausklappbares Panel legt. Identische Filterlogik aus V1 wird **einmal** zentral
   implementiert und überall wiederverwendet (Zeitstrahl, Positionen, Parkausweise,
   Schichten, Mitarbeiter, Statistik).
3. **Schmaler Header:** nur App-Name + Rolle + Logout; Navigation liegt in Bottom-Nav (mobil)
   bzw. Top-Nav (Desktop).
4. **Tab-Switcher für Tage** im Zeitstrahl (Alle / Freitag / Samstag / Sonntag …)
   statt separatem Dropdown, wenn nur wenige aktive Tage.
5. Modals konsolidieren (ein einheitliches Modal-System mit Header/Body/Footer aus V1 beibehalten).

### 8.3 Filter-Komponente (verbindlich)
Eine wiederverwendbare `FilterBar`-Komponente mit Props für: Suchfeld/Platzhalter,
TeamFilter (optional, bei Hauptordner gesperrt), LanguageFilter, Tag-Filter,
Checkbox-Filter (Funk/Älteste/Sitzplatz/Offen/Aktiv **plus** die Admin-definierten
Custom-Filter aus 7.5), "Filter zurücksetzen".
Zustand wird wie in V1 teilweise in `localStorage` gespiegelt (`selectedTeam`,
`selectedLanguage`, `zeitstrahlDayFilter`, `viewMode:*`).

---

## 9. Bewährte Logik aus V1 – übernehmen (nicht neu schreiben)

- **Favoriten-Mechanik** (`favoriteMitarbeiterIds` in localStorage, Ein-Favorit =
  "dieser User", `storage`-Event-Sync) → Grundlage für "Meine-Schichten" und
  Zeitstrahl-Highlight.
- **Zuweisungs-Validierung** (`computeAvailableMitarbeiter` / `handleAssignmentChange`):
  Team-Match, Kriterien (Funk/Älteste + Custom-Flags aus 7.5), Verfügbarkeits-Passung
  (Zeitfenster), Überschneidungsprüfung, Doppelschicht-Warnung.
- **Zufallszuweisung** (`RandomAssignmentButton`): max 2 Schichten/Tag, max 4 in 3 Tagen,
  min 15 Min Pause, Sitzplatz-Positionen als Gruppe an denselben Ordner, Kontinuitäts-Bonus
  (bereits besetzte Position bevorzugen), Sprach-Konstriktion.
- **Aktiv-Erkennung** (`useTime` + `isCurrentTimeSlotActive` + `GET_DAY_TO_INDEX`),
  grün = aktuelle Schicht, blau = nächste Schicht ≤60 min → **aus activeDays ableiten**.
- **Parkausweise** (`Parkausweise.tsx`): Früh-Schichten vor `parkausweisLimit`,
  Abgegeben/Erhalten-Checkboxen, Tages-Filter, Freitag-Zählung pro Team, CSV/TSV-Download.
- **Statistik** (`MitarbeiterStatistik.tsx`): Bedarf (offene/3), Ordner/Positionen je Team,
  Funk/Älteste, Doppelschichten, Schichten pro Wochentag → "pro Wochentag"
  an activeDays anpassen.
- **CSV-Import/Export, Backup/Restore, Massenlöschung, Team-Cascade** (Settings).
- **Tiptap-RichText** für Position-Details, **MitarbeiterTooltip**, **SortableTh**,
  **Pagination**, **ViewToggle**, **OnboardingHint**.

---

## 10. Datenmodell (Firestore)

### 10.1 Collections (neu/geändert)

**`department` (NEU)**
```
{ name: string, createdAt?: timestamp }
```

**`team` (geändert)**
```
{ team: string, color: string, links: [{title,link}], departmentId?: string }
```

**`mitarbeiter` (geändert: `raeumungsposition` raus, `customFlags` rein)**
```
{ name, extraschicht, funk, elder, verfuegbareSchichten: [{tag, timeSlots:[{von,bis}], ganztagig?}], details, team, languages: string[], customFlags: string[] }
```

**`position` (geändert: `raeumungsposition` raus, `customFlags` rein; neue Erzeugungs-Hilfsfelder optional)**
```
{ position, tags: [{tag, timeSlots:[{von,bis}], ganztagig?}], funk,
  elder, sitzplatz, details, team, mitarbeiter, wegweiser, wegweiserUrl, language,
  assignments: { "<Tag>-<Index>": { mitarbeiterId, parkausweisAbgegeben?, parkausweisErhalten? } },
  customFlags: string[],
  // optional, für den Erzeugungs-Dialog (6.2):
  shiftConfig?: { startOfDay, endOfDay, shiftCount } }
```

**`settings/app_settings` (geändert)**
```
{ active, appName, languages[], links[],
  parkausweisLimit,                    // aus V1
  activeDays: string[],                // NEU, z. B. ["Freitag","Samstag","Sonntag"]
  customFilters: [{ id, name }],       // NEU, Admin-definierte Checkbox-Filter (7.5)
  defaultShiftConfig?: { startOfDay, endOfDay, shiftCount },  // NEU, optional
  appPasswordHash?: string }           // NEU, siehe 10.3
```
(`raeumungActive` und `eldersActive` aus V1 entfallen: Räumung gibt es nicht mehr,
Älteste sind immer aktiv.)

**`users/{uid}` (NEU) – Rollen-Zuordnung**
```
{ email, displayName, role: "hauptordner" | "admin" | "sysadmin", teamId?: string, departmentId?: string }
```
(Rolle zusätzlich als **Custom Claim** auf dem Auth-Token, siehe 11.2.)

### 10.2 Abwärtskompatibilität
- Bestehende `position`/`mitarbeiter`/`team`/`settings`-Dokumente bleiben gültig
  (neue Felder optional). Beim ersten Start können fehlende `activeDays` aus
  `["Freitag","Samstag","Sonntag"]` abgeleitet werden.

### 10.3 Einmal-Passwort
- Empfehlung: In `settings/app_settings` als Hash speichern (client-seitig z. B.
  SHA-256 über `Web Crypto`; Klartext-Vergleich nur in Sonderfällen, dann mit Hinweis).
- Der Admin-Link enthält den Klartext: `?pw=...`; die Login-Seite prüft
  `hash(pw) === settings.appPasswordHash` und schaltet frei (localStorage-Flag analog V1).

---

## 11. Firebase-Anpassungen (explizit umsetzen)

1. **Auth:** E-Mail/Passwort aktiviert lassen. Für sysAdmin-Handling der Accounts:
   - Rollen-`users`-Collection im Client lesen **und** Rollen als **Custom Claims**
     setzen (via Firebase Admin SDK in einer Cloud Function `onCreate`/`onUpdate`
     von `users`, oder einmalig per Admin-Script). Custom Claims sind die einzige
     zuverlässige Basis für Firestore-Regeln.
2. **Firestore Security Rules** (Beispiel-Rahmen, granular ausbauen):
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       // Lesen: öffentlich (App ist read-only für Ordner)
       match /{document=**} {
         allow read: if true;
       }
       // Schreiben nur für eingeloggte Rollen
       match /department/{id} {
         allow write: if request.auth.token.role == 'sysadmin';
       }
       match /users/{uid} {
         allow write: if request.auth != null && request.auth.uid == uid
                        || request.auth.token.role == 'sysadmin';
       }
       match /settings/app_settings {
         allow write: if request.auth.token.role in ['admin','sysadmin'];
       }
       match /team/{id} {
         allow write: if request.auth.token.role in ['admin','sysadmin'];
       }
       match /mitarbeiter/{id} {
         allow write: if request.auth.token.role in ['admin','sysadmin'];
       }
       match /position/{id} {
         allow write: if request.auth.token.role in ['admin','sysadmin']
                      || (request.auth.token.role == 'hauptordner'
                          && request.resource.data.team == request.auth.token.team);
       }
     }
   }
   ```
3. **Firestore-Indexe:** Für alle neuen/geänderten Abfragen (z. B.
   `position where team == X`, kombiniert mit Sortierung) ggf. Composite Indexe
   in der Firebase Console anlegen (die Fehlermeldung beim ersten Zugriff liefert
   den Link).
4. **Env-Variablen:** `NEXT_PUBLIC_APP_PASSWORD` entfällt (oder als Fallback/Seed).
   `NEXT_PUBLIC_FIREBASE_*` bleiben.
5. **Backup:** Bestehendes JSON-Backup/Restore um die neuen Collections
   (`department`, `users`) erweitern.

---

## 12. Umsetzungsreihenfolge (Vorschlag)

1. **Basics:** Rollenmodell, Auth/Rules, `users`+Custom Claims, Datenmodell-Erweiterungen
   (`activeDays`, `department`, Team→`departmentId`), `FilterBar`-Komponente, Navigation
   (Bottom-Nav/Top-Nav).
2. **Ordner-Ansichten:** `Meine-Schichten` als `/`, Zeitstrahl + Favoriten-Highlight,
   activeDays-gesteuerte grün/blau-Logik.
3. **Positionen-Seite (Zeitstrahl + Dropdown-Icon)** + automatische Schicht-Erzeugung
   (Tagesanfang/-ende, Anzahl).
4. **Hauptordner:** Team-Filter-Lock, Mitarbeiter-Übersicht.
5. **Einstellungen:** activeDays, Einmal-Passwort + Link, Default-ShiftConfig.
6. **sysAdmin-Dashboard:** Abteilungen, Accounts/Rollen.
7. **Tests & Migration:** bestehende Daten migrieren/validieren, Rules testen.

---

## 13. Offene Fragen / Annahmen (bitte klären, falls nicht anders gewünscht)

- **Hauptordner & Zuweisung:** Darf der Hauptordner Schichten in *seinem* Team
  zuweisen, oder nur lesen? → **Annahme:** zuweisen innerhalb des Teams, anlegen/bearbeiten
  nur Admin. (Kann über Rules in 5 Minuten umgestellt werden.)
- **"Schichten"-Seite (Admin):** Soll die alte Übersichts-Seite (`PositionenGruppe`)
  unter `/schichten` bleiben? → **Annahme:** ja, als reine Lese-Übersicht für Admin.
- **Einmal-Passwort:** Hash oder Klartext in Firestore? → **Empfehlung:** Hash (Web Crypto).
- **Rollen im Token:** Custom Claims vs. reine `users`-Collection? →
  **Empfehlung:** Custom Claims (Regeln-sicher), `users`-Collection als Anzeige/Verwaltung.
- **Sitzplatz-Seite (V1 `/uebersicht/sitzplaetze`):** Soll diese Spezial-Übersicht
  bleiben? → **Annahme:** ja, für Admin, als optionale Ansicht (nur Sitzplätze,
  keine Räumungshelfer-Ansicht).
- **Räumungshelfer:** Vollständig entfernt (Flag, UI, Filter, Statistik, Datenfeld).
  → **bestätigt** vom Product Owner.
- **Älteste:** Immer aktiv, kein Toggle. → **bestätigt** vom Product Owner.
- **Custom Filter:** Admin-definierte Checkboxen (7.5) mit Wirkung auf Positionen +
  Mitarbeiter + Filterbar/Zuweisung. → **Annahme:** Feldwerte sind reine
  Checkbox-Flags (`customFlags: string[]`), kein Freitext-Wert je Filter.
- **Sprache:** UI bleibt deutsch.
