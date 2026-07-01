export interface Position {
    positionsId?: string;
    position: string;
    tags: DayWithTimeSlots[];
    funk: boolean;
    raeumungsposition: boolean;
    elder: boolean;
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
    raeumungsposition: boolean;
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
}

export interface Link {
    title: string;
    link: string;
}

export interface PositionenTableProps {
    positionenListe: Position[];
    mitarbeiterListe: Mitarbeiter[];
    teamFilterPositionen?: string;
}

export interface AppSettings {
    active: boolean;
    raeumungActive: boolean;
    eldersActive: boolean;
    appName: string;
    languages: string[];
    links: Link[];
}