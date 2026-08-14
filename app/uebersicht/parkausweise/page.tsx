"use client";

import React, { useEffect, useState } from "react";
import Parkausweise from "@/app/components/Parkausweise";
import TeamFilter from "@/app/components/TeamFilter";
import LanguageFilter from "@/app/components/LanguageFilter";
import ViewToggle from "@/app/components/ViewToggle";
import ClearFilterButton from "@/app/components/ClearFilterButton";
import { useViewMode } from "@/app/lib/useViewMode";
import { auth } from "@/app/lib/firebase";
import { useData } from "@/app/lib/DataProvider";

export default function ParkausweisePage() {
  const { mitarbeiterListe, positionenListe, settings, dataLoaded } = useData();
  const [isAdmin, setIsAdmin] = useState(false);
  const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>("");
  const [languageFilter, setLanguageFilter] = useState<string>("");
  const [viewMode, setViewMode] = useViewMode("viewMode:parkausweise");
  const [dayFilter, setDayFilter] = useState<string | null>(null);

  const handleClearFilters = () => {
    setTeamFilterPositionen("");
    setLanguageFilter("");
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
    <>
      {settings?.active || isAdmin ? (
        <div className="p-4 bg-base-200">
          <h2 className="text-2xl font-bold mb-2">Übersicht Parkausweise</h2>
          <div className="flex flex-wrap items-start gap-2 mb-2">
            <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4 flex-1">
              <div className="col-span-2 md:col-span-1 flex flex-row gap-2">
                <ClearFilterButton onClick={handleClearFilters} />
                <TeamFilter
                  filterValue={teamFilterPositionen}
                  onChange={setTeamFilterPositionen}
                  showUnassigned
                />
              </div>

              <LanguageFilter
                filterValue={languageFilter}
                onChange={setLanguageFilter}
              />
              <ViewToggle viewMode={viewMode} onChange={setViewMode} />
            </div>
          </div>
          <Parkausweise
            positionenListe={positionenListe}
            mitarbeiterListe={mitarbeiterListe}
            teamFilterPositionen={teamFilterPositionen}
            languageFilter={languageFilter}
            viewMode={viewMode}
            dayFilter={dayFilter}
            onDayFilterChange={setDayFilter}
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
  );
}
