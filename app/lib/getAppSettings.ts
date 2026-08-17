import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import { AppSettings } from "@/app/lib/types";
import { WEEKDAYS_DISPLAY as allDays } from "@/app/lib/weekdays";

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

        const activeDaysRaw =
          Array.isArray(data.activeDays) && data.activeDays.length > 0
            ? data.activeDays
            : allDays.filter((d) =>
                ["Freitag", "Samstag", "Sonntag"].includes(d),
              );

        const settingsData: AppSettings = {
          active: data.active ?? false,
          appName: data.appName || "",
          languages: data.languages || [],
          links: data.links ?? [],
          parkausweisLimit: data.parkausweisLimit || "08:30",
          activeDays: [...activeDaysRaw].sort(
            (a, b) => allDays.indexOf(a) - allDays.indexOf(b),
          ),
          startDate: data.startDate || "",
          endDate: data.endDate || "",
          appPassword: data.appPassword || "",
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
