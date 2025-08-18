import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import { Position } from "@/app/lib/types";

const adaptPositionData = (data: any, id: string): Position => {
    if (data.tags) {
        return {
            positionsId: id,
            ...data,
            mitarbeiter: data.mitarbeiter || '',
        };
    }

    if (data.schicht) {
        return {
            positionsId: id,
            position: data.position || '',
            raeumungsposition: data.raeumungsposition || false,
            funk: data.funk || false,
            elder: data.elder || false,
            details: data.details || '',
            team: data.team || '',
            mitarbeiter: data.mitarbeiter || '',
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
            wegweiser: data.wegweiser || '',
            language: data.language || '',
        };
    }

    return {
        positionsId: id,
        position: '',
        raeumungsposition: false,
        funk: false,
        elder: false,
        details: '',
        team: '',
        tags: [],
        mitarbeiter: '',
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