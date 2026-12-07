import {
  onSnapshot,
  query,
  orderBy,
  DocumentData,
} from "firebase/firestore";
import { mitarbeiterCollection } from "@/app/lib/firestorePaths";
import { Mitarbeiter, DayWithTimeSlots, TimeSlot } from "@/app/lib/types";

// Helper function to adapt Firestore data to Mitarbeiter interface
const adaptMitarbeiterData = (data: DocumentData, id: string): Mitarbeiter => {
  let verfuegbareSchichten: DayWithTimeSlots[] = [];
  if (Array.isArray(data.verfuegbareSchichten)) {
    verfuegbareSchichten = data.verfuegbareSchichten.map(
      (day: DayWithTimeSlots) => ({
        tag: day.tag || "",
        timeSlots: Array.isArray(day.timeSlots)
          ? day.timeSlots.map((ts: TimeSlot) => ({
              von: ts.von || "",
              bis: ts.bis || "",
            }))
          : [],
        ganztagig: day.ganztagig || false,
      }),
    );
  }

  let languages: string[] = [];
  if (Array.isArray(data.languages)) {
    languages = data.languages.filter(() => true);
  }

  return {
    mitarbeiterId: id,
    name: data.name || "",
    extraschicht: data.extraschicht || false,
    funk: data.funk || false,
    elder: data.elder || false,
    verfuegbareSchichten,
    details: data.details || "",
    team: data.team || "",
    languages,
  };
};

export default function getMitarbeiter(
  tenantId: string,
  callback: (mitarbeiter: Mitarbeiter[]) => void,
): () => void {
  if (!tenantId) return () => {};
  const mitarbeiterQuery = query(
    mitarbeiterCollection(tenantId),
    orderBy("name"),
  );

  return onSnapshot(
    mitarbeiterQuery,
    (snapshot) => {
      if (snapshot.empty) {
        callback([]);
        return;
      }
      callback(
        snapshot.docs.map((doc) =>
          adaptMitarbeiterData(doc.data(), doc.id),
        ),
      );
    },
    (_err) => {
      console.error("Fehler beim Laden der Mitarbeiterdaten: " + _err.message);
      callback([]);
    },
  );
}
