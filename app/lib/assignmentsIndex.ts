import type { AssignmentDetails, Position, TimeSlot } from "@/app/lib/types";
import { WEEKDAYS_DATE_MAPPING } from "@/app/lib/weekdays";

export interface EmployeeAssignment {
  tag: string;
  position: Position;
  timeSlot: TimeSlot;
  assignmentDetails: AssignmentDetails;
  timeSlotKey: string;
}

/** MitarbeiterId -> sortierte Zuweisungen. Einmal pro Positions-Update bauen. */
export type AssignmentsIndex = Map<string, EmployeeAssignment[]>;

export function buildAssignmentsIndex(
  positionenListe: Position[],
): AssignmentsIndex {
  const index: AssignmentsIndex = new Map();

  positionenListe.forEach((pos) => {
    if (!pos.assignments) return;
    Object.entries(pos.assignments).forEach(([timeSlotKey, assignedValue]) => {
      if (
        !assignedValue ||
        typeof assignedValue !== "object" ||
        !("mitarbeiterId" in assignedValue) ||
        !assignedValue.mitarbeiterId
      ) {
        return;
      }

      const [dayTag, timeSlotIndexStr] = timeSlotKey.split("-");
      const timeSlotIndex = parseInt(timeSlotIndexStr, 10);
      const timeSlot = pos.tags?.find((tag) => tag.tag === dayTag)?.timeSlots?.[
        timeSlotIndex
      ];
      if (!timeSlot) return;

      const list = index.get(assignedValue.mitarbeiterId) || [];
      list.push({
        tag: dayTag,
        position: pos,
        timeSlot,
        assignmentDetails: assignedValue,
        timeSlotKey,
      });
      index.set(assignedValue.mitarbeiterId, list);
    });
  });

  index.forEach((list) => {
    list.sort((a, b) => {
      const dayA = WEEKDAYS_DATE_MAPPING.indexOf(a.tag);
      const dayB = WEEKDAYS_DATE_MAPPING.indexOf(b.tag);
      if (dayA !== dayB) return dayA - dayB;
      return (a.timeSlot.von || "").localeCompare(b.timeSlot.von || "");
    });
  });

  return index;
}
