"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AppSettings, Mitarbeiter, Position, Teams } from "@/app/lib/types";
import getMitarbeiter from "@/app/lib/getMitarbeiter";
import getPositions from "@/app/lib/getPositions";
import getTeams from "@/app/lib/getTeams";
import getAppSettings from "@/app/lib/getAppSettings";

interface DataContextValue {
  mitarbeiterListe: Mitarbeiter[];
  positionenListe: Position[];
  teams: Teams[];
  settings: AppSettings | null;
  dataLoaded: boolean;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [mitarbeiterListe, setMitarbeiterListe] = useState<Mitarbeiter[]>([]);
  const [positionenListe, setPositionenListe] = useState<Position[]>([]);
  const [teams, setTeams] = useState<Teams[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [dataLoaded, setDataLoaded] = useState(false);

  const mitarbeiterLoaded = useRef(false);
  const positionenLoaded = useRef(false);

  useEffect(() => {
    const unsubMitarbeiter = getMitarbeiter((mitarbeiter) => {
      mitarbeiter.sort((a, b) => {
        if (a.name < b.name) return -1;
        if (a.name > b.name) return 1;
        return 0;
      });
      setMitarbeiterListe(mitarbeiter);
      mitarbeiterLoaded.current = true;
      if (positionenLoaded.current) setDataLoaded(true);
    });

    const unsubPositionen = getPositions((positionen) => {
      setPositionenListe(positionen);
      positionenLoaded.current = true;
      if (mitarbeiterLoaded.current) setDataLoaded(true);
    });

    const unsubTeams = getTeams((teams) => {
      setTeams(teams);
    });

    const unsubSettings = getAppSettings((data) => {
      setSettings(data);
    });

    return () => {
      unsubMitarbeiter();
      unsubPositionen();
      unsubTeams();
      unsubSettings();
    };
  }, []);

  const value = useMemo(
    () => ({ mitarbeiterListe, positionenListe, teams, settings, dataLoaded }),
    [mitarbeiterListe, positionenListe, teams, settings, dataLoaded],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) {
    throw new Error("useData must be used within a DataProvider");
  }
  return ctx;
}
