"use client";

import React, { useEffect, useState, useMemo } from "react";
import TeamFilter from "@/app/components/TeamFilter";
import PositionenGruppe from "@/app/components/PositionenGruppe";
import SearchInput from "@/app/components/SearchInput";
import Parkausweise from "@/app/components/Parkausweise";
import SitzplatzUebersicht from "@/app/components/SitzplatzUebersicht";
import RaeumungsPositionenTable from "@/app/components/RaeumungsPositionenTable";
import MitarbeiterStatistik from "@/app/components/MitarbeiterStatistik";
import { auth } from "@/app/lib/firebase";
import LanguageFilter from "@/app/components/LanguageFilter";
import { useData } from "@/app/lib/DataProvider";

export default function Uebersicht() {
  const { mitarbeiterListe, positionenListe, settings, dataLoaded } = useData();
  const [isAdmin, setIsAdmin] = useState(false);
  const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>("");
  const [searchTermPositionen, setSearchTermPositionen] = useState<string>("");
  const [openSchichten, setOpenSchichten] = useState(true);
  const [openParkausweis, setOpenParkausweis] = useState(false);
  const [openRaeumung, setOpenRaeumung] = useState(false);
  const [openSitzplatz, setOpenSitzplatz] = useState(false);
  const [showUnassignedOnly, setShowUnassignedOnly] = useState(false);
  const [openStats, setOpenStats] = useState(false);
  const [filterFunkPositionen, setFilterFunkPositionen] = useState(false);
  const [filterRaeumungspositionen, setFilterRaeumungspositionen] =
    useState(false);
  const [filterElderPositionen, setFilterElderPositionen] = useState(false);
  const [filterSitzplatzPositionen, setFilterSitzplatzPositionen] =
    useState(false);
  const [languageFilter, setLanguageFilter] = useState("");
  const [showActiveOnly, setShowActiveOnly] = useState(false);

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

  const handleOpenSchichten = () => {
    setOpenSchichten(true);
    setOpenRaeumung(false);
    setOpenParkausweis(false);
    setOpenSitzplatz(false);
    setOpenStats(false);
  };
  const handleOpenParkausweis = () => {
    setOpenSchichten(false);
    setOpenRaeumung(false);
    setOpenParkausweis(true);
    setOpenSitzplatz(false);
    setOpenStats(false);
  };

  const handleOpenRaeumung = () => {
    setOpenSchichten(false);
    setOpenRaeumung(true);
    setOpenParkausweis(false);
    setOpenSitzplatz(false);
    setOpenStats(false);
  };

  const handleOpenSitzplatz = () => {
    setOpenSchichten(false);
    setOpenRaeumung(false);
    setOpenParkausweis(false);
    setOpenSitzplatz(true);
    setOpenStats(false);
  };

  const handleOpenStats = () => {
    setOpenSchichten(false);
    setOpenRaeumung(false);
    setOpenParkausweis(false);
    setOpenSitzplatz(false);
    setOpenStats(true);
  };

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

  const filteredMitarbeiterListe = useMemo(
    () =>
      mitarbeiterListe.filter((mitarbeiter) =>
        mitarbeiter.name
          .toLowerCase()
          .includes(searchTermPositionen.toLowerCase()),
      ),
    [mitarbeiterListe, searchTermPositionen],
  );

  const filteredRaeumungsPositionen = useMemo(() => {
    return positionenListe.filter(
      (position) =>
        position.raeumungsposition &&
        (!teamFilterPositionen || position.team === teamFilterPositionen) &&
        (!languageFilter || position.language === languageFilter) &&
        (!searchTermPositionen ||
          position.position
            .toLowerCase()
            .includes(searchTermPositionen.toLowerCase())),
    );
  }, [
    positionenListe,
    teamFilterPositionen,
    languageFilter,
    searchTermPositionen,
  ]);

  if (
    !dataLoaded &&
    mitarbeiterListe.length === 0 &&
    positionenListe.length === 0
  ) {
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
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
            <button
              className={`btn ${openSchichten ? "" : "btn-outline"}`}
              onClick={handleOpenSchichten}
            >
              Schichten
            </button>
            <button
              className={`btn ${openParkausweis ? "" : "btn-outline"}`}
              onClick={handleOpenParkausweis}
            >
              Parkausweise
            </button>
            {isAdmin && settings?.raeumungActive && (
              <button
                className={`btn ${openRaeumung ? "" : "btn-outline"}`}
                onClick={handleOpenRaeumung}
              >
                Räumungshelfer
              </button>
            )}
            <button
              className={`btn ${openSitzplatz ? "" : "btn-outline"}`}
              onClick={handleOpenSitzplatz}
            >
              Sitzplätze
            </button>
            <button
              className={`btn ${openStats ? "" : "btn-outline"}`}
              onClick={handleOpenStats}
            >
              Statistik
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
            {!openStats && (
              <>
                <SearchInput
                  searchTerm={searchTermPositionen}
                  setSearchTerm={setSearchTermPositionen}
                  placeholder="Suche"
                />
                <TeamFilter
                  filterValue={teamFilterPositionen}
                  onChange={setTeamFilterPositionen}
                />
                <LanguageFilter
                  filterValue={languageFilter}
                  onChange={setLanguageFilter}
                />
                <span></span>
                {openSchichten && (
                  <>
                    <label className="flex flex-row gap-1 items-center">
                      <input
                        className="checkbox checkbox-error bg-base-100"
                        type="checkbox"
                        checked={showUnassignedOnly}
                        onChange={handleShowUnassignedOnlyChange}
                      />
                      Offene Schichten Anzeigen
                    </label>
                    <label className="flex flex-row gap-1 items-center">
                      <input
                        className="checkbox checkbox-success bg-base-100"
                        type="checkbox"
                        checked={showActiveOnly}
                        onChange={handleShowActiveOnlyChange}
                      />
                      Aktuelle Schichten Anzeigen
                    </label>
                    <label className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        className="checkbox checkbox-success bg-base-100"
                        checked={filterFunkPositionen}
                        onChange={(e) =>
                          setFilterFunkPositionen(e.target.checked)
                        }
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
                          onChange={(e) =>
                            setFilterElderPositionen(e.target.checked)
                          }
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
                  </>
                )}
              </>
            )}
          </div>
          {openSchichten && (
            <PositionenGruppe
              type={showUnassignedOnly ? "unassigned" : "all"}
              mitarbeiterListe={filteredMitarbeiterListe}
              positionenListe={positionenListe}
              teamFilterPositionen={teamFilterPositionen}
              searchTerm={searchTermPositionen}
              filterFunk={filterFunkPositionen}
              filterRaeumungsposition={filterRaeumungspositionen}
              filterElder={filterElderPositionen}
              filterSitzplatz={filterSitzplatzPositionen}
              languageFilter={languageFilter}
              showActiveOnly={showActiveOnly}
            />
          )}

          {openParkausweis && (
            <Parkausweise
              positionenListe={positionenListe}
              mitarbeiterListe={mitarbeiterListe}
              teamFilterPositionen={teamFilterPositionen}
            />
          )}

          {openRaeumung && isAdmin && (
            <RaeumungsPositionenTable
              positionenListe={filteredRaeumungsPositionen}
              mitarbeiterListe={mitarbeiterListe}
            />
          )}

          {openSitzplatz && (
            <SitzplatzUebersicht
              positionenListe={positionenListe}
              mitarbeiterListe={mitarbeiterListe}
              teamFilterPositionen={teamFilterPositionen}
            />
          )}

          {openStats && (
            <MitarbeiterStatistik
              mitarbeiterListe={mitarbeiterListe}
              positionenListe={positionenListe}
            />
          )}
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
