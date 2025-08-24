// getAppSettings.ts
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/app/lib/firebase';
import { AppSettings } from "@/app/lib/types";

const settingsDocId = "app_settings";

export default function getAppSettings(callback: (settings: AppSettings | null) => void) {
    const settingsDocRef = doc(db, 'settings', settingsDocId);

    onSnapshot(settingsDocRef, (docSnap) => {
        if (docSnap.exists()) {
            const data = docSnap.data();
            const settingsData: AppSettings = {
                active: data.active || false,
                appName: data.appName || '',
                languages: data.languages || [],
            };
            callback(settingsData);
        } else {
            console.warn("App-Einstellungen Dokument nicht gefunden.");
            callback(null);
        }
    }, (err) => {
        console.log('Fehler beim Laden der App-Einstellungen: ' + err.message);
        callback(null);
    });
}