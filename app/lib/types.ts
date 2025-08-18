
export interface MitarbeiterMitZuweisungen extends Mitarbeiter {
    freitagZuweisung1?: Position | null;
    freitagZuweisung2?: Position | null;
    freitagZuweisung3?: Position | null;
    samstagZuweisung1?: Position | null;
    samstagZuweisung2?: Position | null;
    samstagZuweisung3?: Position | null;
    sonntagZuweisung1?: Position | null;
    sonntagZuweisung2?: Position | null;
    sonntagZuweisung3?: Position | null;
}

export interface Position {
    positionsId?: string;
    position: string;
    schicht: string;
    raeumungsposition: boolean;
    elder: boolean;
    funk: boolean;
    details: string;
    team: string;
    von: string;
    bis: string;
    mitarbeiter?: string;
}

export interface Mitarbeiter {
    mitarbeiterId?: string;
    name: string;
    extraschicht: boolean;
    funk: boolean;
    raeumungsposition: boolean;
    elder: boolean;
    verfuegbareSchichten: string;
    details: string;
    team: string;
    freitagZuweisung?: Omit<Position, 'mitarbeiter'> | null;
    samstagZuweisung?: Omit<Position, 'mitarbeiter'> | null;
    sonntagZuweisung?: Omit<Position, 'mitarbeiter'> | null;
    [key: string]: unknown;
}

export interface Link {
    name: string;
    url: string;
}

export interface Teams {
    teamId: string;
    team: string;
    links: Link[];
}

export interface PositionenTableProps {
    positionenListe: Position[];
    mitarbeiterListe: MitarbeiterMitZuweisungen[];
    teamFilterPositionen?: string;
}

export interface AppSettings {
    active: boolean;
    appName: string;
    languages: string[];
}