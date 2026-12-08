import { Position } from "@/app/lib/types";
import { WEEKDAYS_DATE_MAPPING as weekdays } from "@/app/lib/weekdays";

export interface OffeneSchicht {
  positionName: string;
  tag: string;
  von: string;
  bis: string;
}

/** Alle nicht zugewiesenen Schichten einer Positionenliste für ein Team. */
export function getOffeneSchichten(
  positionenListe: Position[],
  team: string,
): OffeneSchicht[] {
  const result: OffeneSchicht[] = [];

  positionenListe.forEach((position) => {
    if (!position.team || position.team !== team) return;

    position.tags?.forEach((dayWithTimeSlots) => {
      dayWithTimeSlots.timeSlots.forEach((timeSlot, index) => {
        const timeSlotKey = `${dayWithTimeSlots.tag}-${index}`;
        const assignmentDetails = position.assignments?.[timeSlotKey];
        const istZugewiesen =
          !!assignmentDetails && !!assignmentDetails.mitarbeiterId;
        if (istZugewiesen) return;

        result.push({
          positionName: position.position,
          tag: dayWithTimeSlots.tag,
          von: timeSlot.von,
          bis: timeSlot.bis,
        });
      });
    });
  });

  return result.sort((a, b) => {
    const nameCompare = a.positionName.localeCompare(b.positionName);
    if (nameCompare !== 0) return nameCompare;
    const dayA = weekdays.indexOf(a.tag);
    const dayB = weekdays.indexOf(b.tag);
    if (dayA !== dayB) return dayA - dayB;
    return (a.von || "").localeCompare(b.von || "");
  });
}
