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
    { id: 'freitag1', label: 'Freitag Früh' },
    { id: 'freitag2', label: 'Freitag Vormittag' },
    { id: 'freitag3', label: 'Freitag Mittag' },
    { id: 'freitag4', label: 'Freitag Nachmittag' },
    { id: 'freitag5', label: 'Freitag Abend' },
    { id: 'freitagDauer', label: 'Freitag Dauer' },
    { id: 'samstag1', label: 'Samstag Früh' },
    { id: 'samstag2', label: 'Samstag Vormittag' },
    { id: 'samstag3', label: 'Samstag Mittag' },
    { id: 'samstag4', label: 'Samstag Nachmittag' },
    { id: 'samstag5', label: 'Samstag Abend' },
    { id: 'samstagDauer', label: 'Samstag Dauer' },
    { id: 'sonntag1', label: 'Sonntag Früh' },
    { id: 'sonntag2', label: 'Sonntag Vormittag' },
    { id: 'sonntag3', label: 'Sonntag Mittag' },
    { id: 'sonntag4', label: 'Sonntag Nachmittag' },
    { id: 'sonntag5', label: 'Sonntag Abend' },
    { id: 'sonntagDauer', label: 'Sonntag Dauer' }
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
