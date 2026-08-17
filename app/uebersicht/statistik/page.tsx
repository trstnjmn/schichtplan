"use client";

import React, { useEffect, useState } from "react";
import MitarbeiterStatistik from "@/app/components/MitarbeiterStatistik";
import FilterPanel from "@/app/components/FilterPanel";
import { auth } from "@/app/lib/firebase";
import { useData } from "@/app/lib/DataProvider";

export default function StatistikPage() {
  const { mitarbeiterListe, positionenListe, settings, dataLoaded } = useData();
  const [isAdmin, setIsAdmin] = useState(false);
  const [teamFilter, setTeamFilter] = useState<string>("");
  const [languageFilter, setLanguageFilter] = useState<string>("");

  const handleClearFilters = () => {
    setTeamFilter("");
    setLanguageFilter("");
  };

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setIsAdmin(!!user);
    });
    return unsubscribe;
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
          <h2 className="text-2xl font-bold mb-2">Übersicht Statistik</h2>
          <FilterPanel
            storageKey="filterPanel:statistik"
            onClearFilters={handleClearFilters}
            team={{
              value: teamFilter,
              onChange: setTeamFilter,
              showUnassigned: true,
            }}
            language={{ value: languageFilter, onChange: setLanguageFilter }}
          />
          <MitarbeiterStatistik
            mitarbeiterListe={mitarbeiterListe}
            positionenListe={positionenListe}
            teamFilter={teamFilter}
            languageFilter={languageFilter}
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
