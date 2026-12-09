export interface Position {
  positionsId?: string;
  position: string;
  tags: DayWithTimeSlots[];
  funk: boolean;
  elder: boolean;
  sitzplatz: boolean;
  openEnd?: boolean;
  details: string;
  team: string;
  mitarbeiter: string;
  wegweiser: string;
  wegweiserUrl: string;
  language: string;
  assignments?: { [timeSlotKey: string]: AssignmentDetails };
  parkausweisAbgegeben?: boolean;
  parkausweisErhalten?: boolean;
  [key: string]: unknown;
}

export interface AssignmentDetails {
  mitarbeiterId: string;
  parkausweisAbgegeben?: boolean;
  parkausweisErhalten?: boolean;
}

export interface Mitarbeiter {
  mitarbeiterId?: string;
  name: string;
  extraschicht: boolean;
  funk: boolean;
  elder: boolean;
  verfuegbareSchichten: DayWithTimeSlots[];
  details: string;
  team: string;
  languages: string[];
  [key: string]: unknown;
}

export interface DayWithTimeSlots {
  tag: string;
  timeSlots: TimeSlot[];
  ganztagig?: boolean;
  von?: string;
  bis?: string;
  teile?: number;
}

export interface TimeSlot {
  von: string;
  bis: string;
}

export interface Teams {
  teamId: string;
  team: string;
  links: Link[];
  color?: string;
  /** Richtext-Info des Teams (HTML), auf /meine-schichten sichtbar. */
  info?: string;
}

export interface Link {
  title: string;
  link: string;
}

export interface PositionenTableProps {
  positionenListe: Position[];
  mitarbeiterListe: Mitarbeiter[];
  teamFilterPositionen?: string;
  languageFilter?: string;
}

export interface AppSettings {
  active: boolean;
  appName: string;
  languages: string[];
  links: Link[];
  parkausweisLimit?: string;
  activeDays: string[];
  startDate?: string;
  endDate?: string;
  /** Richtext-Info für die gesamte Abteilung (HTML), auf /meine-schichten sichtbar. */
  info?: string;
  /** SHA-256-Hash des Mitarbeiter-Passworts (nie im Klartext speichern). */
  appPasswordHash?: string;
  /** @deprecated Nur noch für die Migration alter Daten vorhanden. */
  appPassword?: string;
  /**
   * Anzahl offener Schichten, die pro benötigtem Mitarbeiter angesetzt werden.
   * Wird von der Statistik für den Personalbedarf pro Team verwendet.
   */
  offeneSchichtenProMitarbeiter?: number;
}

export type UserRole = "sysadmin" | "admin" | "hauptordner" | "member";

export interface TenantUser {
  email: string;
  tenantId: string;
  role: UserRole;
  /** Anzeigename für Sysadmin/Admin/Hauptordner. */
  name?: string;
  createdAt?: unknown;
  inviteCode?: string;
}

export interface AdminInvite {
  tenantId: string;
  role: UserRole;
  email?: string;
  /** Optionaler vorgegebener Anzeigename. */
  name?: string;
  createdBy: string;
  createdAt?: unknown;
  usedBy?: string;
  usedAt?: unknown;
}
