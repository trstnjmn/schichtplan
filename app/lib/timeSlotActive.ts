import { TimeSlot } from "@/app/lib/types";
import {
  GET_DAY_TO_INDEX,
  WEEKDAYS_DATE_MAPPING as weekdays,
} from "@/app/lib/weekdays";

export function getDayName(date: Date): string {
  const mappedIndex = GET_DAY_TO_INDEX[date.getDay()];
  return mappedIndex !== undefined ? weekdays[mappedIndex] : "";
}

/** Prüft, ob ein Zeitslot jetzt aktiv ist (Minuten auf 5er-Schritte gerundet). */
export function isTimeSlotActive(
  tag: string,
  timeSlot: TimeSlot,
  time: Date,
): boolean {
  if (tag !== getDayName(time)) return false;

  const currentTotalMinutes = time.getHours() * 60 + time.getMinutes();
  const [vonHours, vonMinutes] = timeSlot.von.split(":").map(Number);
  const [bisHours, bisMinutes] = timeSlot.bis.split(":").map(Number);

  const start = vonHours * 60 + vonMinutes;
  const end = bisHours * 60 + bisMinutes;
  const roundedCurrent = Math.floor(currentTotalMinutes / 5) * 5;

  return roundedCurrent >= start && roundedCurrent < end;
}
