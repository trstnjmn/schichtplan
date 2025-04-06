import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '@/app/lib/firebase';

export interface Mitarbeiter {
    mitarbeiterId?: string;
    name: string;
    extraschicht: boolean;
    funk: boolean;
    raeumungsposition: boolean;
    verfuegbareSchichten: string;
    details: string;
    team: string;
    [key: string]: unknown;
}

export default function getMitarbeiter(callback: (mitarbeiter: Mitarbeiter[]) => void) {
    const teamCollection = collection(db, 'mitarbeiter');

    onSnapshot(teamCollection, (snapshot) => {
        const fetchedMitarbeiter: Mitarbeiter[] = snapshot.docs.map((doc) => ({
            mitarbeiterId: doc.id,
            name: doc.data().name || '',
            extraschicht: doc.data().extraschicht || false,
            funk: doc.data().funk || false,
            raeumungsposition: doc.data().raeumungsposition || false,
            verfuegbareSchichten: doc.data().verfuegbareSchichten || '',
            details: doc.data().details || '',
            team: doc.data().team || '',
        }));
        callback(fetchedMitarbeiter);
    }, (err) => {
        console.log('Fehler beim Laden der Daten: ' + err.message);
    });
}
