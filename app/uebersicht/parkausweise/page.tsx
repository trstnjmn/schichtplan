"use client";

import React, { useEffect, useState } from "react";
import Parkausweise from "@/app/components/Parkausweise";
import FilterPanel from "@/app/components/FilterPanel";
import { useViewMode } from "@/app/lib/useViewMode";
import { WEEKDAYS_DISPLAY } from "@/app/lib/weekdays";
import { auth } from "@/app/lib/firebase";
import { useData } from "@/app/lib/DataProvider";
import AdminGate from "@/app/components/AdminGate";

export default function ParkausweisePage() {
  const { mitarbeiterListe, positionenListe, settings, dataLoaded } = useData();
  const [isAdmin, setIsAdmin] = useState(false);
  const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>("");
  const [languageFilter, setLanguageFilter] = useState<string>("");
  const [searchTermPosition, setSearchTermPosition] = useState<string>("");
  const [searchTermMitarbeiter, setSearchTermMitarbeiter] =
    useState<string>("");
  const [viewMode, setViewMode] = useViewMode("viewMode:parkausweise");
  const [dayFilter, setDayFilter] = useState<string | null>(null);

  const handleClearFilters = () => {
    setTeamFilterPositionen("");
    setLanguageFilter("");
    setSearchTermPosition("");
    setSearchTermMitarbeiter("");
    setDayFilter(null);
  };

  useEffect(() => {
    return auth.onAuthStateChanged((user) => {
      setIsAdmin(!!user);
    });
  }, []);

  if (!dataLoaded) {
    return (
      <div className="flex justify-center items-center h-screen">
        <span className="loading loading-spinner loading-lg text-primary"></span>
        <p className="ml-2">Daten werden geladen...</p>
      </div>
    );
  }

  return (
    <AdminGate>
      <>
        {settings?.active || isAdmin ? (
          <div className="p-2 bg-base-200">
            <h2 className="text-2xl font-bold mb-2">Übersicht Parkausweise</h2>
            <FilterPanel
              storageKey="filterPanel:parkausweise"
              onClearFilters={handleClearFilters}
              positionSearch={{
                value: searchTermPosition,
                onChange: setSearchTermPosition,
              }}
              mitarbeiterSearch={{
                value: searchTermMitarbeiter,
                onChange: setSearchTermMitarbeiter,
              }}
              team={{
                value: teamFilterPositionen,
                onChange: setTeamFilterPositionen,
                showUnassigned: true,
              }}
              language={{ value: languageFilter, onChange: setLanguageFilter }}
              day={{
                value: dayFilter ?? "",
                onChange: (v) => setDayFilter(v || null),
                days: (settings?.activeDays && settings.activeDays.length > 0
                  ? settings.activeDays
                  : [...WEEKDAYS_DISPLAY]) as string[],
              }}
            ></FilterPanel>
            <Parkausweise
              positionenListe={positionenListe}
              mitarbeiterListe={mitarbeiterListe}
              teamFilterPositionen={teamFilterPositionen}
              languageFilter={languageFilter}
              searchTermPosition={searchTermPosition}
              searchTermMitarbeiter={searchTermMitarbeiter}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              dayFilter={dayFilter}
            />
          </div>
        ) : (
          <div className="flex justify-center items-center h-screen">
            <div className="alert alert-warning shadow-lg max-w-lg m-8">
              <div className="text-center text-2xl p-8">
                <span>Der Schichtplan wurde noch nicht freigegeben</span>
              </div>
            </div>
          </div>
        )}
      </>
    </AdminGate>
  );
}
