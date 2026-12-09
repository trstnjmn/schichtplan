"use client";
import { scrollBehavior } from "@/app/lib/motion";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import { Position, Mitarbeiter } from "@/app/lib/types";
import { FunkIcon, ChairIcon } from "@/app/components/Icons";
import Pagination from "@/app/components/Pagination";
import SortableTh from "@/app/components/SortableTh";
import { useData } from "@/app/lib/DataProvider";
import { useTime } from "@/app/lib/useTime";
import { useSortable, compareText } from "@/app/lib/useSortable";
import { useI18n } from "@/app/lib/i18n";

const ITEMS_PER_PAGE = 16;
import {
  WEEKDAYS_DATE_MAPPING as weekdays,
  GET_DAY_TO_INDEX,
} from "@/app/lib/weekdays";

interface PositionenGruppeProps {
  mitarbeiterListe: Mitarbeiter[];
  positionenListe: Position[];
  teamFilterPositionen: string;
  searchTerm?: string;
  type: "unassigned" | "assigned" | "all";
  filterFunk?: boolean;
  filterSitzplatz?: boolean;
  languageFilter?: string;
  showActiveOnly?: boolean;
  viewMode?: "grid" | "list";
  dayFilter?: string;
  timeFilter?: string;
  activeDays?: string[];
  filterFavoritPositions?: Set<string>;
}

