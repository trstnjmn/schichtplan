import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '@/app/lib/firebase';
import { Mitarbeiter } from "@/app/lib/types";

export default function getMitarbeiter(callback: (mitarbeiter: Mitarbeiter[]) => void) {
    const mitarbeiterCollection = collection(db, 'mitarbeiter');

    const unsubscribe = onSnapshot(mitarbeiterCollection, (snapshot) => {
        const fetchedMitarbeiter: Mitarbeiter[] = snapshot.docs.map((doc) => {
            const data = doc.data();
            return {
                mitarbeiterId: doc.id,
                name: data.name || '',
                extraschicht: data.extraschicht || false,
                funk: data.funk || false,
                raeumungsposition: data.raeumungsposition || false,
                elder: data.elder || false,
                verfuegbareSchichten: data.verfuegbareSchichten || [],
                details: data.details || '',
                team: data.team || '',
                languages: data.languages || [],
            };
        });

        const sortierteMitarbeiter = fetchedMitarbeiter.sort((a, b) => a.name.localeCompare(b.name));
        callback(sortierteMitarbeiter);
    }, (err) => {
        console.log('Fehler beim Laden der Mitarbeiterdaten: ' + err.message);
    });

    return unsubscribe;
}