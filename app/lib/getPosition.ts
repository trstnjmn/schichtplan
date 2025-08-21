import { collection, onSnapshot, query, orderBy, DocumentData } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import { Position, AssignmentDetails } from "@/app/lib/types"; // AssignmentDetails importieren

const adaptPositionData = (data: DocumentData, id: string): Position => {
    // Hilfsfunktion zur Anpassung der Zuweisungsdaten
    const adaptedAssignments: { [timeSlotKey: string]: AssignmentDetails } = {};
    if (data.assignments) {
        for (const key in data.assignments) {
            const value = data.assignments[key];
            if (typeof value === 'string') {
                // Altes Format: Nur mitarbeiterId als String
                adaptedAssignments[key] = {
                    mitarbeiterId: value,
                    parkausweisAbgegeben: false, // Standardwert für alte Daten
                    parkausweisErhalten: false,  // Standardwert für alte Daten
                };
            } else if (typeof value === 'object' && value !== null && 'mitarbeiterId' in value) {
                // Neues Format: AssignmentDetails-Objekt
                adaptedAssignments[key] = {
                    mitarbeiterId: value.mitarbeiterId,
                    parkausweisAbgegeben: value.parkausweisAbgegeben || false,
                    parkausweisErhalten: value.parkausweisErhalten || false,
                };
            }
        }
    }

    // Gemeinsame Eigenschaften für neue und alte Tag-Strukturen
    const commonProps = {
        positionsId: id,
        position: data.position || '',
        funk: data.funk || false,
        raeumungsposition: data.raeumungsposition || false,
        elder: data.elder || false,
        details: data.details || '',
        team: data.team || '',
        mitarbeiter: data.mitarbeiter || '', // Beibehalten, falls noch verwendet
        wegweiser: data.wegweiser || '',
        language: data.language || '',
        assignments: adaptedAssignments, // Verwende die angepassten Zuweisungen
        // Diese globalen Parkausweis-Felder sind jetzt redundant, aber bleiben zur Abwärtskompatibilität,
        // falls sie noch irgendwo im Code direkt an der Position verwendet werden.
        parkausweisAbgegeben: data.parkausweisAbgegeben || false,
        parkausweisErhalten: data.parkausweisErhalten || false,
    };

    if (data.tags) {
        return {
            ...commonProps,
            tags: data.tags || [],
        };
    }

    if (data.schicht) {
        return {
            ...commonProps,
            tags: [
                {
                    tag: data.schicht,
                    timeSlots: [
                        {
                            von: data.von || '',
                            bis: data.bis || '',
                        },
                    ],
                },
            ],
        };
    }

    // Fallback für leere oder unbekannte Struktur
    return {
        ...commonProps,
        tags: [],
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
