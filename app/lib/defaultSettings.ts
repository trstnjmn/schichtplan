import { AppSettings } from "@/app/lib/types";
import { WEEKDAYS_DISPLAY } from "@/app/lib/weekdays";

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
  };
}
