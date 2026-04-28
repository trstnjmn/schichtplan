import { collection, onSnapshot, query, orderBy, DocumentData } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import {Mitarbeiter, DayWithTimeSlots, TimeSlot} from "@/app/lib/types";

// Helper function to adapt Firestore data to Mitarbeiter interface
const adaptMitarbeiterData = (data: DocumentData, id: string): Mitarbeiter => {
    // Ensure verfuegbareSchichten is an array of DayWithTimeSlots
    let verfuegbareSchichten: DayWithTimeSlots[] = [];
    if (Array.isArray(data.verfuegbareSchichten)) {
        verfuegbareSchichten = data.verfuegbareSchichten.map((day: DayWithTimeSlots) => ({
            tag: day.tag || '',
            timeSlots: Array.isArray(day.timeSlots) ? day.timeSlots.map((ts: TimeSlot) => ({
                von: ts.von || '',
                bis: ts.bis || ''
            })) : [],
            ganztagig: day.ganztagig || false
        }));
    }

    // Ensure languages is an array of strings
    let languages: string[] = [];
    if (Array.isArray(data.languages)) {
        languages = data.languages.filter(() => true);
    }

    return {
        mitarbeiterId: id,
        name: data.name || '',
        extraschicht: data.extraschicht || false,
        funk: data.funk || false,
        raeumungsposition: data.raeumungsposition || false,
        elder: data.elder || false,
        verfuegbareSchichten: verfuegbareSchichten,
        details: data.details || '',
        team: data.team || '',
        languages: languages,
    };
};

export default function getMitarbeiter(callback: (mitarbeiter: Mitarbeiter[]) => void): () => void {
    const mitarbeiterCollectionRef = collection(db, 'mitarbeiter');
    const mitarbeiterQuery = query(mitarbeiterCollectionRef, orderBy('name'));

    const unsubscribe = onSnapshot(mitarbeiterQuery, (snapshot) => {
        if (snapshot.empty) {
            callback([]);
            return;
        }

        const fetchedMitarbeiter: Mitarbeiter[] = snapshot.docs.map((doc) => {
            const data = doc.data();
            return adaptMitarbeiterData(data, doc.id);
        });

        callback(fetchedMitarbeiter);
    }, (_err) => {
        console.error('Fehler beim Laden der Mitarbeiterdaten: ' + _err.message);
        callback([]);
    });

    return unsubscribe;
}
