import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '@/app/lib/firebase';
import {Teams} from "@/app/lib/types";

export default function getTeams(callback: (teams: Teams[]) => void) {
    const teamCollection = collection(db, 'team');

    onSnapshot(teamCollection, (snapshot) => {
        const fetchedTeams: Teams[] = snapshot.docs.map((doc) => ({
            teamId: doc.id,
            team: doc.data().team || '',
        }));
        callback(fetchedTeams); // Pass the fetched data to the callback
    }, (err) => {
        console.log('Fehler beim Laden der Daten: ' + err.message);
    });
}
