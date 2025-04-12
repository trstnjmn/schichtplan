// getMitarbeiter.ts
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '@/app/lib/firebase';
import { Position } from './getPosition'; // Importiere das Position-Interface

export interface Mitarbeiter {
    mitarbeiterId?: string;
    name: string;
    extraschicht: boolean;
    funk: boolean;
    raeumungsposition: boolean;
    verfuegbareSchichten: string;
    details: string;
    team: string;
    freitagZuweisung?: Omit<Position, 'mitarbeiter'> | null;
    samstagZuweisung?: Omit<Position, 'mitarbeiter'> | null;
    sonntagZuweisung?: Omit<Position, 'mitarbeiter'> | null;
    [key: string]: unknown;
}

export default function getMitarbeiter(callback: (mitarbeiter: Mitarbeiter[]) => void) {
    const teamCollection = collection(db, 'mitarbeiter');

    onSnapshot(teamCollection, (snapshot) => {
        const fetchedMitarbeiter: Mitarbeiter[] = snapshot.docs.map((doc) => {
            const data = doc.data();
            return {
                mitarbeiterId: doc.id,
                name: data.name || '',
                extraschicht: data.extraschicht || false,
                funk: data.funk || false,
                raeumungsposition: data.raeumungsposition || false,
                verfuegbareSchichten: data.verfuegbareSchichten || '',
                details: data.details || '',
                team: data.team || '',
                freitagZuweisung: data.freitagZuweisung || null,
                samstagZuweisung: data.samstagZuweisung || null,
                sonntagZuweisung: data.sonntagZuweisung || null,
            };
        });
        callback(fetchedMitarbeiter);
    }, (err) => {
        console.log('Fehler beim Laden der Mitarbeiterdaten: ' + err.message);
    });
}