import { AppSettings } from "@/app/lib/types";
import { WEEKDAYS_DISPLAY } from "@/app/lib/weekdays";

/** Fallback, wenn in den Settings kein Wert gespeichert ist. */
export const DEFAULT_OFFENE_SCHICHTEN_PRO_MITARBEITER = 3;

export function defaultAppSettings(): AppSettings {
  return {
    active: true,
    appName: "Meine App",
    languages: [],
    links: [],
    parkausweisLimit: "08:30",
    activeDays: [...WEEKDAYS_DISPLAY],
    startDate: "",
    endDate: "",
    info: "",
    appPasswordHash: "",
    appPassword: "",
    offeneSchichtenProMitarbeiter: DEFAULT_OFFENE_SCHICHTEN_PRO_MITARBEITER,
  };
}
