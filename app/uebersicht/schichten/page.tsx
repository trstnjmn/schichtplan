"use client";

import React, { useEffect, useState } from "react";
import FilterPanel from "@/app/components/FilterPanel";
import PositionenGruppe from "@/app/components/PositionenGruppe";
import ViewToggle from "@/app/components/ViewToggle";
import { useViewMode } from "@/app/lib/useViewMode";
import { auth } from "@/app/lib/firebase";
import { useData } from "@/app/lib/DataProvider";

export default function SchichtenPage() {
  const { mitarbeiterListe, positionenListe, settings, dataLoaded } = useData();
  const [isAdmin, setIsAdmin] = useState(false);
  const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>("");
  const [searchTermPositionen, setSearchTermPositionen] = useState<string>("");
  const [showUnassignedOnly, setShowUnassignedOnly] = useState(false);
  const [filterFunkPositionen, setFilterFunkPositionen] = useState(false);
  const [filterSitzplatzPositionen, setFilterSitzplatzPositionen] =
    useState(false);
  const [languageFilter, setLanguageFilter] = useState("");
  const [showActiveOnly, setShowActiveOnly] = useState(false);
  const [viewMode, setViewMode] = useViewMode("viewMode:schichten");
  const [dayFilter, setDayFilter] = useState<string>("");
  const [timeFilter, setTimeFilter] = useState<string>("");

  const handleClearFilters = () => {
    setSearchTermPositionen("");
    setTeamFilterPositionen("");
    setLanguageFilter("");
    setShowUnassignedOnly(false);
    setFilterFunkPositionen(false);
    setFilterSitzplatzPositionen(false);
    setShowActiveOnly(false);
    setDayFilter("");
    setTimeFilter("");
  };

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setIsAdmin(!!user);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (dataLoaded) {
      const savedTeamFilter = localStorage.getItem("selectedTeam");
      if (savedTeamFilter) {
        setTeamFilterPositionen(savedTeamFilter);
      }
    }
  }, [dataLoaded]);

  useEffect(() => {
    const savedLanguageFilter = localStorage.getItem("selectedLanguage");
    if (savedLanguageFilter) {
      setLanguageFilter(savedLanguageFilter);
    }
  }, []);

  const handleShowUnassignedOnlyChange = (checked: boolean) => {
    setShowUnassignedOnly(checked);
  };

  const handleShowActiveOnlyChange = (checked: boolean) => {
    setShowActiveOnly(checked);
    setShowUnassignedOnly(false);
  };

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
          <h2 className="text-2xl font-bold mb-2">Übersicht Schichten</h2>
          <FilterPanel
            storageKey="filterPanel:uebersicht-schichten"
            onClearFilters={handleClearFilters}
            search={{
              value: searchTermPositionen,
              onChange: setSearchTermPositionen,
              placeholder: "Suche",
            }}
            team={{
              value: teamFilterPositionen,
              onChange: setTeamFilterPositionen,
              showUnassigned: true,
            }}
            language={{
              value: languageFilter,
              onChange: setLanguageFilter,
              showUnassigned: true,
            }}
            day={{
              value: dayFilter,
              onChange: setDayFilter,
              days: settings?.activeDays || [],
            }}
            time={{ value: timeFilter, onChange: setTimeFilter }}
            checkboxes={[
              {
                label: "Offene Schichten",
                checked: showUnassignedOnly,
                onChange: handleShowUnassignedOnlyChange,
                checkboxClassName: "checkbox checkbox-error bg-base-100",
              },
              {
                label: "Aktuelle Schichten",
                checked: showActiveOnly,
                onChange: handleShowActiveOnlyChange,
                checkboxClassName: "checkbox checkbox-success bg-base-100",
              },
              {
                label: "Funkpositionen",
                checked: filterFunkPositionen,
                onChange: setFilterFunkPositionen,
                checkboxClassName: "checkbox checkbox-success bg-base-100",
              },
              {
                label: "Dauerpositionen",
                checked: filterSitzplatzPositionen,
                onChange: setFilterSitzplatzPositionen,
                checkboxClassName: "checkbox checkbox-secondary bg-base-100",
              },
            ]}
          >
            <div className="flex items-center">
              <ViewToggle viewMode={viewMode} onChange={setViewMode} />
            </div>
          </FilterPanel>

          <PositionenGruppe
            type={showUnassignedOnly ? "unassigned" : "all"}
            mitarbeiterListe={mitarbeiterListe}
            positionenListe={positionenListe}
            teamFilterPositionen={teamFilterPositionen}
            searchTerm={searchTermPositionen}
            filterFunk={filterFunkPositionen}
            filterSitzplatz={filterSitzplatzPositionen}
            languageFilter={languageFilter}
            showActiveOnly={showActiveOnly}
            viewMode={viewMode}
            dayFilter={dayFilter}
            timeFilter={timeFilter}
            activeDays={settings?.activeDays}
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
