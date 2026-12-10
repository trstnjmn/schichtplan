import type {
  AppSettings,
  AssignmentDetails,
  DayWithTimeSlots,
  Mitarbeiter,
  Position,
  Teams,
} from "../app/lib/types";

export const beispielSchichten: DayWithTimeSlots[] = [
  {
    tag: "Montag",
    timeSlots: [
      { von: "09:00", bis: "12:00" },
      { von: "12:00", bis: "15:00" },
    ],
  },
  {
    tag: "Dienstag",
    timeSlots: [{ von: "10:00", bis: "13:00" }],
  },
  {
    tag: "Samstag",
    timeSlots: [{ von: "14:00", bis: "18:00" }],
  },
];

export const beispielMitarbeiter: Mitarbeiter = {
  mitarbeiterId: "mitarbeiter-1",
  name: "Maria Example",
  extraschicht: false,
  funk: true,
  elder: true,
  verfuegbareSchichten: beispielSchichten,
  details: "Beispielmitarbeiterin für Storybook",
  team: "Team Nord",
  languages: ["de", "en"],
};

export const weitererMitarbeiter: Mitarbeiter = {
  mitarbeiterId: "mitarbeiter-2",
  name: "Jonas Example",
  extraschicht: true,
  funk: false,
  elder: false,
  verfuegbareSchichten: beispielSchichten,
  details: "Zweite Beispielperson",
  team: "Team Süd",
  languages: ["de", "ru"],
};

export const beispielAssignment: AssignmentDetails = {
  mitarbeiterId: beispielMitarbeiter.mitarbeiterId!,
  parkausweisAbgegeben: false,
  parkausweisErhalten: true,
};

export const beispielPosition: Position = {
  positionsId: "position-1",
  position: "Eingangsbereich",
  tags: beispielSchichten,
  funk: true,
  elder: false,
  sitzplatz: false,
  details: "Beispielposition mit Zuweisung",
  team: "Team Nord",
  mitarbeiter: beispielMitarbeiter.name,
  wegweiser: "Haupteingang",
  wegweiserUrl: "https://example.org/wegweiser",
  language: "de",
  assignments: {
    "Montag-0": beispielAssignment,
    "Samstag-0": { mitarbeiterId: weitererMitarbeiter.mitarbeiterId! },
  },
};

export const weiterePosition: Position = {
  ...beispielPosition,
  positionsId: "position-2",
  position: "Parkplatz",
  funk: false,
  elder: true,
  sitzplatz: true,
  team: "Team Süd",
  assignments: {},
};

export const beispielTeams: Teams[] = [
  {
    teamId: "team-1",
    team: "Team Nord",
    links: [{ title: "Intern", link: "https://example.org" }],
    color: "#2563eb",
    info: "<p>Team-Info</p>",
  },
  {
    teamId: "team-2",
    team: "Team Süd",
    links: [],
    info: "",
  },
];

export const beispielSettings: AppSettings = {
  active: true,
  appName: "Schichtplan (Storybook)",
  languages: ["de", "en", "ru"],
  links: [{ title: "Beispiel", link: "https://example.org" }],
  activeDays: ["Montag", "Dienstag", "Samstag"],
  startDate: "2026-01-01",
  endDate: "2026-12-31",
  parkausweisLimit: "5",
  info: "<p>Abteilungs-Info</p>",
  offeneSchichtenProMitarbeiter: 3,
};
