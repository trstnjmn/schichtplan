import React from "react";
import {
  beispielMitarbeiter,
  beispielPosition,
  beispielSettings,
  beispielTeams,
} from "../fixtures";
import type {
  AppSettings,
  Mitarbeiter,
  Position,
  Teams,
} from "@/app/lib/types";

export interface DataContextValue {
  mitarbeiterListe: Mitarbeiter[];
  positionenListe: Position[];
  teams: Teams[];
  settings: AppSettings | null;
  instanceInfo: string;
  dataLoaded: boolean;
}

const value: DataContextValue = {
  mitarbeiterListe: [beispielMitarbeiter],
  positionenListe: [beispielPosition],
  teams: beispielTeams,
  settings: beispielSettings,
  instanceInfo: "<p>Informationen der Abteilung</p>",
  dataLoaded: true,
};

export function DataProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export function useData(): DataContextValue {
  return value;
}