const PositionenGruppe: React.FC<PositionenGruppeProps> = ({
  mitarbeiterListe,
  positionenListe,
  teamFilterPositionen,
  searchTerm,
  type,
  filterFunk = false,
  filterSitzplatz = false,
  languageFilter,
  showActiveOnly = false,
  viewMode = "grid",
  dayFilter = "",
  timeFilter = "",
  activeDays,
  filterFavoritPositions,
}) => {
  const { t } = useI18n();
  const [currentPage, setCurrentPage] = useState(1);
  const currentTime = useTime();
  const { teams, settings } = useData();
  const { sortKey, sortDirection, toggleSort, getSorted } = useSortable();

  const isTodayInRange = useMemo(() => {
    if (!settings?.startDate && !settings?.endDate) return true;
    const today = new Date();
    const todayStr = today.toISOString().slice(0, 10);
    if (settings.startDate && todayStr < settings.startDate) return false;
    if (settings.endDate && todayStr > settings.endDate) return false;
    return true;
  }, [settings?.startDate, settings?.endDate]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    teamFilterPositionen,
    searchTerm,
    type,
    positionenListe,
    filterFunk,
    filterSitzplatz,
    languageFilter,
    showActiveOnly,
    viewMode,
    dayFilter,
    timeFilter,
    activeDays,
  ]);

  const getDayName = useCallback((date: Date): string => {
    const dayIndex = date.getDay();
    const mappedIndex = GET_DAY_TO_INDEX[dayIndex];
    return mappedIndex !== undefined ? weekdays[mappedIndex] : "";
  }, []);

  const assignedPositionsMap = useMemo(() => {
    const assigned: { [key: string]: string } = {};
    positionenListe.forEach((position) => {
      if (position.assignments) {
        Object.entries(position.assignments).forEach(
          ([timeSlotKey, assignedDetails]) => {
            if (
              assignedDetails &&
              typeof assignedDetails === "object" &&
              "mitarbeiterId" in assignedDetails &&
              typeof assignedDetails.mitarbeiterId === "string"
            ) {
              const assignedMitarbeiter = mitarbeiterListe.find(
                (m) => m.mitarbeiterId === assignedDetails.mitarbeiterId,
              );
              if (assignedMitarbeiter) {
                assigned[`${position.positionsId}-${timeSlotKey}`] =
                  assignedMitarbeiter.name;
              }
            }
          },
        );
      }
    });
    return assigned;
  }, [positionenListe, mitarbeiterListe]);

  const flattenedPositions = useMemo(() => {
    const gefiltertePositionen = positionenListe.filter((position) => {
      const teamMatch =
        !teamFilterPositionen ||
        (teamFilterPositionen === "Nicht zugewiesen"
          ? !position.team
          : position.team === teamFilterPositionen);
      const funkMatch = !filterFunk || position.funk;
      const sitzplatzMatch = !filterSitzplatz || position.sitzplatz;

      const searchMatch =
        !searchTerm ||
        (position.position &&
          position.position.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (position.details &&
          position.details.toLowerCase().includes(searchTerm.toLowerCase()));
      const languageMatch =
        !languageFilter ||
        (languageFilter === "Keine Sprache"
          ? !position.language
          : position.language &&
            position.language.toLowerCase() === languageFilter.toLowerCase());

      return (
        teamMatch && funkMatch && sitzplatzMatch && searchMatch && languageMatch
      );
    });

    const flatPositions: (Position & {
      tag: string;
      timeSlotKey: string;
      von: string;
      bis: string;
    })[] = [];
    gefiltertePositionen.forEach((position) => {
      if (position.tags) {
        position.tags.forEach((tagWithTimeSlots) => {
          if (
            activeDays &&
            activeDays.length > 0 &&
            !activeDays.includes(tagWithTimeSlots.tag)
          ) {
            return;
          }
          tagWithTimeSlots.timeSlots.forEach((timeSlot, index) => {
            const timeSlotKey = `${tagWithTimeSlots.tag}-${index}`;
            flatPositions.push({
              ...position,
              tag: tagWithTimeSlots.tag,
              timeSlotKey,
              von: timeSlot.von,
              bis: timeSlot.bis,
            });
          });
        });
      }
    });

    const dayFiltered = !dayFilter
      ? flatPositions
      : flatPositions.filter(
          (p) => p.tag.toLowerCase() === dayFilter.toLowerCase(),
        );

    return dayFiltered.filter((p) => {
      if (
        filterFavoritPositions &&
        p.positionsId &&
        !filterFavoritPositions.has(p.positionsId)
      )
        return false;
      if (!timeFilter) return true;
      const [filterHours, filterMinutes] = timeFilter.split(":").map(Number);
      const filterTotal = filterHours * 60 + filterMinutes;
      const [vonHours, vonMinutes] = (p.von || "").split(":").map(Number);
      const [bisHours, bisMinutes] = (p.bis || "").split(":").map(Number);
      const vonTotal = vonHours * 60 + vonMinutes;
      const bisTotal = bisHours * 60 + bisMinutes;
      return filterTotal >= vonTotal && filterTotal < bisTotal;
    });
  }, [
    positionenListe,
    teamFilterPositionen,
    filterFunk,
    filterSitzplatz,
    searchTerm,
    languageFilter,
    dayFilter,
    timeFilter,
    activeDays,
    filterFavoritPositions,
  ]);

  const isCurrentTimeSlotActive = useCallback(
    (
      position: Position & {
        tag: string;
        timeSlotKey: string;
        von: string;
        bis: string;
      },
      time: Date,
    ): boolean => {
      const currentDayName = getDayName(time);
      if (position.tag !== currentDayName) {
        return false;
      }
      const currentHours = time.getHours();
      const currentMinutes = time.getMinutes();
      const currentTotalMinutes = currentHours * 60 + currentMinutes;
      const [shiftVonHours, shiftVonMinutes] = position.von
        .split(":")
        .map(Number);
      const [shiftBisHours, shiftBisMinutes] = position.bis
        .split(":")
        .map(Number);
      const shiftStartTotalMinutes = shiftVonHours * 60 + shiftVonMinutes;
      const shiftEndTotalMinutes = shiftBisHours * 60 + shiftBisMinutes;
      const roundedCurrentMinutes = Math.floor(currentTotalMinutes / 5) * 5;
      return (
        roundedCurrentMinutes >= shiftStartTotalMinutes &&
        roundedCurrentMinutes < shiftEndTotalMinutes
      );
    },
    [getDayName],
  );

  const positionenToShow = useMemo(() => {
    let filtered = flattenedPositions;

    if (showActiveOnly) {
      filtered = filtered.filter(
        (pos) => isTodayInRange && isCurrentTimeSlotActive(pos, currentTime),
      );
    }

    if (type === "unassigned") {
      return filtered.filter((pos) => {
        const assignmentDetails = pos.assignments?.[pos.timeSlotKey];
        return !assignmentDetails || !assignmentDetails.mitarbeiterId;
      });
    } else if (type === "assigned") {
      return filtered.filter((pos) => {
        const assignmentDetails = pos.assignments?.[pos.timeSlotKey];
        return !!assignmentDetails && !!assignmentDetails.mitarbeiterId;
      });
    }

    return filtered;
  }, [
    type,
    flattenedPositions,
    showActiveOnly,
    currentTime,
    isCurrentTimeSlotActive,
    isTodayInRange,
  ]);

  const sortiertePositionenGruppen = useMemo(() => {
    const gruppiert = positionenToShow.reduce(
      (acc, position) => {
        acc[position.position] = acc[position.position] || [];
        acc[position.position].push(position);
        return acc;
      },
      {} as Record<string, typeof flattenedPositions>,
    );

    return Object.entries(gruppiert)
      .sort(([posA], [posB]) => posA.localeCompare(posB))
      .map(([positionName, positionen]) => ({
        positionName,
        positionen: [...positionen].sort((a, b) => {
          const dayA = weekdays.indexOf(a.tag);
          const dayB = weekdays.indexOf(b.tag);
          if (dayA !== dayB) {
            return dayA - dayB;
          }
          return a.von.localeCompare(b.von);
        }),
      }));
  }, [positionenToShow]);

  const indexOfLastItem = currentPage * ITEMS_PER_PAGE;
  const indexOfFirstItem = indexOfLastItem - ITEMS_PER_PAGE;
  const currentItems = sortiertePositionenGruppen.slice(
    indexOfFirstItem,
    indexOfLastItem,
  );

  const sortierteFlatPositionen = useMemo(() => {
    const defaultSorted = [...positionenToShow].sort((a, b) => {
      const nameA = a.position || "";
      const nameB = b.position || "";
      if (nameA !== nameB) return nameA.localeCompare(nameB);
      const dayA = weekdays.indexOf(a.tag);
      const dayB = weekdays.indexOf(b.tag);
      if (dayA !== dayB) return dayA - dayB;
      return (a.von || "").localeCompare(b.von || "");
    });
    if (!sortKey) return defaultSorted;
    return getSorted(defaultSorted, (a, b) => {
      const zugewiesenA =
        assignedPositionsMap[`${a.positionsId}-${a.timeSlotKey}`];
      const zugewiesenB =
        assignedPositionsMap[`${b.positionsId}-${b.timeSlotKey}`];
      switch (sortKey) {
        case "position":
          return compareText(a.position, b.position);
        case "tag":
          return weekdays.indexOf(a.tag) - weekdays.indexOf(b.tag);
        case "zeit":
          return compareText(a.von, b.von) || compareText(a.bis, b.bis);
        case "team":
          return compareText(a.team, b.team);
        case "language":
          return compareText(a.language, b.language);
        case "zugewiesen":
          return compareText(zugewiesenA, zugewiesenB);
        default:
          return 0;
      }
    });
  }, [positionenToShow, sortKey, assignedPositionsMap, getSorted]);

  const currentFlatItems = sortierteFlatPositionen.slice(
    indexOfFirstItem,
    indexOfLastItem,
  );

  const paginate = (pageNumber: number) => {
    setCurrentPage(pageNumber);
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
  };

  return (
    <>
      {viewMode === "grid" ? (
        <div className="overflow-x-auto w-full">
          <table className="table-striped table">
            <thead>
              <tr>
                <th scope="col"></th>
              </tr>
            </thead>
            <tbody>
              {currentItems.length > 0 ? (
                currentItems.map((gruppe) => (
                  <tr key={gruppe.positionName}>
                    <td className="pl-0 pr-0">
                      <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                        <div className="flex items-center gap-2">
                          <h2 className="text-2xl">
                            <span className="font-bold">
                              {gruppe.positionName}
                            </span>
                          </h2>
                          <p className="text-xl ml-2">
                            {gruppe.positionen[0]?.team} /{" "}
                            {gruppe.positionen[0]?.language}
                          </p>
                          {gruppe.positionen[0]?.funk && <FunkIcon />}
                          {gruppe.positionen[0]?.sitzplatz && <ChairIcon />}
                        </div>

                        {type === "all" &&
                          (() => {
                            const offeneAnzahl = gruppe.positionen.filter(
                              (p) => {
                                const assignmentDetails =
                                  p.assignments?.[p.timeSlotKey];
                                return (
                                  !assignmentDetails ||
                                  !assignmentDetails.mitarbeiterId
                                );
                              },
                            ).length;

                            return offeneAnzahl === 0 ? (
                              <div className="badge badge-success">
                                {t("position.allAssigned")}
                              </div>
                            ) : (
                              <div className="badge badge-error">
                                {t("position.openShifts", {
                                  count: offeneAnzahl,
                                })}
                              </div>
                            );
                          })()}
                      </div>
                      <div
                        className="w-full h-1 rounded-lg my-2"
                        style={{
                          backgroundColor:
                            teams.find(
                              (t) => t.team === gruppe.positionen[0]?.team,
                            )?.color || "#000000",
                        }}
                      ></div>
                      <div className="flex flex-wrap gap-4">
                        {gruppe.positionen.map((position) => {
                          const zugewiesenAnName =
                            assignedPositionsMap[
                              `${position.positionsId}-${position.timeSlotKey}`
                            ];
                          const isActive =
                            isTodayInRange &&
                            isCurrentTimeSlotActive(position, currentTime);
                          const cardClassName = `card border p-2 shadow-sm bg-base-100 min-w-[160px] ${isActive ? "bg-green-200 text-black" : ""} ${!zugewiesenAnName ? "border-error border-2 bg-error/10" : ""}`;
                          return (
                            <div
                              key={position.positionsId + position.timeSlotKey}
                              className={cardClassName}
                            >
                              <p className="font-semibold">{position.tag}</p>
                              <p>
                                {position.von} - {position.bis}
                              </p>
                              <p>
                                {zugewiesenAnName || (
                                  <span className="badge badge-outline badge-error">
                                    {t("filter.unassigned")}
                                  </span>
                                )}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={1} className="text-center py-4">
                    {t("overview.noPositionsFound")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto w-full">
          <table className="table-striped table">
            <thead>
              <tr>
                <SortableTh
                  label={t("position.position")}
                  sortKey="position"
                  currentSortKey={sortKey}
                  sortDirection={sortDirection}
                  onSort={toggleSort}
                />
                <SortableTh
                  label={t("position.day")}
                  sortKey="tag"
                  currentSortKey={sortKey}
                  sortDirection={sortDirection}
                  onSort={toggleSort}
                />
                <SortableTh
                  label={t("position.time")}
                  sortKey="zeit"
                  currentSortKey={sortKey}
                  sortDirection={sortDirection}
                  onSort={toggleSort}
                />
                <SortableTh
                  label={t("position.team")}
                  sortKey="team"
                  currentSortKey={sortKey}
                  sortDirection={sortDirection}
                  onSort={toggleSort}
                />
                <SortableTh
                  label={t("position.language")}
                  sortKey="language"
                  currentSortKey={sortKey}
                  sortDirection={sortDirection}
                  onSort={toggleSort}
                />
                <SortableTh
                  label={t("position.assigned")}
                  sortKey="zugewiesen"
                  currentSortKey={sortKey}
                  sortDirection={sortDirection}
                  onSort={toggleSort}
                />
              </tr>
            </thead>
            <tbody>
              {currentFlatItems.length > 0 ? (
                currentFlatItems.map((position) => {
                  const zugewiesenAnName =
                    assignedPositionsMap[
                      `${position.positionsId}-${position.timeSlotKey}`
                    ];
                  const isActive =
                    isTodayInRange &&
                    isCurrentTimeSlotActive(position, currentTime);
                  return (
                    <tr
                      key={position.positionsId + position.timeSlotKey}
                      className={isActive ? "bg-green-200 text-black" : ""}
                    >
                      <td className="font-bold">{position.position}</td>
                      <td>{position.tag}</td>
                      <td>
                        {position.von} - {position.bis}
                      </td>
                      <td>{position.team}</td>
                      <td>{position.language}</td>
                      <td>
                        {zugewiesenAnName || (
                          <span className="badge badge-outline badge-error">
                            {t("filter.unassigned")}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="text-center py-4">
                    {t("overview.noPositionsFound")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      {(sortiertePositionenGruppen.length > ITEMS_PER_PAGE ||
        sortierteFlatPositionen.length > ITEMS_PER_PAGE) && (
        <div className="mt-4 flex justify-center">
          <Pagination
            itemsPerPage={ITEMS_PER_PAGE}
            totalItems={
              viewMode === "grid"
                ? sortiertePositionenGruppen.length
                : sortierteFlatPositionen.length
            }
            paginate={paginate}
            currentPage={currentPage}
          />
        </div>
      )}
    </>
  );
};

export default PositionenGruppe;
