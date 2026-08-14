"use client";

import React, { useEffect, useState, useMemo } from "react";
import TeamFilter from "@/app/components/TeamFilter";
import LanguageFilter from "@/app/components/LanguageFilter";
import ViewToggle from "@/app/components/ViewToggle";
import ClearFilterButton from "@/app/components/ClearFilterButton";
import SortableTh from "@/app/components/SortableTh";
import { useViewMode } from "@/app/lib/useViewMode";
import { useSortable, compareText } from "@/app/lib/useSortable";
import { auth } from "@/app/lib/firebase";
import { useData } from "@/app/lib/DataProvider";

export default function SitzplaetzePage() {
  const { mitarbeiterListe, positionenListe, settings, dataLoaded } = useData();
  const [isAdmin, setIsAdmin] = useState(false);
  const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>("");
  const [languageFilter, setLanguageFilter] = useState<string>("");
  const [viewMode, setViewMode] = useViewMode("viewMode:sitzplaetze");
  const { sortKey, sortDirection, toggleSort, getSorted } = useSortable();

  const handleClearFilters = () => {
    setTeamFilterPositionen("");
    setLanguageFilter("");
  };

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setIsAdmin(!!user);
    });
    return unsubscribe;
  }, []);

  const mitarbeiterMap = useMemo(() => {
    const map = new Map<string, string>();
    mitarbeiterListe.forEach((m) => {
      if (m.mitarbeiterId) {
        map.set(m.mitarbeiterId, m.name);
      }
    });
    return map;
  }, [mitarbeiterListe]);

  const sitzplatzPositions = useMemo(() => {
    return positionenListe
      .filter(
        (position) =>
          position.sitzplatz &&
          (!teamFilterPositionen ||
            (teamFilterPositionen === "Nicht zugewiesen"
              ? !position.team
              : position.team === teamFilterPositionen)) &&
          (!languageFilter ||
            (languageFilter === "Keine Sprache"
              ? !position.language
              : position.language === languageFilter)),
      )
      .sort((a, b) => {
        if (a.team !== b.team) return a.team.localeCompare(b.team);
        return a.position.localeCompare(b.position);
      });
  }, [positionenListe, teamFilterPositionen, languageFilter]);

  const exportRows = useMemo(() => {
    const rows: { position: string; mitarbeiter: string }[] = [];
    sitzplatzPositions.forEach((position) => {
      const namenSet = new Set<string>();
      if (position.assignments) {
        Object.values(position.assignments).forEach((details) => {
          if (
            details &&
            typeof details === "object" &&
            "mitarbeiterId" in details
          ) {
            const name = mitarbeiterMap.get(
              (details as { mitarbeiterId: string }).mitarbeiterId,
            );
            if (name) namenSet.add(name);
          }
        });
      }
      namenSet.forEach((name) => {
        rows.push({ position: position.position, mitarbeiter: name });
      });
    });
    return rows;
  }, [sitzplatzPositions, mitarbeiterMap]);

  const sitzplatzNamenMap = useMemo(() => {
    const map = new Map<string, string>();
    sitzplatzPositions.forEach((position) => {
      const namenSet = new Set<string>();
      if (position.assignments) {
        Object.values(position.assignments).forEach((details) => {
          if (
            details &&
            typeof details === "object" &&
            "mitarbeiterId" in details
          ) {
            const name = mitarbeiterMap.get(
              (details as { mitarbeiterId: string }).mitarbeiterId,
            );
            if (name) namenSet.add(name);
          }
        });
      }
      map.set(
        position.positionsId || position.position,
        Array.from(namenSet).join(", "),
      );
    });
    return map;
  }, [sitzplatzPositions, mitarbeiterMap]);

  const sortedSitzplatzPositions = useMemo(() => {
    if (!sortKey) return sitzplatzPositions;
    return getSorted(sitzplatzPositions, (a, b) => {
      switch (sortKey) {
        case "position":
          return compareText(a.position, b.position);
        case "team":
          return compareText(a.team, b.team);
        case "language":
          return compareText(a.language, b.language);
        case "ordner":
          return compareText(
            sitzplatzNamenMap.get(a.positionsId || a.position),
            sitzplatzNamenMap.get(b.positionsId || b.position),
          );
        default:
          return 0;
      }
    });
  }, [sitzplatzPositions, sortKey, sitzplatzNamenMap, getSorted]);

  if (!dataLoaded) {
    return (
      <div className="flex justify-center items-center h-screen">
        <span className="loading loading-spinner loading-lg text-primary"></span>
        <p className="ml-2">Daten werden geladen...</p>
      </div>
    );
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <>
      {settings?.active || isAdmin ? (
        <div className="p-4 bg-base-200">
          <h2 className="text-2xl font-bold mb-2">Übersicht Sitzplätze</h2>
          <div className="flex flex-wrap items-start gap-2 mb-4">
            <div className="grid grid-cols-1 md:grid-cols-6 gap-4 flex-1">
              <div className="col-span-2 md:col-span-1 flex flex-row gap-2">
                <ClearFilterButton onClick={handleClearFilters} />
                <TeamFilter
                  filterValue={teamFilterPositionen}
                  onChange={setTeamFilterPositionen}
                  showUnassigned
                />
              </div>
              <div className="col-span-2 md:col-span-1">
                <LanguageFilter
                  filterValue={languageFilter}
                  onChange={setLanguageFilter}
                />
              </div>
              <div className="col-span-2 md:col-span-1 flex items-end">
                <ViewToggle viewMode={viewMode} onChange={setViewMode} />
              </div>
              {isAdmin && exportRows.length > 0 && (
                <div>
                  <button className="btn btn-primary w-full col-span-2 md:col-span-1">
                    Als Tabelle herunterladen
                  </button>
                </div>
              )}
            </div>
          </div>

          {viewMode === "grid" ? (
            <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4 mt-4">
              {sitzplatzPositions.length === 0 ? (
                <div className="text-center py-8">
                  Keine Positionen mit Sitzplatz gefunden.
                </div>
              ) : (
                sitzplatzPositions.map((position) => {
                  const zugewieseneNamen = new Set<string>();
                  if (position.assignments) {
                    Object.values(position.assignments).forEach((details) => {
                      if (
                        details &&
                        typeof details === "object" &&
                        "mitarbeiterId" in details
                      ) {
                        const name = mitarbeiterMap.get(
                          (details as { mitarbeiterId: string }).mitarbeiterId,
                        );
                        if (name) zugewieseneNamen.add(name);
                      }
                    });
                  }

                  return (
                    <div
                      key={position.positionsId || position.position}
                      className="card bg-base-100 shadow-md p-4"
                    >
                      <div className="flex flex-col gap-1">
                        <div>
                          <h3 className="font-bold text-lg">
                            {position.position}{" "}
                            <span className="font-normal ml-2">
                              {position.team} / {position.language}
                            </span>
                          </h3>
                        </div>
                        <div>
                          {zugewieseneNamen.size > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {Array.from(zugewieseneNamen).map((name) => (
                                <span
                                  key={name}
                                  className="badge badge-outline badge-success"
                                >
                                  {name}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="badge badge-outline badge-error">
                              Nicht zugewiesen
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="overflow-x-auto mt-4">
              <table className="table table-striped table-zebra">
                <thead>
                  <tr>
                    <SortableTh
                      label="Position"
                      sortKey="position"
                      currentSortKey={sortKey}
                      sortDirection={sortDirection}
                      onSort={toggleSort}
                    />
                    <SortableTh
                      label="Team"
                      sortKey="team"
                      currentSortKey={sortKey}
                      sortDirection={sortDirection}
                      onSort={toggleSort}
                    />
                    <SortableTh
                      label="Sprachsektor"
                      sortKey="language"
                      currentSortKey={sortKey}
                      sortDirection={sortDirection}
                      onSort={toggleSort}
                    />
                    <SortableTh
                      label="Zugewiesene Ordner"
                      sortKey="ordner"
                      currentSortKey={sortKey}
                      sortDirection={sortDirection}
                      onSort={toggleSort}
                    />
                  </tr>
                </thead>
                <tbody>
                  {sitzplatzPositions.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-8">
                        Keine Positionen mit Sitzplatz gefunden.
                      </td>
                    </tr>
                  ) : (
                    sortedSitzplatzPositions.map((position) => {
                      const zugewieseneNamen = new Set<string>();
                      if (position.assignments) {
                        Object.values(position.assignments).forEach(
                          (details) => {
                            if (
                              details &&
                              typeof details === "object" &&
                              "mitarbeiterId" in details
                            ) {
                              const name = mitarbeiterMap.get(
                                (details as { mitarbeiterId: string })
                                  .mitarbeiterId,
                              );
                              if (name) zugewieseneNamen.add(name);
                            }
                          },
                        );
                      }

                      return (
                        <tr key={position.positionsId || position.position}>
                          <td className="font-bold">{position.position}</td>
                          <td>{position.team}</td>
                          <td>{position.language}</td>
                          <td>
                            {zugewieseneNamen.size > 0 ? (
                              <div className="flex flex-wrap gap-2">
                                {Array.from(zugewieseneNamen).map((name) => (
                                  <span
                                    key={name}
                                    className="badge badge-outline badge-success"
                                  >
                                    {name}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="badge badge-outline badge-error">
                                Nicht zugewiesen
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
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
