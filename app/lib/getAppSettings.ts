import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import { AppSettings } from "@/app/lib/types";

const settingsDocId = "app_settings";

export default function getAppSettings(
  callback: (settings: AppSettings | null) => void,
) {
  const settingsDocRef = doc(db, "settings", settingsDocId);

  return onSnapshot(
    settingsDocRef,
    (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();

        const settingsData: AppSettings = {
          active: data.active ?? false,
          appName: data.appName || "",
          languages: data.languages || [],
          links: data.links ?? [],
          parkausweisLimit: data.parkausweisLimit || "08:30",
          activeDays:
            Array.isArray(data.activeDays) && data.activeDays.length > 0
              ? data.activeDays
              : ["Freitag", "Samstag", "Sonntag"],
        };

        callback(settingsData);
      } else {
        console.warn("App-Einstellungen Dokument nicht gefunden.");
        callback(null);
      }
    },
    (error) => {
      console.error("Firebase Snapshot Fehler:", error);
      callback(null);
    },
  );
}
