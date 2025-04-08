import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/app/lib/firebase";

export interface Positionen {
    positionsId?: string;
    position: string;
    raeumungsposition: boolean;
    funk: boolean;
    details: string;
    team: string;
    freitag1: Tag;
    freitag2: Tag;
    freitag3: Tag;
    freitag4: Tag;
    freitag5: Tag;
    freitagDauer: Tag;
    samstag1: Tag;
    samstag2: Tag;
    samstag3: Tag;
    samstag4: Tag;
    samstag5: Tag;
    samstagDauer: Tag;
    sonntag1: Tag;
    sonntag2: Tag;
    sonntag3: Tag;
    sonntag4: Tag;
    sonntag5: Tag;
    sonntagDauer: Tag;
    [key: string]: unknown;
}

export interface Tag {
    von: string;
    bis: string;
    pause: boolean;
    mitarbeiter: string;
}

export  const positionsTage = [
    { id: 'freitag1', label: 'Freitag früh' },
    { id: 'freitag2', label: 'Freitag mittag' },
    { id: 'freitag3', label: 'Freitag mittag' },
    { id: 'freitag4', label: 'Freitag abend' },
    { id: 'freitag5', label: 'Freitag open end' },
    { id: 'freitagDauer', label: 'Freitag dauer' },
    { id: 'samstag1', label: 'Samstag früh' },
    { id: 'samstag2', label: 'Samstag mittag' },
    { id: 'samstag3', label: 'Samstag mittag' },
    { id: 'samstag4', label: 'Samstag abend' },
    { id: 'samstag5', label: 'Samstag open end' },
    { id: 'samstagDauer', label: 'Samstag dauer' },
    { id: 'sonntag1', label: 'Sonntag früh' },
    { id: 'sonntag2', label: 'Sonntag mittag' },
    { id: 'sonntag3', label: 'Sonntag mittag' },
    { id: 'sonntag4', label: 'Sonntag abend' },
    { id: 'sonntag5', label: 'Sonntag open end' },
    { id: 'sonntagDauer', label: 'Sonntag dauer' }
];

export default function getPositionen(callback: (positionen: Positionen[]) => void) {
    const teamCollection = collection(db, 'positionen');

    onSnapshot(teamCollection, (snapshot) => {
        if (snapshot.empty) {
            console.log("Keine Daten gefunden");
            return;
        }

        const fetchedPositionen: Positionen[] = snapshot.docs.map((doc) => {
            const data = doc.data();
            console.log(data); // Ausgabe der Daten aus Firestore
            return {
                positionsId: doc.id,
                position: data.position || '',
                raeumungsposition: data.raeumungsposition || false,
                funk: data.funk || false,
                details: data.details || '',
                team: data.team || '',
                freitag1: data.freitag1 || { von: '', bis: '', pause: false, mitarbeiter: '' },
                freitag2: data.freitag2 || { von: '', bis: '', pause: false, mitarbeiter: '' },
                freitag3: data.freitag3 || { von: '', bis: '', pause: false, mitarbeiter: '' },
                freitag4: data.freitag4 || { von: '', bis: '', pause: false,mitarbeiter: '' },
                freitag5: data.freitag5 || { von: '', bis: '', pause: false,mitarbeiter: '' },
                freitagDauer: data.freitag5 || { von: '', bis: '', pause: false, mitarbeiter: '' },
                samstag1: data.samstag1 || { von: '', bis: '', pause: false, mitarbeiter: '' },
                samstag2: data.samstag2 || { von: '', bis: '', pause: false, mitarbeiter: '' },
                samstag3: data.samstag3 || { von: '', bis: '', pause: false, mitarbeiter: '' },
                samstag4: data.samstag4 || { von: '', bis: '', pause: false, mitarbeiter: '' },
                samstag5: data.samstag5 || { von: '', bis: '', pause: false, mitarbeiter: '' },
                samstagDauer: data.samstag5 || { von: '', bis: '', pause: false, mitarbeiter: '' },
                sonntag1: data.sonntag1 || { von: '', bis: '', pause: false, mitarbeiter: '' },
                sonntag2: data.sonntag2 || { von: '', bis: '', pause: false, mitarbeiter: '' },
                sonntag3: data.sonntag3 || { von: '', bis: '', pause: false, mitarbeiter: '' },
                sonntag4: data.sonntag4 || { von: '', bis: '', pause: false, mitarbeiter: '' },
                sonntag5: data.sonntag5 || { von: '', bis: '', pause: false, mitarbeiter: '' },
                sonntagDauer: data.sonntag5 || { von: '', bis: '',  pause: false, mitarbeiter: '' },
            };
        });
        callback(fetchedPositionen); // Pass the fetched data to the callback
    }, (err) => {
        console.log('Fehler beim Laden der Daten: ' + err.message);
    });

}
