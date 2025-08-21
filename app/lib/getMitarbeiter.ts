import { collection, onSnapshot, query, orderBy, DocumentData } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import { Mitarbeiter, DayWithTimeSlots } from "@/app/lib/types";

// Helper function to adapt Firestore data to Mitarbeiter interface
const adaptMitarbeiterData = (data: DocumentData, id: string): Mitarbeiter => {
    // Ensure verfuegbareSchichten is an array of DayWithTimeSlots
    let verfuegbareSchichten: DayWithTimeSlots[] = [];
    if (Array.isArray(data.verfuegbareSchichten)) {
        verfuegbareSchichten = data.verfuegbareSchichten.map((day: any) => ({
            tag: day.tag || '',
            timeSlots: Array.isArray(day.timeSlots) ? day.timeSlots.map((ts: any) => ({
                von: ts.von || '',
                bis: ts.bis || ''
            })) : [],
            ganztagig: day.ganztagig || false
        }));
    }

    // Ensure languages is an array of strings
    let languages: string[] = [];
    if (Array.isArray(data.languages)) {
        languages = data.languages.filter((lang: any) => typeof lang === 'string');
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
        team: data.team || '', // Assuming 'team' here is the teamId from Firestore
        languages: languages,
    };
};

export default function getMitarbeiter(callback: (mitarbeiter: Mitarbeiter[]) => void) {
    const mitarbeiterCollectionRef = collection(db, 'mitarbeiter');
    const mitarbeiterQuery = query(mitarbeiterCollectionRef, orderBy('name'));

    const unsubscribe = onSnapshot(mitarbeiterQuery, (snapshot) => {
        if (snapshot.empty) {
            console.log("Keine Mitarbeiterdaten gefunden");
            callback([]);
            return;
        }

        const fetchedMitarbeiter: Mitarbeiter[] = snapshot.docs.map((doc) => {
            const data = doc.data();
            return adaptMitarbeiterData(data, doc.id);
        });

        callback(fetchedMitarbeiter);
    }, (err) => {
        console.error('Fehler beim Laden der Mitarbeiterdaten: ' + err.message);
        callback([]);
    });

    return unsubscribe; // Gibt die unsubscribe-Funktion zurück
}
