import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import { Position } from "@/app/lib/types";

// Funktion, um alte Daten in die neue Struktur zu konvertieren und die 'Position'-Schnittstelle zu erfüllen
const adaptPositionData = (data: any, id: string): Position => {
    // Wenn die Daten bereits das neue 'tags'-Format haben (und damit auch andere neue Felder)
    if (data.tags) {
        return {
            positionsId: id,
            position: data.position || '',
            tags: data.tags || [],
            funk: data.funk || false,
            raeumungsposition: data.raeumungsposition || false,
            elder: data.elder || false,
            details: data.details || '',
            team: data.team || '',
            mitarbeiter: data.mitarbeiter || '', // Stellen Sie sicher, dass mitarbeiter enthalten ist
            wegweiser: data.wegweiser || '',
            language: data.language || '',
        };
    }

    // Wenn 'tags' nicht vorhanden ist, aber 'schicht' existiert (alte Datenstruktur), konvertieren
    if (data.schicht) {
        return {
            positionsId: id,
            position: data.position || '',
            raeumungsposition: data.raeumungsposition || false,
            funk: data.funk || false,
            elder: data.elder || false,
            details: data.details || '',
            team: data.team || '',
            mitarbeiter: data.mitarbeiter || '', // Stellen Sie sicher, dass mitarbeiter enthalten ist
            tags: [
                {
                    tag: data.schicht, // Alte 'schicht' wird zu 'tag'
                    timeSlots: [
                        {
                            von: data.von || '',
                            bis: data.bis || '',
                        },
                    ],
                },
            ],
            wegweiser: data.wegweiser || '',
            language: data.language || '',
        };
    }

    // Wenn keine der Strukturen passt, eine leere, standardisierte Position zurückgeben
    return {
        positionsId: id,
        position: '',
        raeumungsposition: false,
        funk: false,
        elder: false,
        details: '',
        team: '',
        tags: [],
        mitarbeiter: '', // Stellen Sie sicher, dass mitarbeiter enthalten ist
        wegweiser: '',
        language: '',
    };
};

export default function getPositions(callback: (positionen: Position[]) => void) {
    const positionCollectionRef = collection(db, 'position');
    const positionQuery = query(positionCollectionRef, orderBy('position'));

    const unsubscribe = onSnapshot(positionQuery, (snapshot) => {
        if (snapshot.empty) {
            console.log("Keine Daten gefunden");
            callback([]);
            return;
        }

        const fetchedPositionen: Position[] = snapshot.docs.map((doc) => {
            const data = doc.data();
            return adaptPositionData(data, doc.id);
        });

        callback(fetchedPositionen);
    }, (err) => {
        console.log('Fehler beim Laden der Daten: ' + err.message);
        callback([]);
    });

    return unsubscribe;
}