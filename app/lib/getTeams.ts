import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '@/app/lib/firebase';
import {Teams} from "@/app/lib/types";

export default function getTeams(callback: (teams: Teams[]) => void) {
    const teamCollection = collection(db, 'team');

    onSnapshot(teamCollection, (snapshot) => {
        const fetchedTeams: Teams[] = snapshot.docs.map((doc) => ({
            teamId: doc.id,
            team: doc.data().team || '',
            link: doc.data().link || '',
        }));

        // Sortiere das fetchedTeams Array nach dem Teamnamen
        const sortierteTeams = fetchedTeams.sort((a, b) =>
            a.team.localeCompare(b.team)
        );

        callback(sortierteTeams); // Pass the sorted data to the callback
    }, (err) => {
        console.log('Fehler beim Laden der Daten: ' + err.message);
    });
}