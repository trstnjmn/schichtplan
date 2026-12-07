import { onSnapshot, query } from "firebase/firestore";
import { positionCollection } from "@/app/lib/firestorePaths";
import {
  AssignmentDetails,
  DayWithTimeSlots,
  Position,
  TimeSlot,
} from "@/app/lib/types";
import { DocumentData } from "@firebase/firestore";

const adaptPositionData = (data: DocumentData, id: string): Position => {
  const defaultPosition: Position = {
    positionsId: id,
    position: "",
    tags: [],
    funk: false,
    elder: false,
    sitzplatz: false,
    openEnd: false,
    details: "",
    team: "",
    mitarbeiter: "",
    wegweiser: "",
    wegweiserUrl: "",
    language: "",
    assignments: {},
    parkausweisAbgegeben: false,
    parkausweisErhalten: false,
  };

  if (data.tags && Array.isArray(data.tags)) {
    return {
      ...defaultPosition,
      ...(data as Partial<Position>),
      positionsId: id,
      tags: data.tags as DayWithTimeSlots[],
      mitarbeiter: (data.mitarbeiter as string) || defaultPosition.mitarbeiter,
      assignments:
        (data.assignments as { [key: string]: AssignmentDetails }) ||
        defaultPosition.assignments,
      parkausweisAbgegeben:
        (data.parkausweisAbgegeben as boolean) ||
        defaultPosition.parkausweisAbgegeben,
      parkausweisErhalten:
        (data.parkausweisErhalten as boolean) ||
        defaultPosition.parkausweisErhalten,
    };
  }

  if (data.schicht && typeof data.schicht === "string") {
    const von = (data.von as string) || "";
    const bis = (data.bis as string) || "";
    const timeSlots: TimeSlot[] = von && bis ? [{ von, bis }] : [];

    return {
      ...defaultPosition,
      positionsId: id,
      position: (data.position as string) || defaultPosition.position,
      funk: (data.funk as boolean) || defaultPosition.funk,
      elder: (data.elder as boolean) || defaultPosition.elder,
      sitzplatz: (data.sitzplatz as boolean) || defaultPosition.sitzplatz,
      openEnd: (data.openEnd as boolean) || defaultPosition.openEnd,
      details: (data.details as string) || defaultPosition.details,
      team: (data.team as string) || defaultPosition.team,
      mitarbeiter: (data.mitarbeiter as string) || defaultPosition.mitarbeiter,
      tags: [
        {
          tag: data.schicht as string,
          timeSlots: timeSlots,
          ganztagig: false,
        },
      ],
      wegweiser: (data.wegweiser as string) || defaultPosition.wegweiser,
      wegweiserUrl:
        (data.wegweiserUrl as string) || defaultPosition.wegweiserUrl,
      language: (data.language as string) || defaultPosition.language,
    };
  }

  return defaultPosition;
};

export default function getPositions(
  tenantId: string,
  callback: (positionen: Position[]) => void,
): () => void {
  if (!tenantId) return () => {};
  const positionQuery = query(positionCollection(tenantId));

  const unsubscribe = onSnapshot(
    positionQuery,
    (snapshot) => {
      if (snapshot.empty) {
        callback([]);
        return;
      }

      const fetchedPositionen: Position[] = snapshot.docs.map((doc) => {
        const data = doc.data();
        return adaptPositionData(data, doc.id);
      });

      fetchedPositionen.sort((a, b) => a.position.localeCompare(b.position));
      callback(fetchedPositionen);
    },
    (_err) => {
      console.error(_err);
      callback([]);
    },
  );

  return unsubscribe;
}
