// getMitarbeiter.ts
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '@/app/lib/firebase';
import {Mitarbeiter, Position} from "@/app/lib/types";

export default function getMitarbeiter(callback: (mitarbeiter: Mitarbeiter[]) => void) {
    const teamCollection = collection(db, 'mitarbeiter');

    onSnapshot(teamCollection, (snapshot) => {
        const fetchedMitarbeiter: Mitarbeiter[] = snapshot.docs.map((doc) => {
            const data = doc.data();
            // Definiere, was eine Zuweisung ist, wenn es ein Position-Objekt ist
            const normalizeZuweisung = (zuweisung: Position | null): Omit<Position, 'mitarbeiter'> | null => {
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
                elder: data.elder || false,
                verfuegbareSchichten: data.verfuegbareSchichten || '',
                details: data.details || '',
                team: data.team || '',
                freitagZuweisung1: normalizeZuweisung(data.freitagZuweisung1),
                freitagZuweisung2: normalizeZuweisung(data.freitagZuweisung2),
                freitagZuweisung3: normalizeZuweisung(data.freitagZuweisung3),
                samstagZuweisung1: normalizeZuweisung(data.samstagZuweisung1),
                samstagZuweisung2: normalizeZuweisung(data.samstagZuweisung2),
                samstagZuweisung3: normalizeZuweisung(data.samstagZuweisung3),
                sonntagZuweisung1: normalizeZuweisung(data.sonntagZuweisung1),
                sonntagZuweisung2: normalizeZuweisung(data.sonntagZuweisung2),
                sonntagZuweisung3: normalizeZuweisung(data.sonntagZuweisung3),
            };
        });

        // Sortiere das fetchedMitarbeiter Array nach dem Namen
        const sortierteMitarbeiter = fetchedMitarbeiter.sort((a, b) =>
            a.name.localeCompare(b.name)
        );

        callback(sortierteMitarbeiter);
    }, (err) => {
        console.log('Fehler beim Laden der Mitarbeiterdaten: ' + err.message);
    });
}