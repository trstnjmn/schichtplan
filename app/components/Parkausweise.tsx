"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import { Position, PositionenTableProps } from "@/app/lib/types";
import { auth } from "@/app/lib/firebase";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import { useData } from "@/app/lib/DataProvider";
import SortableTh from "@/app/components/SortableTh";
import {
  useSortable,
  compareText,
  compareBoolean,
} from "@/app/lib/useSortable";

import { WEEKDAYS_DISPLAY as weekdaysOrder } from "@/app/lib/weekdays";

interface ShiftInstance {
  positionDetails: Position;
  day: string;
  timeSlot: { von: string; bis: string };
  timeSlotKey: string;
}

interface ParkausweiseProps extends PositionenTableProps {
  viewMode: "grid" | "list";
  dayFilter: string | null;
  onDayFilterChange: (value: string | null) => void;
  searchTermPosition: string;
  searchTermMitarbeiter: string;
}

const Parkausweise: React.FC<ParkausweiseProps> = ({
  positionenListe,
  mitarbeiterListe,
  teamFilterPositionen,
  languageFilter,
  searchTermPosition,
  searchTermMitarbeiter,
  viewMode,
  dayFilter,
  onDayFilterChange,
}) => {
  const { settings } = useData();
  const [isAdmin, setIsAdmin] = useState(false);
  const { sortKey, sortDirection, toggleSort, getSorted } = useSortable();

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setIsAdmin(!!user);
    });
    return () => unsubscribe();
  }, []);

  const getMinutesOfDay = (timeString: string): number => {
    if (!timeString) return 9999; // Fallback für ungültige Daten
    const [hours, minutes] = timeString
      .split(":")
      .map((val) => parseInt(val, 10));
    return hours * 60 + minutes;
  };

  const LIMIT_MINUTES = useMemo(() => {
    const limit = settings?.parkausweisLimit || "08:30";
    const [hours, minutes] = limit.split(":").map(Number);
    return hours * 60 + minutes;
  }, [settings?.parkausweisLimit]);

  const gefiltertePositionenNachTeam = useMemo(() => {
    return positionenListe.filter(
      (position) =>
        (!teamFilterPositionen ||
          (teamFilterPositionen === "Nicht zugewiesen"
            ? !position.team
            : position.team === teamFilterPositionen)) &&
        (!languageFilter ||
          (languageFilter === "Keine Sprache"
            ? !position.language
            : position.language === languageFilter)),
    );
  }, [positionenListe, teamFilterPositionen, languageFilter]);

  const getAssignedMitarbeiterName = useCallback(
    (position: Position, timeSlotKey: string): string => {
      if (!position.assignments || !position.positionsId)
        return "Nicht zugewiesen";

      const assignedMitarbeiterId = position.assignments[timeSlotKey];
      if (assignedMitarbeiterId) {
        // Handle both string and AssignmentDetails object formats
        let mitarbeiterId: string;
        if (typeof assignedMitarbeiterId === "string") {
          mitarbeiterId = assignedMitarbeiterId;
        } else if (typeof assignedMitarbeiterId === "object") {
          mitarbeiterId = assignedMitarbeiterId.mitarbeiterId;
        } else {
          return "Nicht zugewiesen";
        }

        if (mitarbeiterId !== "") {
          const mitarbeiter = mitarbeiterListe.find(
            (m) => m.mitarbeiterId === mitarbeiterId,
          );
          return mitarbeiter ? mitarbeiter.name : "Unbekannter Mitarbeiter";
        }
      }
      return "Nicht zugewiesen";
    },
    [mitarbeiterListe],
  );

  const earlyMorningShifts = useMemo(() => {
    const shifts: ShiftInstance[] = [];

    gefiltertePositionenNachTeam.forEach((position) => {
      position.tags?.forEach((tag) => {
        tag.timeSlots.forEach((timeSlot, index) => {
          const startMinutes = getMinutesOfDay(timeSlot.von.trim());

          const isEarlyMorning = startMinutes <= LIMIT_MINUTES;
          const dayFilterMatch =
            !dayFilter || tag.tag.toLowerCase() === dayFilter.toLowerCase();

          if (isEarlyMorning && dayFilterMatch) {
            shifts.push({
              positionDetails: position,
              day: tag.tag,
              timeSlot: timeSlot,
              timeSlotKey: `${tag.tag}-${index}`,
            });
          }
        });
      });
    });

    return shifts.sort((a, b) => {
      const dayComparison =
        weekdaysOrder.indexOf(a.day) - weekdaysOrder.indexOf(b.day);
      if (dayComparison !== 0) return dayComparison;
      return getMinutesOfDay(a.timeSlot.von) - getMinutesOfDay(b.timeSlot.von);
    });
  }, [gefiltertePositionenNachTeam, LIMIT_MINUTES, dayFilter]);

  const shiftsWithNames = useMemo(() => {
    return earlyMorningShifts.map((shift) => ({
      ...shift,
      assignedName: getAssignedMitarbeiterName(
        shift.positionDetails,
        shift.timeSlotKey,
      ),
    }));
  }, [earlyMorningShifts, getAssignedMitarbeiterName]);

  const filteredShifts = useMemo(() => {
    const positionTerm = searchTermPosition.trim().toLowerCase();
    const mitarbeiterTerm = searchTermMitarbeiter.trim().toLowerCase();
    return shiftsWithNames.filter(
      (shift) =>
        (!positionTerm ||
          shift.positionDetails.position
            .toLowerCase()
            .includes(positionTerm)) &&
        (!mitarbeiterTerm ||
          shift.assignedName.toLowerCase().includes(mitarbeiterTerm)),
    );
  }, [shiftsWithNames, searchTermPosition, searchTermMitarbeiter]);

  const displayedShifts = useMemo(() => {
    return getSorted(filteredShifts, (a, b) => {
      switch (sortKey) {
        case "position":
          return compareText(
            a.positionDetails.position,
            b.positionDetails.position,
          );
        case "day":
          return weekdaysOrder.indexOf(a.day) - weekdaysOrder.indexOf(b.day);
        case "von":
          return compareText(a.timeSlot.von, b.timeSlot.von);
        case "bis":
          return compareText(a.timeSlot.bis, b.timeSlot.bis);
        case "mitarbeiter":
          return compareText(a.assignedName, b.assignedName);
        case "team":
          return compareText(a.positionDetails.team, b.positionDetails.team);
        case "language":
          return compareText(
            a.positionDetails.language,
            b.positionDetails.language,
          );
        case "abgegeben":
          return compareBoolean(
            a.positionDetails.assignments?.[a.timeSlotKey]
              ?.parkausweisAbgegeben,
            b.positionDetails.assignments?.[b.timeSlotKey]
              ?.parkausweisAbgegeben,
          );
        case "erhalten":
          return compareBoolean(
            a.positionDetails.assignments?.[a.timeSlotKey]?.parkausweisErhalten,
            b.positionDetails.assignments?.[b.timeSlotKey]?.parkausweisErhalten,
          );
        default:
          return 0;
      }
    });
  }, [filteredShifts, sortKey, getSorted]);

  const freitagFruehPositionenProTeam = useMemo(() => {
    const counts: { [team: string]: Set<string> } = {};

    earlyMorningShifts.forEach((shift) => {
      if (shift.day.toLowerCase() === "freitag") {
        const teamName = shift.positionDetails.team;
        if (!counts[teamName]) {
          counts[teamName] = new Set();
        }
        // Wir speichern die ID im Set, damit jede Position nur 1x gezählt wird
        if (shift.positionDetails.positionsId) {
          counts[teamName].add(shift.positionDetails.positionsId);
        }
      }
    });

    // Wir wandeln das Set in die Anzahl um
    const finalCounts: { [team: string]: number } = {};
    for (const team in counts) {
      finalCounts[team] = counts[team].size;
    }
    return finalCounts;
  }, [earlyMorningShifts]);

  const handleParkausweisAbgegebenToggle = useCallback(
    async (position: Position, timeSlotKey: string, isChecked: boolean) => {
      try {
        if (!position.positionsId) return;
        const positionDocRef = doc(db, "position", position.positionsId);
        const existingDetails = position.assignments?.[timeSlotKey];
        await updateDoc(positionDocRef, {
          [`assignments.${timeSlotKey}`]: {
            mitarbeiterId: existingDetails?.mitarbeiterId || "",
            parkausweisAbgegeben: isChecked,
            parkausweisErhalten: existingDetails?.parkausweisErhalten || false,
          },
        });
      } catch (error) {
        console.error(
          'Fehler beim Aktualisieren des Parkschein "Abgegeben"-Status:',
          error,
        );
        window.alert(
          'Fehler beim Aktualisieren des Parkschein "Abgegeben"-Status.',
        );
      }
    },
    [],
  );

  const handleParkausweisErhaltenToggle = useCallback(
    async (position: Position, timeSlotKey: string, isChecked: boolean) => {
      try {
        if (!position.positionsId) return;
        const positionDocRef = doc(db, "position", position.positionsId);
        const existingDetails = position.assignments?.[timeSlotKey];
        await updateDoc(positionDocRef, {
          [`assignments.${timeSlotKey}`]: {
            mitarbeiterId: existingDetails?.mitarbeiterId || "",
            parkausweisAbgegeben:
              existingDetails?.parkausweisAbgegeben || false,
            parkausweisErhalten: isChecked,
          },
        });
      } catch (error) {
        console.error(
          'Fehler beim Aktualisieren des Parkschein "Erhalten"-Status:',
          error,
        );
        window.alert(
          'Fehler beim Aktualisieren des Parkschein "Erhalten"-Status.',
        );
      }
    },
    [],
  );

  const downloadTable = (format: "csv" | "tsv") => {
    if (displayedShifts.length === 0) {
      return;
    }

    const delimiter = format === "csv" ? "," : "\t";
    const fileExtension = format === "csv" ? "csv" : "tsv";
    const filename = `Parkausweise ${dayFilter ? dayFilter.toLowerCase() + "_" : ""}${new Date().toLocaleDateString("de-DE").replace(/\./g, "-")}.${fileExtension}`;
    const headers = [
      "Position",
      "Tag",
      "Von",
      "Bis",
      "Ordner",
      "Team",
      "Sprachsektor",
      "Parkschein abgegeben",
      "Parkschein erhalten",
    ];
    const dataRows = [headers.join(delimiter)];

    displayedShifts.forEach((shift) => {
      const zugewiesenerMitarbeiterName = shift.assignedName;

      const rowData = [
        shift.positionDetails.position,
        shift.day,
        shift.timeSlot.von,
        shift.timeSlot.bis,
        zugewiesenerMitarbeiterName,
        shift.positionDetails.team,
        shift.positionDetails.language,
        shift.positionDetails.assignments?.[shift.timeSlotKey]
          ?.parkausweisAbgegeben
          ? "Ja"
          : "Nein",
        shift.positionDetails.assignments?.[shift.timeSlotKey]
          ?.parkausweisErhalten
          ? "Ja"
          : "Nein",
      ];
      dataRows.push(rowData.join(delimiter));
    });

    const fileData = [...dataRows].join("\n");
    const blob = new Blob([fileData], {
      type: `text/${fileExtension};charset=utf-8;`,
    });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.setAttribute("href", url);
    a.setAttribute("download", filename);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-4">
        <button
          className={`btn ${dayFilter === null ? "btn-primary" : "btn-outline"}`}
          onClick={() => onDayFilterChange(null)}
        >
          Alle Tage
        </button>
        <button
          className={`btn ${dayFilter === "Freitag" ? "btn-primary" : "btn-outline"}`}
          onClick={() => onDayFilterChange("Freitag")}
        >
          Freitag
        </button>
        <button
          className={`btn ${dayFilter === "Samstag" ? "btn-primary" : "btn-outline"}`}
          onClick={() => onDayFilterChange("Samstag")}
        >
          Samstag
        </button>
        <button
          className={`btn ${dayFilter === "Sonntag" ? "btn-primary" : "btn-outline"}`}
          onClick={() => onDayFilterChange("Sonntag")}
        >
          Sonntag
        </button>
        {isAdmin && (
          <button
            className="btn btn-primary col-span-2"
            onClick={() => downloadTable("tsv")}
          >
            Als Tabelle herunterladen
          </button>
        )}
      </div>
      {isAdmin && (
        <div className="card bg-base-100 shadow-xl p-4">
          {Object.keys(freitagFruehPositionenProTeam).length > 0 && (
            <div className="overflow-x-auto w-full">
              <table className="table-striped table">
                <thead>
                  <tr>
                    <th>Team</th>
                    <th>Anzahl</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(freitagFruehPositionenProTeam).map(
                    ([team, anzahl]) => (
                      <tr key={team}>
                        <td>
                          <span className="font-bold">Team: </span>
                          {team}
                        </td>
                        <td>{anzahl}</td>
                      </tr>
                    ),
                  )}
                  <tr className="font-bold">
                    <td>Gesamt</td>
                    <td>
                      {Object.values(freitagFruehPositionenProTeam).reduce(
                        (summe, anzahl) => summe + anzahl,
                        0,
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4 mt-4">
          {displayedShifts.map((shift) => {
            const zugewiesenerMitarbeiterName = shift.assignedName;

            return (
              <div
                key={shift.positionDetails.positionsId + shift.timeSlotKey}
                className="card bg-base-100 shadow-xl"
              >
                <div className="card-body">
                  <h3 className="card-title text-base">
                    {shift.positionDetails.position}{" "}
                    <span className="text-md font-normal ml-2">
                      {shift.positionDetails.team} /{" "}
                      {shift.positionDetails.language}
                    </span>
                  </h3>
                  <div className="flex flex-wrap gap-2 items-center">
                    <span className="font-bold">{shift.day}:</span>{" "}
                    {shift.timeSlot.von}-{shift.timeSlot.bis}
                  </div>
                  <div className="flex flex-wrap gap-2 items-center">
                    {zugewiesenerMitarbeiterName !== "Nicht zugewiesen" ? (
                      <span className="badge badge-outline badge-success">
                        {zugewiesenerMitarbeiterName}
                      </span>
                    ) : (
                      <span className="badge badge-outline badge-error">
                        Nicht zugewiesen
                      </span>
                    )}
                  </div>
                  {isAdmin && (
                    <div className="flex gap-4 mt-2">
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          className="checkbox checkbox-primary checkbox-sm"
                          checked={
                            shift.positionDetails.assignments?.[
                              shift.timeSlotKey
                            ]?.parkausweisAbgegeben || false
                          }
                          onChange={(e) =>
                            shift.positionDetails.positionsId &&
                            handleParkausweisAbgegebenToggle(
                              shift.positionDetails,
                              shift.timeSlotKey,
                              e.target.checked,
                            )
                          }
                        />
                        <span className="text-sm">Abgegeben</span>
                      </label>
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          className="checkbox checkbox-secondary checkbox-sm"
                          checked={
                            shift.positionDetails.assignments?.[
                              shift.timeSlotKey
                            ]?.parkausweisErhalten || false
                          }
                          onChange={(e) =>
                            shift.positionDetails.positionsId &&
                            handleParkausweisErhaltenToggle(
                              shift.positionDetails,
                              shift.timeSlotKey,
                              e.target.checked,
                            )
                          }
                        />
                        <span className="text-sm">Erhalten</span>
                      </label>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {displayedShifts.length === 0 && (
            <div className="col-span-full text-center py-8">
              Keine Früh-Positionen für das ausgewählte Team oder den
              ausgewählten Tag vorhanden.
            </div>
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
                  label="Tag"
                  sortKey="day"
                  currentSortKey={sortKey}
                  sortDirection={sortDirection}
                  onSort={toggleSort}
                />
                <SortableTh
                  label="Von"
                  sortKey="von"
                  currentSortKey={sortKey}
                  sortDirection={sortDirection}
                  onSort={toggleSort}
                />
                <SortableTh
                  label="Bis"
                  sortKey="bis"
                  currentSortKey={sortKey}
                  sortDirection={sortDirection}
                  onSort={toggleSort}
                />
                <SortableTh
                  label="Ordner"
                  sortKey="mitarbeiter"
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
                {isAdmin && (
                  <SortableTh
                    label="Parkschein abgegeben"
                    sortKey="abgegeben"
                    currentSortKey={sortKey}
                    sortDirection={sortDirection}
                    onSort={toggleSort}
                  />
                )}
                {isAdmin && (
                  <SortableTh
                    label="Parkschein erhalten"
                    sortKey="erhalten"
                    currentSortKey={sortKey}
                    sortDirection={sortDirection}
                    onSort={toggleSort}
                  />
                )}
              </tr>
            </thead>
            <tbody>
              {displayedShifts.map((shift) => {
                const zugewiesenerMitarbeiterName = shift.assignedName;

                return (
                  <tr
                    key={shift.positionDetails.positionsId + shift.timeSlotKey}
                  >
                    <td className="font-bold">
                      {shift.positionDetails.position}
                    </td>
                    <td>{shift.day}</td>
                    <td>{shift.timeSlot.von}</td>
                    <td>{shift.timeSlot.bis}</td>
                    <td>
                      {zugewiesenerMitarbeiterName !== "Nicht zugewiesen" ? (
                        <span className="badge badge-outline badge-success">
                          {zugewiesenerMitarbeiterName}
                        </span>
                      ) : (
                        <span className="badge badge-outline badge-error">
                          Nicht zugewiesen
                        </span>
                      )}
                    </td>
                    <td>{shift.positionDetails.team}</td>
                    <td>{shift.positionDetails.language}</td>
                    {isAdmin && (
                      <td>
                        <input
                          type="checkbox"
                          className="checkbox checkbox-primary checkbox-sm"
                          checked={
                            shift.positionDetails.assignments?.[
                              shift.timeSlotKey
                            ]?.parkausweisAbgegeben || false
                          }
                          onChange={(e) =>
                            shift.positionDetails.positionsId &&
                            handleParkausweisAbgegebenToggle(
                              shift.positionDetails,
                              shift.timeSlotKey,
                              e.target.checked,
                            )
                          }
                        />
                      </td>
                    )}
                    {isAdmin && (
                      <td>
                        <input
                          type="checkbox"
                          className="checkbox checkbox-secondary checkbox-sm"
                          checked={
                            shift.positionDetails.assignments?.[
                              shift.timeSlotKey
                            ]?.parkausweisErhalten || false
                          }
                          onChange={(e) =>
                            shift.positionDetails.positionsId &&
                            handleParkausweisErhaltenToggle(
                              shift.positionDetails,
                              shift.timeSlotKey,
                              e.target.checked,
                            )
                          }
                        />
                      </td>
                    )}
                  </tr>
                );
              })}
              {displayedShifts.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 9 : 7} className="text-center py-8">
                    Keine Früh-Positionen für das ausgewählte Team oder den
                    ausgewählten Tag vorhanden.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};

export default Parkausweise;
