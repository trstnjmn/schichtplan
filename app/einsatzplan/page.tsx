"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import TeamFilter from "@/app/components/TeamFilter";
import MitarbeiterCardUebersicht from "@/app/components/MitarbeiterCardUebersicht";
import PositionenGruppe from "@/app/components/PositionenGruppe";
import SearchInput from "@/app/components/SearchInput";
import Pagination from "@/app/components/Pagination";
import LanguageFilter from "@/app/components/LanguageFilter";
import OnboardingHint from "@/app/components/OnboardingHint";
import ClearFilterButton from "@/app/components/ClearFilterButton";
import { useData } from "@/app/lib/DataProvider";
import { auth } from "@/app/lib/firebase";

const ITEMS_PER_PAGE = 24;
const FAVORITES_STORAGE_KEY = "favoriteMitarbeiterIds";
const LANGUAGE_FILTER_STORAGE_KEY = "selectedLanguage";

export default function Home() {
  const { mitarbeiterListe, positionenListe, teams, settings, dataLoaded } =
    useData();
  const [isAdmin, setIsAdmin] = useState(false);
  const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>("");
  const [searchTermMitarbeiter, setSearchTermMitarbeiter] =
    useState<string>("");
  const [openPositions, setOpenPositions] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [favoriteMitarbeiterIds, setFavoriteMitarbeiterIds] = useState<
    string[]
  >(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (stored) {
        try {
          return JSON.parse(stored);
        } catch {
          return [];
        }
      }
    }
    return [];
  });
  const favoritesInitialized = useRef(true);
  const [filterFunkMitarbeiter, setFilterFunkMitarbeiter] = useState(false);
  const [
    filterRaeumungspositionMitarbeiter,
    setFilterRaeumungspositionMitarbeiter,
  ] = useState(false);
  const [filterElderMitarbeiter, setFilterElderMitarbeiter] = useState(false);

  const [hintKey, setHintKey] = useState(0);
  const [languageFilter, setLanguageFilter] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const storedValue = localStorage.getItem(LANGUAGE_FILTER_STORAGE_KEY);
      return storedValue || "";
    }
    return "";
  });

  const handleClearFilters = () => {
    setSearchTermMitarbeiter("");
    setTeamFilterPositionen("");
    setLanguageFilter("");
    setFilterFunkMitarbeiter(false);
    setFilterRaeumungspositionMitarbeiter(false);
    setFilterElderMitarbeiter(false);
    setOpenPositions(false);
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem(LANGUAGE_FILTER_STORAGE_KEY, languageFilter);
    }
  }, [languageFilter]);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setIsAdmin(!!user);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && favoritesInitialized.current) {
      localStorage.setItem(
        FAVORITES_STORAGE_KEY,
        JSON.stringify(favoriteMitarbeiterIds),
      );
    }
  }, [favoriteMitarbeiterIds]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== FAVORITES_STORAGE_KEY || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue);
        if (Array.isArray(parsed)) {
          setFavoriteMitarbeiterIds(parsed);
        }
      } catch {
        // Ignore parsing errors
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  useEffect(() => {
    const savedTeamFilter = localStorage.getItem("selectedTeam");
    if (savedTeamFilter) {
      setTeamFilterPositionen(savedTeamFilter);
    }
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    teamFilterPositionen,
    searchTermMitarbeiter,
    filterFunkMitarbeiter,
    filterRaeumungspositionMitarbeiter,
    filterElderMitarbeiter,
  ]);

  const gefiltertePositionen = useMemo(
    () =>
      positionenListe.filter(
        (position) =>
          !teamFilterPositionen ||
          (teamFilterPositionen === "Nicht zugewiesen"
            ? !position.team
            : position.team === teamFilterPositionen),
      ),
    [positionenListe, teamFilterPositionen],
  );

  const filteredMitarbeiterBase = useMemo(
    () =>
      dataLoaded
        ? mitarbeiterListe.filter(
            (mitarbeiter) =>
              (!teamFilterPositionen ||
                mitarbeiter.team === teamFilterPositionen) &&
              (filterFunkMitarbeiter ? mitarbeiter.funk : true) &&
              (filterRaeumungspositionMitarbeiter
                ? mitarbeiter.raeumungsposition
                : true) &&
              (filterElderMitarbeiter ? mitarbeiter.elder : true) &&
              (!languageFilter ||
                (languageFilter === "Keine Sprache"
                  ? !mitarbeiter.languages || mitarbeiter.languages.length === 0
                  : mitarbeiter.languages &&
                    mitarbeiter.languages.includes(languageFilter))) &&
              (!searchTermMitarbeiter ||
                mitarbeiter.name
                  .toLowerCase()
                  .includes(searchTermMitarbeiter.toLowerCase())),
          )
        : [],
    [
      mitarbeiterListe,
      dataLoaded,
      teamFilterPositionen,
      filterFunkMitarbeiter,
      filterRaeumungspositionMitarbeiter,
      filterElderMitarbeiter,
      languageFilter,
      searchTermMitarbeiter,
    ],
  );

  const favoritedMitarbeiter = useMemo(
    () =>
      filteredMitarbeiterBase.filter(
        (mitarbeiter) =>
          mitarbeiter.mitarbeiterId &&
          favoriteMitarbeiterIds.includes(mitarbeiter.mitarbeiterId),
      ),
    [filteredMitarbeiterBase, favoriteMitarbeiterIds],
  );

  const nonFavoritedMitarbeiter = useMemo(
    () =>
      filteredMitarbeiterBase.filter(
        (mitarbeiter) =>
          mitarbeiter.mitarbeiterId &&
          !favoriteMitarbeiterIds.includes(mitarbeiter.mitarbeiterId),
      ),
    [filteredMitarbeiterBase, favoriteMitarbeiterIds],
  );

  const indexOfLastMitarbeiter = currentPage * ITEMS_PER_PAGE;
  const indexOfFirstMitarbeiter = indexOfLastMitarbeiter - ITEMS_PER_PAGE;
  const currentNonFavoritedMitarbeiter = nonFavoritedMitarbeiter.slice(
    indexOfFirstMitarbeiter,
    indexOfLastMitarbeiter,
  );

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

  const handleToggleFavorite = useCallback((mitarbeiterId: string) => {
    setFavoriteMitarbeiterIds((prevFavorites) => {
      if (prevFavorites[0] === mitarbeiterId) {
        return [];
      } else {
        return [mitarbeiterId];
      }
    });
    setCurrentPage(1);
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
          <div className="flex flex-wrap items-start gap-2 mb-4">
            <div className="grid grid-cols-2 md:grid-cols-2 xl:grid-cols-7 gap-4 flex-1">
              <div className="col-span-2 flex flex-row gap-2">
                <ClearFilterButton onClick={handleClearFilters} />
                <SearchInput
                  searchTerm={searchTermMitarbeiter}
                  setSearchTerm={setSearchTermMitarbeiter}
                  placeholder="Suchen…"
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
              <label className="flex items-center gap-1 col-span-1">
                <input
                  className="checkbox checkbox-error bg-base-100"
                  type="checkbox"
                  checked={openPositions}
                  onChange={(e) => setOpenPositions(e.target.checked)}
                />
                Offene Schichten
              </label>
              {isAdmin && (
                <label className="flex items-center gap-1 col-span-1">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-success bg-base-100"
                    checked={filterFunkMitarbeiter}
                    onChange={(e) => setFilterFunkMitarbeiter(e.target.checked)}
                  />
                  Funkpositionen
                </label>
              )}
              {isAdmin && settings?.raeumungActive && (
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-warning bg-base-100"
                    checked={filterRaeumungspositionMitarbeiter}
                    onChange={(e) =>
                      setFilterRaeumungspositionMitarbeiter(e.target.checked)
                    }
                  />
                  Räumungshelfer
                </label>
              )}
              {isAdmin && settings?.eldersActive && (
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-info bg-base-100"
                    checked={filterElderMitarbeiter}
                    onChange={(e) =>
                      setFilterElderMitarbeiter(e.target.checked)
                    }
                  />
                  Älteste
                </label>
              )}
            </div>
          </div>
          <OnboardingHint
            key={hintKey}
            isAdmin={false}
            raeumungActive={settings?.raeumungActive}
            eldersActive={settings?.eldersActive}
          />
          {favoritedMitarbeiter.length > 0 && (
            <div className="mb-8">
              {favoritedMitarbeiter.map((mitarbeiter) => (
                <MitarbeiterCardUebersicht
                  key={mitarbeiter.mitarbeiterId}
                  mitarbeiter={mitarbeiter}
                  positionenListe={positionenListe}
                  isFavorite={true}
                  onToggleFavorite={handleToggleFavorite}
                  teams={teams}
                  isAdmin={isAdmin}
                />
              ))}
            </div>
          )}
          {openPositions && (
            <div className="mb-4">
              <PositionenGruppe
                type="unassigned"
                mitarbeiterListe={mitarbeiterListe}
                positionenListe={gefiltertePositionen}
                teamFilterPositionen={teamFilterPositionen}
              />
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {currentNonFavoritedMitarbeiter.map((mitarbeiter) => (
              <MitarbeiterCardUebersicht
                key={mitarbeiter.mitarbeiterId}
                mitarbeiter={mitarbeiter}
                positionenListe={positionenListe}
                isFavorite={false}
                onToggleFavorite={handleToggleFavorite}
                teams={teams}
                isAdmin={isAdmin}
              />
            ))}
            {currentNonFavoritedMitarbeiter.length === 0 &&
              favoritedMitarbeiter.length === 0 && (
                <p className="col-span-full text-center">
                  Keine Mitarbeiter gefunden, die den Kriterien entsprechen.
                </p>
              )}
          </div>
          {nonFavoritedMitarbeiter.length > ITEMS_PER_PAGE && (
            <div className="mt-4 flex justify-center">
              <Pagination
                itemsPerPage={ITEMS_PER_PAGE}
                totalItems={nonFavoritedMitarbeiter.length}
                paginate={paginate}
                currentPage={currentPage}
              />
            </div>
          )}
          <div className="flex justify-center mt-2">
            <button
              className="btn btn-sm btn-ghost"
              onClick={() => {
                localStorage.removeItem("onboardingDismissed");
                setHintKey((k) => k + 1);
                requestAnimationFrame(() =>
                  requestAnimationFrame(() =>
                    document.getElementById("onboarding-hint")?.scrollIntoView({
                      behavior: "smooth",
                      block: "center",
                    }),
                  ),
                );
              }}
            >
              Hilfe anzeigen
            </button>
          </div>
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
