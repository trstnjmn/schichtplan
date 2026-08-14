"use client";

import React, { useEffect, useState } from "react";
import TeamFilter from "@/app/components/TeamFilter";
import PositionenGruppe from "@/app/components/PositionenGruppe";
import SearchInput from "@/app/components/SearchInput";
import LanguageFilter from "@/app/components/LanguageFilter";
import ViewToggle from "@/app/components/ViewToggle";
import ClearFilterButton from "@/app/components/ClearFilterButton";
import { useViewMode } from "@/app/lib/useViewMode";
import { auth } from "@/app/lib/firebase";
import { useData } from "@/app/lib/DataProvider";
import { WEEKDAYS_DISPLAY as weekdays } from "@/app/lib/weekdays";

export default function SchichtenPage() {
  const { mitarbeiterListe, positionenListe, settings, dataLoaded } = useData();
  const [isAdmin, setIsAdmin] = useState(false);
  const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>("");
  const [searchTermPositionen, setSearchTermPositionen] = useState<string>("");
  const [showUnassignedOnly, setShowUnassignedOnly] = useState(false);
  const [filterFunkPositionen, setFilterFunkPositionen] = useState(false);
  const [filterRaeumungspositionen, setFilterRaeumungspositionen] =
    useState(false);
  const [filterElderPositionen, setFilterElderPositionen] = useState(false);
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
    setFilterRaeumungspositionen(false);
    setFilterElderPositionen(false);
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

  const handleShowUnassignedOnlyChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    setShowUnassignedOnly(event.target.checked);
  };

  const handleShowActiveOnlyChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    setShowActiveOnly(event.target.checked);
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
          <div className="flex flex-wrap items-start gap-2 mb-2">
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-7 gap-4 flex-1">
              <div className="col-span-2 flex flex-row gap-2">
                <ClearFilterButton onClick={handleClearFilters} />
                <SearchInput
                  searchTerm={searchTermPositionen}
                  setSearchTerm={setSearchTermPositionen}
                  placeholder="Suche"
                />
              </div>

              <TeamFilter
                filterValue={teamFilterPositionen}
                onChange={setTeamFilterPositionen}
                showUnassigned
              />
              <LanguageFilter
                filterValue={languageFilter}
                onChange={setLanguageFilter}
                showUnassigned
              />
              <div className="flex items-end">
                <select
                  className={`select select-bordered ${dayFilter ? "border-primary border-2 text-primary font-semibold" : ""}`}
                  value={dayFilter}
                  onChange={(e) => setDayFilter(e.target.value)}
                >
                  <option value="">Alle Tage</option>
                  {weekdays.map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <input
                  type="time"
                  className="input input-bordered w-full"
                  value={timeFilter}
                  onChange={(e) => setTimeFilter(e.target.value)}
                  aria-label="Nach Uhrzeit filtern"
                />
              </div>

              <div className="flex items-center">
                <ViewToggle viewMode={viewMode} onChange={setViewMode} />
              </div>
              <label className="flex flex-row gap-1 items-center">
                <input
                  className="checkbox checkbox-error bg-base-100"
                  type="checkbox"
                  checked={showUnassignedOnly}
                  onChange={handleShowUnassignedOnlyChange}
                />
                Offene Schichten
              </label>
              <label className="flex flex-row gap-1 items-center">
                <input
                  className="checkbox checkbox-success bg-base-100"
                  type="checkbox"
                  checked={showActiveOnly}
                  onChange={handleShowActiveOnlyChange}
                />
                Aktuelle Schichten
              </label>
              <label className="flex items-center gap-1">
                <input
                  type="checkbox"
                  className="checkbox checkbox-success bg-base-100"
                  checked={filterFunkPositionen}
                  onChange={(e) => setFilterFunkPositionen(e.target.checked)}
                />
                Funkpositionen
              </label>
              {settings?.raeumungActive && (
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-warning bg-base-100"
                    checked={filterRaeumungspositionen}
                    onChange={(e) =>
                      setFilterRaeumungspositionen(e.target.checked)
                    }
                  />
                  Räumungspositionen
                </label>
              )}
              {isAdmin && settings?.eldersActive && (
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-info bg-base-100"
                    checked={filterElderPositionen}
                    onChange={(e) => setFilterElderPositionen(e.target.checked)}
                  />
                  Ältestenpositionen
                </label>
              )}
              <label className="flex items-center gap-1">
                <input
                  type="checkbox"
                  className="checkbox checkbox-secondary bg-base-100"
                  checked={filterSitzplatzPositionen}
                  onChange={(e) =>
                    setFilterSitzplatzPositionen(e.target.checked)
                  }
                />
                Sitzplätze
              </label>
            </div>
          </div>

          <PositionenGruppe
            type={showUnassignedOnly ? "unassigned" : "all"}
            mitarbeiterListe={mitarbeiterListe}
            positionenListe={positionenListe}
            teamFilterPositionen={teamFilterPositionen}
            searchTerm={searchTermPositionen}
            filterFunk={filterFunkPositionen}
            filterRaeumungsposition={filterRaeumungspositionen}
            filterElder={filterElderPositionen}
            filterSitzplatz={filterSitzplatzPositionen}
            languageFilter={languageFilter}
            showActiveOnly={showActiveOnly}
            viewMode={viewMode}
            dayFilter={dayFilter}
            timeFilter={timeFilter}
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
