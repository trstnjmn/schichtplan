import {collection, onSnapshot, query} from "firebase/firestore";
import {db} from "@/app/lib/firebase";
import {AssignmentDetails, DayWithTimeSlots, Position, TimeSlot} from "@/app/lib/types";
import {DocumentData} from "@firebase/firestore";

const adaptPositionData = (data: DocumentData, id: string): Position => {
    const defaultPosition: Position = {
        positionsId: id,
        position: '',
        tags: [],
        funk: false,
        raeumungsposition: false,
        elder: false,
        details: '',
        team: '',
        mitarbeiter: '',
        wegweiser: '',
        wegweiserUrl: '',
        language: '',
        assignments: {},
        parkausweisAbgegeben: false,
        parkausweisErhalten: false,
    };

    if (data.tags && Array.isArray(data.tags)) {
        return {
            ...defaultPosition,
            ...data as Partial<Position>,
            positionsId: id,
            tags: data.tags as DayWithTimeSlots[],
            mitarbeiter: (data.mitarbeiter as string) || defaultPosition.mitarbeiter,
            assignments: (data.assignments as { [key: string]: AssignmentDetails }) || defaultPosition.assignments,
            parkausweisAbgegeben: (data.parkausweisAbgegeben as boolean) || defaultPosition.parkausweisAbgegeben,
            parkausweisErhalten: (data.parkausweisErhalten as boolean) || defaultPosition.parkausweisErhalten,
        };
    }

    if (data.schicht && typeof data.schicht === 'string') {
        const von = (data.von as string) || '';
        const bis = (data.bis as string) || '';
        const timeSlots: TimeSlot[] = von && bis ? [{ von, bis }] : [];

        return {
            ...defaultPosition,
            positionsId: id,
            position: (data.position as string) || defaultPosition.position,
            raeumungsposition: (data.raeumungsposition as boolean) || defaultPosition.raeumungsposition,
            funk: (data.funk as boolean) || defaultPosition.funk,
            elder: (data.elder as boolean) || defaultPosition.elder,
            details: (data.details as string) || defaultPosition.details,
            team: (data.team as string) || defaultPosition.team,
            mitarbeiter: (data.mitarbeiter as string) || defaultPosition.mitarbeiter,
            tags: [
                {
                    tag: data.schicht as string,
                    timeSlots: timeSlots,
                    ganztagig: false,
                },
            ],
            wegweiser: (data.wegweiser as string) || defaultPosition.wegweiser,
            wegweiserUrl: (data.wegweiserUrl as string) || defaultPosition.wegweiserUrl,
            language: (data.language as string) || defaultPosition.language,
        };
    }

    return defaultPosition;
};

export default function getPositions(callback: (positionen: Position[]) => void) {
    const positionCollectionRef = collection(db, 'position');
    const positionQuery = query(positionCollectionRef);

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

        fetchedPositionen.sort((a, b) => a.position.localeCompare(b.position));
        callback(fetchedPositionen);
    }, (err) => {
        console.log('Fehler beim Laden der Daten: ' + err.message);
        callback([]);
    });
}