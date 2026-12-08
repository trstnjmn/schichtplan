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
import { onSnapshot } from "firebase/firestore";
import { publicAccessDoc } from "@/app/lib/firestorePaths";
import { useTenant } from "@/app/lib/TenantProvider";

interface DataContextValue {
  mitarbeiterListe: Mitarbeiter[];
  positionenListe: Position[];
  teams: Teams[];
  settings: AppSettings | null;
  /** Richtext-Info der gesamten Abteilung (aus dem öffentlich lesbaren Dokument). */
  instanceInfo: string;
  dataLoaded: boolean;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { tenantId, ready } = useTenant();
  const [mitarbeiterListe, setMitarbeiterListe] = useState<Mitarbeiter[]>([]);
  const [positionenListe, setPositionenListe] = useState<Position[]>([]);
  const [teams, setTeams] = useState<Teams[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [instanceInfo, setInstanceInfo] = useState("");
  const [dataLoaded, setDataLoaded] = useState(false);

  const loadState = useRef({
    mitarbeiter: false,
    positionen: false,
    teams: false,
    settings: false,
  });

  useEffect(() => {
    // Tenant-Wechsel: alte Daten sofort verwerfen und neu abonnieren.
    setMitarbeiterListe([]);
    setPositionenListe([]);
    setTeams([]);
    setSettings(null);
    setInstanceInfo("");
    setDataLoaded(false);
    loadState.current = {
      mitarbeiter: false,
      positionen: false,
      teams: false,
      settings: false,
    };

    if (!ready) return;
    if (!tenantId) {
      // z. B. Sysadmin ohne geöffneten Tenant: keine Daten zu laden.
      setDataLoaded(true);
      return;
    }

    const markLoaded = (source: keyof typeof loadState.current) => {
      loadState.current = { ...loadState.current, [source]: true };
      if (Object.values(loadState.current).every(Boolean)) {
        setDataLoaded(true);
      }
    };

    const fallbackTimer = window.setTimeout(() => setDataLoaded(true), 5000);

    const unsubMitarbeiter = getMitarbeiter(tenantId, (mitarbeiter) => {
      mitarbeiter.sort((a, b) => a.name.localeCompare(b.name));
      setMitarbeiterListe(mitarbeiter);
      markLoaded("mitarbeiter");
    });

    const unsubPositionen = getPositions(tenantId, (positionen) => {
      setPositionenListe(positionen);
      markLoaded("positionen");
    });

    const unsubTeams = getTeams(tenantId, (nextTeams) => {
      setTeams(nextTeams);
      markLoaded("teams");
    });

    const unsubSettings = getAppSettings(tenantId, (data) => {
      setSettings(data);
      markLoaded("settings");
    });

    const unsubInstanceInfo = onSnapshot(
      publicAccessDoc(tenantId),
      (snap) => setInstanceInfo((snap.data()?.info as string) || ""),
      (error) => console.error("Firebase Snapshot Fehler:", error),
    );

    return () => {
      window.clearTimeout(fallbackTimer);
      unsubMitarbeiter();
      unsubPositionen();
      unsubTeams();
      unsubSettings();
      unsubInstanceInfo();
    };
  }, [tenantId, ready]);

  const value = useMemo(
    () => ({
      mitarbeiterListe,
      positionenListe,
      teams,
      settings,
      instanceInfo,
      dataLoaded,
    }),
    [
      mitarbeiterListe,
      positionenListe,
      teams,
      settings,
      instanceInfo,
      dataLoaded,
    ],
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
