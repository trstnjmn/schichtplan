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
            const normalizeZuweisung = (zuweisung: any): Omit<Position, 'mitarbeiter'> | null => {
                if (zuweisung && typeof zuweisung === 'object' && Object.keys(zuweisung).length > 0 && zuweisung.positionsId) {
                    return zuweisung;
                }
                return null;
            };

            return {
                mitarbeiterId: doc.id,
                name: data.name || '',
                extraschicht: data.extraschicht || false,
                funk: data.funk || false,
                raeumungsposition: data.raeumungsposition || false,
                verfuegbareSchichten: data.verfuegbareSchichten || '',
                details: data.details || '',
                team: data.team || '',
                freitagZuweisung1: normalizeZuweisung(data.freitagZuweisung),
                freitagZuweisung2: normalizeZuweisung(data.freitagZuweisung2),
                freitagZuweisung3: normalizeZuweisung(data.freitagZuweisung3),
                samstagZuweisung1: normalizeZuweisung(data.samstagZuweisung),
                samstagZuweisung2: normalizeZuweisung(data.samstagZuweisung2),
                samstagZuweisung3: normalizeZuweisung(data.samstagZuweisung3),
                sonntagZuweisung1: normalizeZuweisung(data.sonntagZuweisung),
                sonntagZuweisung2: normalizeZuweisung(data.sonntagZuweisung2),
                sonntagZuweisung3: normalizeZuweisung(data.sonntagZuweisung3),
            };
        });
        callback(fetchedMitarbeiter);
    }, (err) => {
        console.log('Fehler beim Laden der Mitarbeiterdaten: ' + err.message);
    });
}