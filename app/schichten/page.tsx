"use client";

import React, {
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { doc, deleteDoc, updateDoc } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import {
  Position,
  Mitarbeiter,
  AssignmentDetails,
  TimeSlot,
} from "@/app/lib/types";
import AddPosition from "@/app/components/AddPosition";
import TeamFilter from "@/app/components/TeamFilter";
import SearchInput from "@/app/components/SearchInput";
import Pagination from "@/app/components/Pagination";
import {
  FunkIcon,
  ChairIcon,
  EditIcon,
  TrashIcon,
  ClipboardIcon,
} from "@/app/components/Icons";
import { LanguagesIcon } from "@/app/components/Icons";
import LanguageFilter from "@/app/components/LanguageFilter";
import RandomAssignmentButton from "@/app/components/RandomAssignmentButton";
import ClearFilterButton from "@/app/components/ClearFilterButton";
import { useData } from "@/app/lib/DataProvider";
import { useTime } from "@/app/lib/useTime";

import {
  WEEKDAYS_DISPLAY as weekdays,
  GET_DAY_TO_INDEX,
} from "@/app/lib/weekdays";
const ITEMS_PER_PAGE = 8;

interface AvailableMitarbeiterEntry {
  mitarbeiter: Mitarbeiter;
  languageMismatch: boolean;
  assignedShiftsCount: number;
}

const parseTime = (t: string): number => {
  if (!t) return 0;
  const [h, m] = t.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};

const formatTime = (minutes: number): string => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

const hexToRgba = (hex: string, alpha: number): string => {
  let h = (hex || "").replace("#", "");
  if (h.length === 3)
    h = h
      .split("")
      .map((c) => c + c)
      .join("");
  if (h.length !== 6) return `rgba(0, 0, 0, ${alpha})`;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export default function ZuweisungsSeite() {
  const {
    mitarbeiterListe,
    positionenListe: positionenFromContext,
    teams,
    settings,
    dataLoaded,
  } = useData();
  const currentTime = useTime();
  const [positionen, setPositionen] = useState<Position[]>([]);
  const [assignments, setAssignments] = useState<
    Record<string, Record<string, AssignmentDetails>>
  >({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [positionToEdit, setPositionToEdit] = useState<Position | null>(null);
  const [filter, setFilter] = useState<string>("");
  const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>("");
  const [filterFunkPositionen, setFilterFunkPositionen] = useState(false);
  const [filterSitzplatzPositionen, setFilterSitzplatzPositionen] =
    useState(false);
  const [filterOffeneSchichten, setFilterOffeneSchichten] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [languageFilter, setLanguageFilter] = useState<string>("");
  const [dayFilter, setDayFilter] = useState<string>("");

  const [openSlot, setOpenSlot] = useState<{
    positionsId: string;
    timeSlotKey: string;
    day: string;
  } | null>(null);
  const [popoverPos, setPopoverPos] = useState({ x: 0, y: 0 });
  const slotRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const popoverRef = useRef<HTMLDivElement>(null);

  const handleClearFilters = () => {
    setFilter("");
    setTeamFilterPositionen("");
    setFilterFunkPositionen(false);
    setFilterSitzplatzPositionen(false);
    setFilterOffeneSchichten(false);
    setLanguageFilter("");
    setDayFilter("");
  };

  const [isAlertModalOpen, setIsAlertModalOpen] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");

  const handleOpenAlertModal = useCallback((message: string) => {
    setAlertMessage(message);
    setIsAlertModalOpen(true);
  }, []);

  const handleCloseAlertModal = useCallback(() => {
    setIsAlertModalOpen(false);
    setAlertMessage("");
  }, []);

  useEffect(() => {
    const savedLanguageFilter = localStorage.getItem("selectedLanguage");
    if (savedLanguageFilter) {
      setLanguageFilter(savedLanguageFilter);
    }
  }, []);

  useEffect(() => {
    setPositionen(positionenFromContext);
    const initialAssignments: Record<
      string,
      Record<string, AssignmentDetails>
    > = {};
    positionenFromContext.forEach((p) => {
      if (p.positionsId) {
        const positionAssignments: Record<string, AssignmentDetails> = {};
        if (p.assignments) {
          Object.entries(p.assignments).forEach(([timeSlotKey, details]) => {
            if (
              details &&
              typeof details === "object" &&
              "mitarbeiterId" in details &&
              details.mitarbeiterId
            ) {
              positionAssignments[timeSlotKey] = {
                mitarbeiterId: details.mitarbeiterId,
                parkausweisAbgegeben: details.parkausweisAbgegeben || false,
                parkausweisErhalten: details.parkausweisErhalten || false,
              };
            }
          });
        }
        if (Object.keys(positionAssignments).length > 0) {
          initialAssignments[p.positionsId] = positionAssignments;
        }
      }
    });
    setAssignments((prev) => {
      if (JSON.stringify(prev) === JSON.stringify(initialAssignments))
        return prev;
      return initialAssignments;
    });
  }, [positionenFromContext]);

  const mitarbeiterSchichtenProTag = useMemo(() => {
    const schichten: { [key: string]: number } = {};
    Object.values(assignments).forEach((timeSlots) => {
      Object.entries(timeSlots).forEach(([timeSlotKey, details]) => {
        if (details?.mitarbeiterId) {
          const tag = timeSlotKey.split("-")[0];
          const key = `${details.mitarbeiterId}-${tag}`;
          schichten[key] = (schichten[key] || 0) + 1;
        }
      });
    });
    return schichten;
  }, [assignments]);

  const activeDaysSet = useMemo(
    () =>
      new Set(
        settings?.activeDays && settings.activeDays.length > 0
          ? settings.activeDays
          : weekdays,
      ),
    [settings?.activeDays],
  );

  const displayDays = useMemo(() => {
    const days =
      settings?.activeDays && settings.activeDays.length > 0
        ? [...settings.activeDays]
        : [...weekdays];
    return days.sort((a, b) => weekdays.indexOf(a) - weekdays.indexOf(b));
  }, [settings?.activeDays]);

  const filteredPositionen = useMemo(() => {
    const searchTerm = filter.toLowerCase();
    return positionen
      .filter((pos) => {
        const textMatch =
          pos.position?.toLowerCase().includes(searchTerm) || false;
        const teamMatch =
          !teamFilterPositionen ||
          teamFilterPositionen === "all" ||
          (teamFilterPositionen === "Nicht zugewiesen"
            ? !pos.team
            : pos.team === teamFilterPositionen);
        const funkMatch = filterFunkPositionen ? pos.funk : true;
        const sitzplatzMatch = filterSitzplatzPositionen ? pos.sitzplatz : true;
        const languageMatch =
          !languageFilter ||
          (languageFilter === "Keine Sprache"
            ? !pos.language
            : pos.language === languageFilter);

        let offeneSchichtenMatch = true;
        if (filterOffeneSchichten && pos.positionsId) {
          const totalTimeSlots =
            pos.tags
              ?.filter((tag) => activeDaysSet.has(tag.tag))
              .reduce((sum, tag) => sum + (tag.timeSlots?.length || 0), 0) || 0;
          const assignedCount = Object.values(
            assignments[pos.positionsId] || {},
          ).filter((d) => d?.mitarbeiterId).length;
          offeneSchichtenMatch = assignedCount < totalTimeSlots;
        }

        return (
          textMatch &&
          teamMatch &&
          funkMatch &&
          sitzplatzMatch &&
          languageMatch &&
          offeneSchichtenMatch
        );
      })
      .sort((a, b) => (a.position || "").localeCompare(b.position || ""));
  }, [
    positionen,
    filter,
    teamFilterPositionen,
    filterFunkPositionen,
    filterSitzplatzPositionen,
    languageFilter,
    filterOffeneSchichten,
    assignments,
    activeDaysSet,
  ]);

  const totalPositions = filteredPositionen.length;
  const indexOfLastPosition = currentPage * ITEMS_PER_PAGE;
  const indexOfFirstPosition = indexOfLastPosition - ITEMS_PER_PAGE;
  const currentPositions = filteredPositionen.slice(
    indexOfFirstPosition,
    indexOfLastPosition,
  );

  const paginate = (pageNumber: number) => {
    setCurrentPage(pageNumber);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [
    filter,
    teamFilterPositionen,
    filterFunkPositionen,
    filterSitzplatzPositionen,
    languageFilter,
  ]);

  const range = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    filteredPositionen.forEach((pos) => {
      pos.tags?.forEach((tag) => {
        if (!activeDaysSet.has(tag.tag)) return;
        tag.timeSlots?.forEach((ts) => {
          min = Math.min(min, parseTime(ts.von));
          max = Math.max(max, parseTime(ts.bis));
        });
      });
    });
    if (min === Infinity) return { startMin: 8 * 60, endMin: 20 * 60 };
    return {
      startMin: Math.floor(min / 60) * 60,
      endMin: Math.ceil(max / 60) * 60,
    };
  }, [filteredPositionen, activeDaysSet]);

  const totalMin = range.endMin - range.startMin || 1;

  const hourTicks = useMemo(() => {
    const ticks: number[] = [];
    for (let m = range.startMin; m <= range.endMin; m += 60) ticks.push(m);
    return ticks;
  }, [range]);

  const computeAvailableMitarbeiter = useCallback(
    (
      position: Position,
      currentDay: string,
      ts: TimeSlot,
    ): AvailableMitarbeiterEntry[] => {
      if (!position.tags || !position.positionsId) return [];

      const filtered = mitarbeiterListe.filter((mitarbeiter) => {
        const matchesCriteria =
          (!position.team || mitarbeiter.team === position.team) &&
          (!position.funk || mitarbeiter.funk);

        if (!matchesCriteria) return false;

        const mitarbeiterAvailabilityForDay =
          mitarbeiter.verfuegbareSchichten?.find(
            (verfuegbarkeit) => verfuegbarkeit.tag === currentDay,
          );

        const isTimeSlotAvailable =
          mitarbeiterAvailabilityForDay?.timeSlots?.some(
            (mitarbeiterTimeSlot) => {
              const positionStartMinutes =
                parseInt(ts.von.split(":")[0]) * 60 +
                parseInt(ts.von.split(":")[1]);
              const positionEndMinutes =
                parseInt(ts.bis.split(":")[0]) * 60 +
                parseInt(ts.bis.split(":")[1]);
              const mitarbeiterStartMinutes =
                parseInt(mitarbeiterTimeSlot.von.split(":")[0]) * 60 +
                parseInt(mitarbeiterTimeSlot.von.split(":")[1]);
              const mitarbeiterEndMinutes =
                parseInt(mitarbeiterTimeSlot.bis.split(":")[0]) * 60 +
                parseInt(mitarbeiterTimeSlot.bis.split(":")[1]);

              return (
                positionStartMinutes >= mitarbeiterStartMinutes &&
                positionEndMinutes <= mitarbeiterEndMinutes
              );
            },
          );

        if (!isTimeSlotAvailable) return false;

        let hasOverlap = false;
        const currentAssignments = assignmentsRef.current;
        positionen.forEach((p) => {
          if (
            p.positionsId !== position.positionsId &&
            p.positionsId &&
            p.assignments
          ) {
            const positionAssignments =
              currentAssignments[p.positionsId] || p.assignments;
            Object.entries(positionAssignments).forEach(
              ([otherTimeSlotKey, assignedDetails]) => {
                const assignedMitarbeiterId = assignedDetails?.mitarbeiterId;
                if (
                  assignedMitarbeiterId === mitarbeiter.mitarbeiterId &&
                  otherTimeSlotKey.startsWith(currentDay)
                ) {
                  const otherAssignedPosition = positionen.find(
                    (p_) => p_.positionsId === p.positionsId,
                  );
                  const otherAssignedTimeSlot =
                    otherAssignedPosition?.tags?.find(
                      (t) => t.tag === currentDay,
                    )?.timeSlots?.[parseInt(otherTimeSlotKey.split("-")[1])];

                  if (otherAssignedTimeSlot) {
                    const posStartMin =
                      parseInt(ts.von.split(":")[0]) * 60 +
                      parseInt(ts.von.split(":")[1]);
                    const posEndMin =
                      parseInt(ts.bis.split(":")[0]) * 60 +
                      parseInt(ts.bis.split(":")[1]);
                    const otherStartMin =
                      parseInt(otherAssignedTimeSlot.von.split(":")[0]) * 60 +
                      parseInt(otherAssignedTimeSlot.von.split(":")[1]);
                    const otherEndMin =
                      parseInt(otherAssignedTimeSlot.bis.split(":")[0]) * 60 +
                      parseInt(otherAssignedTimeSlot.bis.split(":")[1]);

                    if (
                      otherEndMin > posStartMin &&
                      otherStartMin < posEndMin
                    ) {
                      hasOverlap = true;
                    }
                  }
                }
              },
            );
          }
        });

        return !hasOverlap;
      });

      return filtered.map((mitarbeiter) => {
        const languageMismatch =
          position.language &&
          !mitarbeiter.languages?.includes(position.language);
        let assignedShiftsCount = 0;
        const currentAssignments = assignmentsRef.current;
        positionen.forEach((pos_) => {
          if (pos_.assignments && pos_.positionsId) {
            const posAssignments =
              currentAssignments[pos_.positionsId] || pos_.assignments;
            Object.entries(posAssignments).forEach(
              ([timeSlotKey_, assignedDetails_]) => {
                const assignedMitarbeiterId_ = assignedDetails_?.mitarbeiterId;
                if (
                  assignedMitarbeiterId_ === mitarbeiter.mitarbeiterId &&
                  timeSlotKey_.startsWith(currentDay)
                ) {
                  assignedShiftsCount++;
                }
              },
            );
          }
        });
        return {
          mitarbeiter,
          languageMismatch: !!languageMismatch,
          assignedShiftsCount,
        };
      });
    },
    [mitarbeiterListe, positionen],
  );

  const assignmentsRef = useRef(assignments);
  assignmentsRef.current = assignments;

  const getAvailableMitarbeiter = useCallback(
    (
      position: Position,
      currentDay: string,
      positionTimeSlot: TimeSlot,
    ): AvailableMitarbeiterEntry[] => {
      if (!position.positionsId) return [];
      return computeAvailableMitarbeiter(
        position,
        currentDay,
        positionTimeSlot,
      );
    },
    [computeAvailableMitarbeiter],
  );

  const mitarbeiterNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    mitarbeiterListe.forEach((m) => {
      if (m.mitarbeiterId) map[m.mitarbeiterId] = m.name;
    });
    return map;
  }, [mitarbeiterListe]);

  const teamColorMap = useMemo(() => {
    const map: Record<string, string> = {};
    teams.forEach((t) => {
      map[t.team] = t.color || "#000000";
    });
    return map;
  }, [teams]);

  const getDayName = (date: Date): string => {
    const idx = GET_DAY_TO_INDEX[date.getDay()];
    return idx !== undefined ? weekdays[idx] : "";
  };

  const currentDayName = getDayName(currentTime);
  const nowMin = currentTime.getHours() * 60 + currentTime.getMinutes();
  const nowPct = ((nowMin - range.startMin) / totalMin) * 100;

  const isItemActive = (
    day: string,
    vonMin: number,
    bisMin: number,
  ): boolean => {
    if (day !== currentDayName) return false;
    return nowMin >= vonMin && nowMin < bisMin;
  };

  const handleAssignmentChange = async (
    positionsId: string,
    timeSlotKey: string,
    mitarbeiterId: string,
  ) => {
    try {
      if (mitarbeiterId && mitarbeiterId !== "none" && mitarbeiterId !== "") {
        const position = positionen.find((p) => p.positionsId === positionsId);
        const mitarbeiter = mitarbeiterListe.find(
          (m) => m.mitarbeiterId === mitarbeiterId,
        );

        if (!position || !mitarbeiter) {
          handleOpenAlertModal("Position oder Mitarbeiter nicht gefunden.");
          return;
        }

        const [day] = timeSlotKey.split("-");
        const tsIndex = parseInt(timeSlotKey.split("-")[1]);
        const ts = position.tags?.find((t) => t.tag === day)?.timeSlots?.[
          tsIndex
        ];

        if (!ts) {
          handleOpenAlertModal(
            "Der Zeitslot existiert nicht mehr in dieser Position.",
          );
          return;
        }

        const matchesCriteria =
          (!position.team || mitarbeiter.team === position.team) &&
          (!position.funk || mitarbeiter.funk);

        if (!matchesCriteria) {
          handleOpenAlertModal(
            `"${mitarbeiter.name}" erfüllt nicht mehr die Kriterien für diese Position.`,
          );
          return;
        }

        const mitarbeiterDay = mitarbeiter.verfuegbareSchichten?.find(
          (v) => v.tag === day,
        );
        const slotStart =
          parseInt(ts.von.split(":")[0]) * 60 + parseInt(ts.von.split(":")[1]);
        const slotEnd =
          parseInt(ts.bis.split(":")[0]) * 60 + parseInt(ts.bis.split(":")[1]);
        const fits = mitarbeiterDay?.timeSlots?.some((avTs) => {
          const avStart =
            parseInt(avTs.von.split(":")[0]) * 60 +
            parseInt(avTs.von.split(":")[1]);
          const avEnd =
            parseInt(avTs.bis.split(":")[0]) * 60 +
            parseInt(avTs.bis.split(":")[1]);
          return slotStart >= avStart && slotEnd <= avEnd;
        });

        if (!fits) {
          handleOpenAlertModal(
            `"${mitarbeiter.name}" hat keine Verfügbarkeit für ${day} ${ts.von}-${ts.bis}.`,
          );
          return;
        }
      }

      const existingDetails =
        assignmentsRef.current[positionsId]?.[timeSlotKey];

      let newAssignmentDetails: AssignmentDetails;
      if (mitarbeiterId === "none" || mitarbeiterId === "") {
        newAssignmentDetails = { mitarbeiterId: "" };
      } else {
        newAssignmentDetails = {
          mitarbeiterId: mitarbeiterId,
          parkausweisAbgegeben: existingDetails?.parkausweisAbgegeben || false,
          parkausweisErhalten: existingDetails?.parkausweisErhalten || false,
        };
      }

      const currentForPosition = assignmentsRef.current[positionsId] || {};
      const newAssignmentsForPosition = {
        ...currentForPosition,
        [timeSlotKey]: newAssignmentDetails,
      };

      if (newAssignmentDetails.mitarbeiterId === "") {
        delete newAssignmentsForPosition[timeSlotKey];
      }

      // Optimistisches Update - UI sofort aktualisieren
      setAssignments((prev) => ({
        ...prev,
        [positionsId]: newAssignmentsForPosition,
      }));

      // Firestore Write im Hintergrund
      const positionDocRef = doc(db, "position", positionsId);
      await updateDoc(positionDocRef, {
        assignments: newAssignmentsForPosition,
      });
    } catch (error) {
      console.error("Fehler beim Speichern der Zuweisung:", error);
      handleOpenAlertModal("Fehler beim Speichern der Zuweisung.");
    }
  };

  const handleClearPositionAssignments = async (positionsId: string) => {
    const confirmClear = window.confirm(
      "Möchtest du wirklich alle Zuweisungen für diese Position löschen?",
    );
    if (!confirmClear) return;

    try {
      const positionDocRef = doc(db, "position", positionsId);
      await updateDoc(positionDocRef, { assignments: {} });

      setAssignments((prev) => {
        const newState = { ...prev };
        if (newState[positionsId]) {
          newState[positionsId] = {};
        }
        return newState;
      });
    } catch (error) {
      console.error(error);
      handleOpenAlertModal(
        "Fehler beim Löschen der Zuweisungen für die Position.",
      );
    }
  };

  const handleOpenModal = () => {
    setPositionToEdit(null);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setPositionToEdit(null);
  };

  const handleEditPosition = (position: Position) => {
    setPositionToEdit(position);
    setIsModalOpen(true);
  };

  const handleCopyPosition = (position: Position) => {
    const copiedPosition = { ...position, positionsId: undefined };
    setPositionToEdit(copiedPosition);
    setIsModalOpen(true);
  };

  const handleDeletePosition = async (positionToDelete: Position) => {
    const confirmDelete = window.confirm(
      `Möchtest du die Position "${positionToDelete.position}" wirklich löschen?`,
    );
    if (confirmDelete && positionToDelete.positionsId) {
      try {
        const positionDocRef = doc(
          db,
          "position",
          positionToDelete.positionsId,
        );
        await deleteDoc(positionDocRef);
        setPositionen((prev) =>
          prev.filter((p) => p.positionsId !== positionToDelete.positionsId),
        );
        setAssignments((prev) => {
          const newState = { ...prev };
          delete newState[positionToDelete.positionsId as string];
          return newState;
        });
      } catch (error) {
        console.error("Fehler beim Löschen der Position:", error);
        handleOpenAlertModal("Fehler beim Löschen der Position");
      }
    }
  };

  const handlePositionUpdated = (updatedPosition: Position) => {
    setPositionen((prev) => {
      const oldPosition = prev.find(
        (p) => p.positionsId === updatedPosition.positionsId,
      );
      if (oldPosition) {
        const propsChanged =
          oldPosition.team !== updatedPosition.team ||
          oldPosition.funk !== updatedPosition.funk ||
          JSON.stringify(oldPosition.tags) !==
            JSON.stringify(updatedPosition.tags);

        if (propsChanged && updatedPosition.positionsId) {
          const currentAssignments =
            assignmentsRef.current[updatedPosition.positionsId];
          if (currentAssignments) {
            const updatedAssignments: Record<string, AssignmentDetails> = {};
            const removedEntries: string[] = [];

            Object.entries(currentAssignments).forEach(
              ([timeSlotKey, details]) => {
                if (!details?.mitarbeiterId) return;
                const mitarbeiter = mitarbeiterListe.find(
                  (m) => m.mitarbeiterId === details.mitarbeiterId,
                );
                if (!mitarbeiter) {
                  removedEntries.push(details.mitarbeiterId);
                  return;
                }

                const matchesCriteria =
                  (!updatedPosition.team ||
                    mitarbeiter.team === updatedPosition.team) &&
                  (!updatedPosition.funk || mitarbeiter.funk);

                if (!matchesCriteria) {
                  removedEntries.push(mitarbeiter.name);
                  return;
                }

                const [day] = timeSlotKey.split("-");
                const tag = updatedPosition.tags?.find((t) => t.tag === day);
                const tsIndex = parseInt(timeSlotKey.split("-")[1]);
                const ts = tag?.timeSlots?.[tsIndex];
                if (ts) {
                  const mitarbeiterDay = mitarbeiter.verfuegbareSchichten?.find(
                    (d) => d.tag === day,
                  );
                  const slotStart =
                    parseInt(ts.von.split(":")[0]) * 60 +
                    parseInt(ts.von.split(":")[1]);
                  const slotEnd =
                    parseInt(ts.bis.split(":")[0]) * 60 +
                    parseInt(ts.bis.split(":")[1]);
                  const fitsInAvailability = mitarbeiterDay?.timeSlots?.some(
                    (avTs) => {
                      const avStart =
                        parseInt(avTs.von.split(":")[0]) * 60 +
                        parseInt(avTs.von.split(":")[1]);
                      const avEnd =
                        parseInt(avTs.bis.split(":")[0]) * 60 +
                        parseInt(avTs.bis.split(":")[1]);
                      return slotStart >= avStart && slotEnd <= avEnd;
                    },
                  );
                  if (!fitsInAvailability) {
                    removedEntries.push(mitarbeiter.name);
                    return;
                  }
                }
                if (ts) {
                  let hasOverlap = false;
                  prev.forEach((p) => {
                    if (
                      p.positionsId !== updatedPosition.positionsId &&
                      p.positionsId
                    ) {
                      const otherAssignments =
                        assignmentsRef.current[p.positionsId] || {};
                      Object.entries(otherAssignments).forEach(
                        ([otherKey, otherDetails]) => {
                          if (
                            otherDetails?.mitarbeiterId ===
                              mitarbeiter.mitarbeiterId &&
                            otherKey.startsWith(day)
                          ) {
                            const otherTag = p.tags?.find((t) => t.tag === day);
                            const otherTsIndex = parseInt(
                              otherKey.split("-")[1],
                            );
                            const otherTs = otherTag?.timeSlots?.[otherTsIndex];
                            if (otherTs) {
                              const posStart =
                                parseInt(ts.von.split(":")[0]) * 60 +
                                parseInt(ts.von.split(":")[1]);
                              const posEnd =
                                parseInt(ts.bis.split(":")[0]) * 60 +
                                parseInt(ts.bis.split(":")[1]);
                              const otherStart =
                                parseInt(otherTs.von.split(":")[0]) * 60 +
                                parseInt(otherTs.von.split(":")[1]);
                              const otherEnd =
                                parseInt(otherTs.bis.split(":")[0]) * 60 +
                                parseInt(otherTs.bis.split(":")[1]);
                              if (otherEnd > posStart && otherStart < posEnd) {
                                hasOverlap = true;
                              }
                            }
                          }
                        },
                      );
                    }
                  });

                  if (hasOverlap) {
                    removedEntries.push(mitarbeiter.name);
                    return;
                  }
                }

                updatedAssignments[timeSlotKey] = details;
              },
            );

            if (removedEntries.length > 0) {
              const uniqueRemoved = [...new Set(removedEntries)];
              const positionDocRef = doc(
                db,
                "position",
                updatedPosition.positionsId,
              );
              updateDoc(positionDocRef, {
                assignments: updatedAssignments,
              }).catch(console.error);

              setAssignments((prev) => ({
                ...prev,
                [updatedPosition.positionsId!]: updatedAssignments,
              }));

              handleOpenAlertModal(
                `Die Position wurde geändert. Folgende Zuweisungen wurden entfernt, da sie nicht mehr gültig sind:\n- ${uniqueRemoved.join("\n- ")}`,
              );
            }
          }
        }
      }
      return prev.map((p) =>
        p.positionsId === updatedPosition.positionsId ? updatedPosition : p,
      );
    });
    setIsModalOpen(false);
  };

  const handlePositionAdded = () => {
    setIsModalOpen(false);
  };

  useEffect(() => {
    if (!openSlot) return;
    const handleClose = (event: MouseEvent) => {
      if (popoverRef.current?.contains(event.target as Node)) return;
      const target = event.target as HTMLElement;
      const key = `${openSlot.positionsId}-${openSlot.timeSlotKey}`;
      if (slotRefs.current[key]?.contains(target)) return;
      setOpenSlot(null);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenSlot(null);
    };
    document.addEventListener("mousedown", handleClose);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClose);
      document.removeEventListener("keydown", handleKey);
    };
  }, [openSlot]);

  const handleToggleSlotDropdown = (
    event: React.MouseEvent,
    positionsId: string,
    timeSlotKey: string,
    day: string,
  ) => {
    event.stopPropagation();
    if (
      openSlot &&
      openSlot.positionsId === positionsId &&
      openSlot.timeSlotKey === timeSlotKey
    ) {
      setOpenSlot(null);
      return;
    }
    const anchor = slotRefs.current[`${positionsId}-${timeSlotKey}`];
    if (anchor) {
      const rect = anchor.getBoundingClientRect();
      let x = rect.left;
      let y = rect.bottom + 4;
      const width = 264;
      const height = 320;
      if (x + width > window.innerWidth - 8) x = window.innerWidth - width - 8;
      if (x < 8) x = 8;
      if (y + height > window.innerHeight - 8)
        y = Math.max(8, rect.top - height - 4);
      setPopoverPos({ x, y });
    }
    setOpenSlot({ positionsId, timeSlotKey, day });
  };

  const teamsWithItems = useMemo(() => {
    const set = new Set<string>();
    filteredPositionen.forEach((p) => {
      if (p.team) set.add(p.team);
    });
    return [...set].sort();
  }, [filteredPositionen]);

  const visibleDays = useMemo(() => {
    if (!dayFilter) return displayDays;
    return displayDays.filter((d) => d === dayFilter);
  }, [displayDays, dayFilter]);

  if (!dataLoaded) {
    return (
      <div className="flex justify-center items-center h-screen">
        <span className="loading loading-spinner loading-lg text-primary"></span>
        <p className="ml-2">Daten werden geladen...</p>
      </div>
    );
  }

  return (
    <div className="p-4 bg-base-200">
      <h2 className="text-2xl font-bold mb-2">Schichtplanung</h2>
      <div className="flex flex-wrap items-start gap-2 mb-2">
        <div className="grid grid-cols-2 md:grid-cols-2 xl:grid-cols-6 gap-4 flex-1">
          <div className="col-span-2 md:col-span-1 flex flex-row gap-2">
            <ClearFilterButton onClick={handleClearFilters} />
            <div className="w-full">
              <button
                className="btn btn-primary w-full"
                onClick={handleOpenModal}
              >
                Neue Position hinzufügen
              </button>
            </div>
          </div>

          <div className="col-span-2 xl:col-span-1">
            <RandomAssignmentButton
              positionen={positionen}
              mitarbeiterListe={mitarbeiterListe}
              assignments={assignments}
              setAssignmentsAction={setAssignments}
              handleOpenAlertModalAction={handleOpenAlertModal}
              languageFilter={languageFilter}
            />
          </div>
          <div className="col-span-2 xl:col-span-1">
            <SearchInput
              searchTerm={filter}
              setSearchTerm={setFilter}
              placeholder="Position suchen ..."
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
          <div className="flex items-center">
            <select
              className={`select select-bordered ${dayFilter ? "border-primary border-2 text-primary font-semibold" : ""}`}
              value={dayFilter}
              onChange={(e) => setDayFilter(e.target.value)}
            >
              <option value="">Alle Tage</option>
              {displayDays.map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              className="checkbox checkbox-success bg-base-100"
              checked={filterFunkPositionen}
              onChange={(e) => setFilterFunkPositionen(e.target.checked)}
            />
            Funk
          </label>
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              className="checkbox checkbox-secondary bg-base-100"
              checked={filterSitzplatzPositionen}
              onChange={(e) => setFilterSitzplatzPositionen(e.target.checked)}
            />
            Sitzplätze
          </label>
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              className="checkbox checkbox-error bg-base-100"
              checked={filterOffeneSchichten}
              onChange={(e) => setFilterOffeneSchichten(e.target.checked)}
            />
            Offene Schichten
          </label>
        </div>
      </div>

      {teamsWithItems.length > 0 && (
        <div className="flex flex-wrap gap-3 mb-4 text-sm">
          {teamsWithItems.map((team) => (
            <span key={team} className="flex items-center gap-1">
              <span
                className="w-3 h-3 rounded-full inline-block"
                style={{ backgroundColor: teamColorMap[team] }}
              ></span>
              {team}
            </span>
          ))}
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded-full inline-block border border-dashed border-error bg-error/10"></span>
            Offen
          </span>
        </div>
      )}

      {filteredPositionen.length > 0 ? (
        <div>
          {visibleDays.map((day) => {
            const positionsWithSlots = currentPositions.filter((position) =>
              position.tags?.some((tag) => tag.tag === day),
            );
            if (positionsWithSlots.length === 0) return null;
            const slotCount = positionsWithSlots.reduce(
              (sum, position) =>
                sum +
                (position.tags?.find((tag) => tag.tag === day)?.timeSlots
                  ?.length || 0),
              0,
            );
            return (
              <div key={day} className="card bg-base-100 shadow-xl p-4 mb-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <h3 className="text-xl font-bold">
                    {day}{" "}
                    {day === currentDayName && (
                      <span className="badge badge-success badge-sm ml-1">
                        Heute
                      </span>
                    )}
                  </h3>
                  <span className="badge badge-neutral">
                    {slotCount} {slotCount === 1 ? "Schicht" : "Schichten"}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <div className="min-w-[72rem]">
                    <div className="flex items-stretch">
                      <div className="w-40 shrink-0"></div>
                      <div className="relative flex-1 h-7 border-b border-base-300">
                        {hourTicks.map((tick) => (
                          <div
                            key={tick}
                            className="absolute bottom-0 -translate-x-1/2 flex flex-col items-center"
                            style={{
                              left: `${((tick - range.startMin) / totalMin) * 100}%`,
                            }}
                          >
                            <span className="text-xs text-base-content/60 leading-none mb-0.5 whitespace-nowrap">
                              {formatTime(tick)}
                            </span>
                            <div className="w-px h-2 bg-base-300"></div>
                          </div>
                        ))}
                      </div>
                    </div>
                    {positionsWithSlots.map((position) => {
                      const tag = position.tags?.find((t) => t.tag === day);
                      const teamColor =
                        teamColorMap[position.team] || "#000000";
                      return (
                        <div
                          key={position.positionsId}
                          className="flex items-stretch mt-1.5"
                        >
                          <div className="w-40 shrink-0 pr-2 py-1 flex flex-col justify-center overflow-hidden">
                            <span className="flex items-center gap-0.5 min-w-0">
                              <span
                                className="text-xs font-bold leading-tight truncate flex-1 min-w-0"
                                title={position.position}
                              >
                                {position.position}
                              </span>
                              {(position.funk || position.sitzplatz) && (
                                <span className="flex items-center gap-0.5 shrink-0 [&>span]:size-4!">
                                  {position.funk && <FunkIcon />}
                                  {position.sitzplatz && <ChairIcon />}
                                </span>
                              )}
                              <button
                                className="btn btn-text p-0 h-5 w-5 min-h-0"
                                title="Position bearbeiten"
                                onClick={() => handleEditPosition(position)}
                              >
                                <EditIcon />
                              </button>
                              <button
                                className="btn btn-text p-0 h-5 w-5 min-h-0"
                                title="Position kopieren"
                                onClick={() => handleCopyPosition(position)}
                              >
                                <ClipboardIcon />
                              </button>
                              <button
                                className="btn btn-text btn-error p-0 h-5 w-5 min-h-0"
                                title="Position löschen"
                                onClick={() => handleDeletePosition(position)}
                              >
                                <TrashIcon />
                              </button>
                            </span>
                            {(position.team || position.language) && (
                              <span
                                className="text-sm leading-tight truncate opacity-70"
                                title={[
                                  position.team && `Team: ${position.team}`,
                                  position.language &&
                                    `Sprache: ${position.language}`,
                                ]
                                  .filter(Boolean)
                                  .join("\n")}
                              >
                                {position.team && (
                                  <>
                                    <span
                                      className="inline-block w-2 h-2 rounded-full mr-1 align-middle"
                                      style={{ backgroundColor: teamColor }}
                                    ></span>
                                    {position.team}
                                  </>
                                )}
                                {position.team && position.language && (
                                  <span className="mx-1">·</span>
                                )}
                                {position.language}
                              </span>
                            )}
                            {position.positionsId && (
                              <button
                                className="btn btn-ghost btn-xs p-0 h-5 mt-0.5 text-error justify-start"
                                title="Alle Zuweisungen dieser Position entfernen"
                                onClick={() =>
                                  handleClearPositionAssignments(
                                    position.positionsId as string,
                                  )
                                }
                              >
                                <span className="icon-[tabler--user-off] size-3"></span>
                                <span className="text-xs">Alle löschen</span>
                              </button>
                            )}
                          </div>
                          <div className="relative flex-1 h-12">
                            {hourTicks.map((tick) => (
                              <div
                                key={tick}
                                className="absolute inset-y-0 w-px bg-base-200/60"
                                style={{
                                  left: `${((tick - range.startMin) / totalMin) * 100}%`,
                                }}
                              ></div>
                            ))}
                            {day === currentDayName &&
                              nowPct >= 0 &&
                              nowPct <= 100 && (
                                <div
                                  className="absolute top-0 bottom-0 w-0.5 bg-error z-10"
                                  style={{ left: `${nowPct}%` }}
                                  title="Aktuelle Uhrzeit"
                                ></div>
                              )}
                            {tag?.timeSlots?.map((ts, timeSlotIndex) => {
                              const timeSlotKey = `${day}-${timeSlotIndex}`;
                              const currentAssignmentDetails =
                                assignments[position.positionsId as string]?.[
                                  timeSlotKey
                                ];
                              const selectValue =
                                currentAssignmentDetails?.mitarbeiterId ||
                                "none";
                              const assignedName =
                                selectValue !== "none"
                                  ? mitarbeiterNameMap[selectValue] || null
                                  : null;
                              const left =
                                ((parseTime(ts.von) - range.startMin) /
                                  totalMin) *
                                100;
                              const width = Math.max(
                                ((parseTime(ts.bis) - parseTime(ts.von)) /
                                  totalMin) *
                                  100,
                                1.5,
                              );
                              const unassigned = selectValue === "none";
                              const active = isItemActive(
                                day,
                                parseTime(ts.von),
                                parseTime(ts.bis),
                              );
                              const hatDoppelschicht =
                                selectValue !== "none" &&
                                (mitarbeiterSchichtenProTag[
                                  `${selectValue}-${day}`
                                ] || 0) > 1;

                              return (
                                <div
                                  key={timeSlotKey}
                                  ref={(el) => {
                                    slotRefs.current[
                                      `${position.positionsId}-${timeSlotKey}`
                                    ] = el;
                                  }}
                                  className="absolute top-0.5 bottom-0.5 cursor-pointer"
                                  style={{
                                    left: `${left}%`,
                                    width: `${width}%`,
                                  }}
                                  onClick={(e) =>
                                    handleToggleSlotDropdown(
                                      e,
                                      position.positionsId as string,
                                      timeSlotKey,
                                      day,
                                    )
                                  }
                                >
                                  <div
                                    className={`h-full mx-1 rounded-md border px-1.5 flex items-center gap-1 overflow-hidden ${
                                      unassigned
                                        ? "border-dashed"
                                        : "border-solid"
                                    } ${
                                      hatDoppelschicht
                                        ? "ring-1 ring-warning"
                                        : ""
                                    }`}
                                    style={
                                      {
                                        backgroundColor: unassigned
                                          ? "rgba(239, 68, 68, 0.12)"
                                          : hexToRgba(teamColor, 0.25),
                                        borderColor: unassigned
                                          ? "#ef4444"
                                          : "transparent",
                                        borderLeft: `3px solid ${
                                          unassigned ? "#ef4444" : teamColor
                                        }`,
                                        boxShadow: active
                                          ? "0 0 0 2px #22c55e"
                                          : undefined,
                                      } as React.CSSProperties
                                    }
                                    title={`${position.position} · ${day} · ${ts.von}-${ts.bis}`}
                                  >
                                    <span
                                      className={`text-md font-semibold truncate leading-tight flex-1 ${
                                        unassigned ? "text-error" : ""
                                      }`}
                                    >
                                      {unassigned
                                        ? "Offen"
                                        : assignedName || "?"}
                                    </span>
                                    <span className="text-sm opacity-70 truncate leading-tight">
                                      {ts.von} - {ts.bis}
                                    </span>
                                    <span
                                      className={`shrink-0 ${
                                        openSlot?.positionsId ===
                                          position.positionsId &&
                                        openSlot?.timeSlotKey === timeSlotKey
                                          ? "rotate-180"
                                          : ""
                                      }`}
                                    >
                                      <span className="icon-[tabler--chevron-down] size-4"></span>
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card bg-base-100 shadow-xl p-8 text-center">
          <p>
            {positionen.length === 0
              ? "Noch keine Positionen vorhanden."
              : "Keine passenden Positionen gefunden."}
          </p>
        </div>
      )}

      {totalPositions > ITEMS_PER_PAGE && (
        <div className="mt-4 flex justify-center">
          <Pagination
            itemsPerPage={ITEMS_PER_PAGE}
            totalItems={totalPositions}
            paginate={paginate}
            currentPage={currentPage}
          />
        </div>
      )}

      {isModalOpen && (
        <AddPosition
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          initialPosition={positionToEdit}
          onPositionAdded={handlePositionAdded}
          onPositionUpdated={handlePositionUpdated}
          onPositionDeleted={() => {}}
        />
      )}

      {isAlertModalOpen && (
        <div className="fixed inset-0 bg-base-300/60 flex items-center justify-center z-50 p-4">
          <div className="bg-base-200 rounded-lg shadow-xl p-6 max-w-sm w-full">
            <h3 className="font-bold text-lg mb-4">Hinweis</h3>
            <p className="mb-4">{alertMessage}</p>
            <div className="modal-action justify-end">
              <button
                className="btn btn-primary"
                onClick={handleCloseAlertModal}
              >
                Schließen
              </button>
            </div>
          </div>
        </div>
      )}

      {openSlot &&
        (() => {
          const { positionsId, timeSlotKey, day } = openSlot;
          const position = positionen.find(
            (p) => p.positionsId === positionsId,
          );
          const tsIndex = parseInt(timeSlotKey.split("-")[1]);
          const ts = position?.tags?.find((t) => t.tag === day)?.timeSlots?.[
            tsIndex
          ];
          if (!position || !ts) return null;
          const available = getAvailableMitarbeiter(position, day, ts);
          const current =
            assignments[positionsId]?.[timeSlotKey]?.mitarbeiterId || "none";
          return (
            <div
              ref={popoverRef}
              className="fixed z-[100] w-[264px] max-h-80 overflow-y-auto bg-base-100 border border-base-300 rounded-lg shadow-xl"
              style={{ left: popoverPos.x, top: popoverPos.y }}
            >
              <div className="px-3 py-1.5 text-sm font-semibold border-b border-base-200 sticky top-0 bg-base-100">
                {position.position} · {day} · {ts.von}-{ts.bis}
              </div>
              <div
                className={`px-3 py-1.5 hover:bg-base-200 cursor-pointer text-sm ${
                  current === "none" ? "bg-primary/10 font-bold" : ""
                }`}
                onClick={() => {
                  handleAssignmentChange(positionsId, timeSlotKey, "none");
                  setOpenSlot(null);
                }}
              >
                Keine Zuweisung
              </div>
              {available.map((entry) => (
                <div
                  key={entry.mitarbeiter.mitarbeiterId}
                  className={`px-3 py-1.5 hover:bg-base-200 cursor-pointer flex items-center gap-1 text-sm ${
                    current === entry.mitarbeiter.mitarbeiterId
                      ? "bg-primary/10 font-bold"
                      : ""
                  }`}
                  onClick={() => {
                    handleAssignmentChange(
                      positionsId,
                      timeSlotKey,
                      entry.mitarbeiter.mitarbeiterId || "",
                    );
                    setOpenSlot(null);
                  }}
                >
                  {entry.languageMismatch && (
                    <span className="text-warning">
                      <LanguagesIcon />
                    </span>
                  )}
                  {entry.mitarbeiter.name}
                  {entry.assignedShiftsCount > 0 && (
                    <span className="text-xs ml-auto">
                      {entry.assignedShiftsCount} Schicht
                      {entry.assignedShiftsCount !== 1 ? "en" : ""} heute
                    </span>
                  )}
                </div>
              ))}
              {available.length === 0 && (
                <div className="px-3 py-2 text-sm text-gray-500">
                  Keine verfügbaren Mitarbeiter
                </div>
              )}
            </div>
          );
        })()}
    </div>
  );
}
