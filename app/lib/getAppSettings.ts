import { onSnapshot } from "firebase/firestore";
import { settingsDoc } from "@/app/lib/firestorePaths";
import { AppSettings } from "@/app/lib/types";
import { WEEKDAYS_DISPLAY as allDays } from "@/app/lib/weekdays";

export default function getAppSettings(
  tenantId: string,
  callback: (settings: AppSettings | null) => void,
): () => void {
  if (!tenantId) {
    callback(null);
    return () => {};
  }

  return onSnapshot(
    settingsDoc(tenantId),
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
          info: data.info || "",
          appPasswordHash: data.appPasswordHash || "",
          appPassword: data.appPassword || "",
        };

        callback(settingsData);
      } else {
        callback(null);
      }
    },
    (error) => {
      console.error("Firebase Snapshot Fehler:", error);
      callback(null);
    },
  );
}
