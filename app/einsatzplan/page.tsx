"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import FilterPanel from "@/app/components/FilterPanel";
import MitarbeiterCardUebersicht from "@/app/components/MitarbeiterCardUebersicht";
import PositionenGruppe from "@/app/components/PositionenGruppe";
import Pagination from "@/app/components/Pagination";
import { useData } from "@/app/lib/DataProvider";
import { buildAssignmentsIndex } from "@/app/lib/assignmentsIndex";
import { isTimeSlotActive } from "@/app/lib/timeSlotActive";
import { useTime } from "@/app/lib/useTime";
import { useTenant } from "@/app/lib/TenantProvider";
import AdminGate from "@/app/components/AdminGate";
import { useI18n } from "@/app/lib/i18n";

const ITEMS_PER_PAGE = 24;
const FAVORITES_STORAGE_KEY = "favoriteMitarbeiterIds";
const LANGUAGE_FILTER_STORAGE_KEY = "selectedLanguage";

export default function Home() {
  const { t } = useI18n();
  const { mitarbeiterListe, positionenListe, teams, settings, dataLoaded } =
    useData();
  const { isAdmin } = useTenant();
  // Ein Index für alle Karten statt eines O(N·M)-Scans pro Karte.
  const assignmentsIndex = useMemo(
    () => buildAssignmentsIndex(positionenListe),
    [positionenListe],
  );
  // Ein zentraler Tick statt ~25 Abonnements in den Mitarbeiterkarten.
  const currentTime = useTime();
  const activeTimeSlotKeysByEmployee = useMemo(() => {
    const result: { [mitarbeiterId: string]: string } = {};
    assignmentsIndex.forEach((assignments, mitarbeiterId) => {
      const keys = assignments
        .filter((assignment) =>
          isTimeSlotActive(assignment.tag, assignment.timeSlot, currentTime),
        )
        .map((assignment) => assignment.timeSlotKey);
      if (keys.length > 0) result[mitarbeiterId] = keys.join("|");
    });
    return result;
  }, [assignmentsIndex, currentTime]);
  const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>("");
  const [searchTermMitarbeiter, setSearchTermMitarbeiter] =
    useState<string>("");
  const [openPositions, setOpenPositions] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [favoriteMitarbeiterIds, setFavoriteMitarbeiterIds] = useState<
    string[]
  >([]);
  const favoritesInitialized = useRef(true);
  const isAdminRef = useRef(false);
  const [filterFunkMitarbeiter, setFilterFunkMitarbeiter] = useState(false);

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
    setOpenPositions(false);
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem(LANGUAGE_FILTER_STORAGE_KEY, languageFilter);
    }
  }, [languageFilter]);

  useEffect(() => {
    isAdminRef.current = isAdmin;
    if (!isAdmin && typeof window !== "undefined") {
      const stored = localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (stored) {
        try {
          setFavoriteMitarbeiterIds(JSON.parse(stored));
        } catch {
          // ignore
        }
      }
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      setFavoriteMitarbeiterIds([]);
      localStorage.removeItem(FAVORITES_STORAGE_KEY);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      favoritesInitialized.current &&
      !isAdmin
    ) {
      localStorage.setItem(
        FAVORITES_STORAGE_KEY,
        JSON.stringify(favoriteMitarbeiterIds),
      );
    }
  }, [favoriteMitarbeiterIds, isAdmin]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== FAVORITES_STORAGE_KEY || !event.newValue) return;
      if (isAdminRef.current) return;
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
  }, [teamFilterPositionen, searchTermMitarbeiter, filterFunkMitarbeiter]);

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
        <p className="ml-2">{t("common.loading")}</p>
      </div>
    );
  }

  return (
    <AdminGate>
      <>
        <h1 className="sr-only">{t("nav.planning")}</h1>
        {settings?.active || isAdmin ? (
          <div className="p-4 bg-base-200">
            <FilterPanel
              storageKey="filterPanel:einsatzplan"
              onClearFilters={handleClearFilters}
              search={{
                value: searchTermMitarbeiter,
                onChange: setSearchTermMitarbeiter,
                placeholder: t("employeeCard.searchPlaceholder"),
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
              checkboxes={[
                {
                  label: t("filter.openShifts"),
                  checked: openPositions,
                  onChange: setOpenPositions,
                  checkboxClassName: "checkbox-error",
                },
                ...(isAdmin
                  ? [
                      {
                        label: t("filter.funkPositions"),
                        checked: filterFunkMitarbeiter,
                        onChange: setFilterFunkMitarbeiter,
                        checkboxClassName: "checkbox-success",
                      },
                    ]
                  : []),
              ]}
            />
            {teams.length > 0 && (
              <div className="flex flex-wrap gap-3 py-2">
                {teams.map((t) => (
                  <button
                    key={t.team}
                    aria-pressed={teamFilterPositionen === t.team}
                    className={`flex items-center gap-1 cursor-pointer bg-transparent border-none ${
                      teamFilterPositionen === t.team
                        ? "opacity-100 font-bold"
                        : "opacity-70 hover:opacity-100"
                    }`}
                    onClick={() =>
                      setTeamFilterPositionen((prev) =>
                        prev === t.team ? "" : t.team,
                      )
                    }
                  >
                    <span
                      className={`w-3 h-3 rounded-full inline-block ${
                        teamFilterPositionen === t.team
                          ? "ring-2 ring-offset-1 ring-base-content/50"
                          : ""
                      }`}
                      style={{ backgroundColor: t.color || "#000000" }}
                    ></span>
                    {t.team}
                  </button>
                ))}
              </div>
            )}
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
                    assignmentsIndex={assignmentsIndex}
                    currentTime={currentTime}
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
                  assignmentsIndex={assignmentsIndex}
                  activeTimeSlotKeys={
                    activeTimeSlotKeysByEmployee[
                      mitarbeiter.mitarbeiterId || ""
                    ] || ""
                  }
                />
              ))}
              {currentNonFavoritedMitarbeiter.length === 0 &&
                favoritedMitarbeiter.length === 0 && (
                  <p className="col-span-full text-center">
                    {t("employeeCard.noEmployees")}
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
          </div>
        ) : (
          <div className="flex justify-center items-center h-screen">
            <div className="alert alert-warning shadow-lg max-w-lg m-8">
              <div className="text-center text-2xl p-8">
                <span>{t("common.planNotReleased")}</span>
              </div>
            </div>
          </div>
        )}
      </>
    </AdminGate>
  );
}
