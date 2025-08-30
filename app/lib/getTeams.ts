// getTeams.ts
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '@/app/lib/firebase';
import {Link, Teams} from "@/app/lib/types";

export default function getTeams(callback: (teams: Teams[]) => void) {
    const teamCollection = collection(db, 'team');

    onSnapshot(teamCollection, (snapshot) => {
        const fetchedTeams: Teams[] = snapshot.docs.map((doc) => ({
            teamId: doc.id,
            team: doc.data().team || '',
            links: (doc.data().links as Link[] || []).map(linkItem => ({
                title: linkItem.title ||  '',
                link: linkItem.link ||  '',
            })),
        }));

        const sortierteTeams = fetchedTeams.sort((a, b) =>
            a.team.localeCompare(b.team)
        );

        callback(sortierteTeams);
    }, (err) => {
        console.log('Fehler beim Laden der Daten: ' + err.message);
    });
}