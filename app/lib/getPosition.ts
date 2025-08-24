import { collection, onSnapshot, query, orderBy, DocumentData } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import { Position, AssignmentDetails } from "@/app/lib/types"; // AssignmentDetails importieren

const adaptPositionData = (data: DocumentData, id: string): Position => {
    const adaptedAssignments: { [timeSlotKey: string]: AssignmentDetails } = {};
    if (data.assignments) {
        for (const key in data.assignments) {
            const value = data.assignments[key];
            if (typeof value === 'string') {
                adaptedAssignments[key] = {
                    mitarbeiterId: value,
                    parkausweisAbgegeben: false,
                    parkausweisErhalten: false,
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

    const commonProps = {
        positionsId: id,
        position: data.position || '',
        funk: data.funk || false,
        raeumungsposition: data.raeumungsposition || false,
        elder: data.elder || false,
        details: data.details || '',
        team: data.team || '',
        mitarbeiter: data.mitarbeiter || '',
        wegweiser: data.wegweiser || '',
        language: data.language || '',
        assignments: adaptedAssignments,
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

    return {
        ...commonProps,
        tags: [],
    };
};

export default function getPositions(callback: (positionen: Position[]) => void) {
    const positionCollectionRef = collection(db, 'position');
    const positionQuery = query(positionCollectionRef, orderBy('position'));

    onSnapshot(positionQuery, (snapshot) => {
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

    return;
}
