import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import { Position } from "@/app/lib/types";

// Funktion, um alte Daten in die neue Struktur zu konvertieren
const adaptPositionData = (data: any, id: string): Position => {
    // Prüfen, ob die Position das neue 'tags'-Array enthält
    if (data.tags) {
        return {
            positionsId: id,
            // '...data' schließt die Eigenschaft 'andereSprache' automatisch ein
            ...data,
        };
    }

    // Wenn 'tags' nicht vorhanden ist, aber 'schicht' existiert, konvertieren
    if (data.schicht) {
        return {
            positionsId: id,
            position: data.position || '',
            raeumungsposition: data.raeumungsposition || false,
            funk: data.funk || false,
            elder: data.elder || false,
            // NEU: 'andereSprache' hinzufügen und Standardwert setzen
            andereSprache: data.andereSprache || false,
            details: data.details || '',
            team: data.team || '',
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

    // Wenn keine der Strukturen passt, eine leere, standardisierte Position zurückgeben
    return {
        positionsId: id,
        position: '',
        raeumungsposition: false,
        funk: false,
        elder: false,
        // NEU: 'andereSprache' hinzufügen und Standardwert setzen
        andereSprache: false,
        details: '',
        team: '',
        tags: [],
    };
};

export default function getPosition(callback: (positionen: Position[]) => void) {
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
            // Daten vor der Rückgabe anpassen
            return adaptPositionData(data, doc.id);
        });

        callback(fetchedPositionen);
    }, (err) => {
        console.log('Fehler beim Laden der Daten: ' + err.message);
        callback([]);
    });
}