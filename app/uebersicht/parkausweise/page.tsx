"use client";

import React, { useEffect, useState } from "react";
import Parkausweise from "@/app/components/Parkausweise";
import TeamFilter from "@/app/components/TeamFilter";
import LanguageFilter from "@/app/components/LanguageFilter";
import ViewToggle, { ViewMode } from "@/app/components/ViewToggle";
import { auth } from "@/app/lib/firebase";
import { useData } from "@/app/lib/DataProvider";

export default function ParkausweisePage() {
  const { mitarbeiterListe, positionenListe, settings, dataLoaded } = useData();
  const [isAdmin, setIsAdmin] = useState(false);
  const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>("");
  const [languageFilter, setLanguageFilter] = useState<string>("");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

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
          <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-2">
            <TeamFilter
              filterValue={teamFilterPositionen}
              onChange={setTeamFilterPositionen}
              showUnassigned
            />
            <LanguageFilter
              filterValue={languageFilter}
              onChange={setLanguageFilter}
            />
            <ViewToggle viewMode={viewMode} onChange={setViewMode} />
          </div>
          <Parkausweise
            positionenListe={positionenListe}
            mitarbeiterListe={mitarbeiterListe}
            teamFilterPositionen={teamFilterPositionen}
            languageFilter={languageFilter}
            viewMode={viewMode}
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
