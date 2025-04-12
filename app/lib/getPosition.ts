import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import {Position} from "@/app/lib/types";

export default function getPosition(callback: (positionen: Position[]) => void) {
    const teamCollection = collection(db, 'position');

    onSnapshot(teamCollection, (snapshot) => {
        if (snapshot.empty) {
            console.log("Keine Daten gefunden");
            return;
        }

        const fetchedPositionen: Position[] = snapshot.docs.map((doc) => {
            const data = doc.data();
            return {
                positionsId: doc.id,
                position: data.position || '',
                schicht: data.schicht || '',
                raeumungsposition: data.raeumungsposition || false,
                funk: data.funk || false,
                details: data.details || '',
                team: data.team || '',
                von: data.von || '',
                bis: data.bis || '',
            };
        });
        callback(fetchedPositionen); // Pass the fetched data to the callback
    }, (err) => {
        console.log('Fehler beim Laden der Daten: ' + err.message);
    });

}
