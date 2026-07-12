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
  RaeumungspositionIcon,
  ElderIcon,
  ChairIcon,
  EditIcon,
  TrashIcon,
  ClipboardIcon,
} from "@/app/components/Icons";
import LanguageFilter from "@/app/components/LanguageFilter";
import RandomAssignmentButton from "@/app/components/RandomAssignmentButton";
import { useData } from "@/app/lib/DataProvider";

import { WEEKDAYS_DISPLAY as weekdays } from "@/app/lib/weekdays";
const ITEMS_PER_PAGE = 8;

interface AvailableMitarbeiterEntry {
  mitarbeiter: Mitarbeiter;
  languageMismatch: boolean;
  assignedShiftsCount: number;
}

export default function ZuweisungsSeite() {
  const {
    mitarbeiterListe,
    positionenListe: positionenFromContext,
    teams,
    dataLoaded,
  } = useData();
  const [positionen, setPositionen] = useState<Position[]>([]);
  const [assignments, setAssignments] = useState<
    Record<string, Record<string, AssignmentDetails>>
  >({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [positionToEdit, setPositionToEdit] = useState<Position | null>(null);
  const [filter, setFilter] = useState<string>("");
  const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>("");
  const [filterFunkPositionen, setFilterFunkPositionen] = useState(false);
  const [filterRaeumungspositionen, setFilterRaeumungspositionen] =
    useState(false);
  const [filterElderPositionen, setFilterElderPositionen] = useState(false);
  const [filterSitzplatzPositionen, setFilterSitzplatzPositionen] =
    useState(false);
  const [filterOffeneSchichten, setFilterOffeneSchichten] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [languageFilter, setLanguageFilter] = useState<string>("");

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
        const raeumungMatch = filterRaeumungspositionen
          ? pos.raeumungsposition
          : true;
        const elderMatch = filterElderPositionen ? pos.elder : true;
        const sitzplatzMatch = filterSitzplatzPositionen ? pos.sitzplatz : true;
        const languageMatch =
          !languageFilter ||
          (languageFilter === "Keine Sprache"
            ? !pos.language
            : pos.language === languageFilter);

        let offeneSchichtenMatch = true;
        if (filterOffeneSchichten && pos.positionsId) {
          const totalTimeSlots =
            pos.tags?.reduce(
              (sum, tag) => sum + (tag.timeSlots?.length || 0),
              0,
            ) || 0;
          const assignedCount = Object.values(
            assignments[pos.positionsId] || {},
          ).filter((d) => d?.mitarbeiterId).length;
          offeneSchichtenMatch = assignedCount < totalTimeSlots;
        }

        return (
          textMatch &&
          teamMatch &&
          funkMatch &&
          raeumungMatch &&
          elderMatch &&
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
    filterRaeumungspositionen,
    filterElderPositionen,
    filterSitzplatzPositionen,
    languageFilter,
    filterOffeneSchichten,
    assignments,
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
    filterRaeumungspositionen,
    filterElderPositionen,
    filterSitzplatzPositionen,
    languageFilter,
  ]);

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
          (!position.funk || mitarbeiter.funk) &&
          (!position.raeumungsposition || mitarbeiter.raeumungsposition) &&
          (!position.elder || mitarbeiter.elder);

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
          (!position.funk || mitarbeiter.funk) &&
          (!position.raeumungsposition || mitarbeiter.raeumungsposition) &&
          (!position.elder || mitarbeiter.elder);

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
          oldPosition.raeumungsposition !== updatedPosition.raeumungsposition ||
          oldPosition.elder !== updatedPosition.elder ||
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
                  (!updatedPosition.funk || mitarbeiter.funk) &&
                  (!updatedPosition.raeumungsposition ||
                    mitarbeiter.raeumungsposition) &&
                  (!updatedPosition.elder || mitarbeiter.elder);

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
      <h2 className="text-2xl font-bold mb-2">
        Positionen erstellen und Schichten zuweisen
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-2">
        <button
          className="btn btn-primary col-span-2 xl:col-span-1"
          onClick={handleOpenModal}
        >
          Neue Position hinzufügen
        </button>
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
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-2">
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
            className="checkbox checkbox-warning bg-base-100"
            checked={filterRaeumungspositionen}
            onChange={(e) => setFilterRaeumungspositionen(e.target.checked)}
          />
          Räumung
        </label>
        <label className="flex items-center gap-1">
          <input
            type="checkbox"
            className="checkbox checkbox-primary bg-base-100"
            checked={filterElderPositionen}
            onChange={(e) => setFilterElderPositionen(e.target.checked)}
          />
          Älteste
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {currentPositions.length > 0 ? (
          currentPositions.map((position) => {
            const totalTimeSlots =
              position.tags?.reduce(
                (sum, tag) => sum + (tag.timeSlots?.length || 0),
                0,
              ) || 0;
            const assignedTimeSlots = Object.values(
              assignments[position.positionsId as string] || {},
            ).filter((detail) => detail.mitarbeiterId).length;
            const unassignedCount = totalTimeSlots - assignedTimeSlots;

            return (
              <div key={position.positionsId} className="relative">
                <div className="card bg-base-100 shadow-xl p-4">
                  <div className="card-header p-0">
                    <div className="flex flex-wrap justify-between mb-2">
                      <h2 className="card-title">{position.position}</h2>
                      {unassignedCount > 0 && (
                        <div
                          className="badge badge-lg badge-error"
                          title={`${unassignedCount} offene Schichten`}
                        >
                          {unassignedCount} offene Schichten
                        </div>
                      )}
                      <div className="flex flex-row gap-2">
                        <button
                          className="btn btn-text p-0"
                          onClick={() => handleEditPosition(position)}
                        >
                          <EditIcon />
                        </button>
                        <button
                          className="btn btn-text p-0"
                          onClick={() => handleCopyPosition(position)}
                        >
                          <ClipboardIcon />
                        </button>
                        <button
                          className="btn btn-text btn-error p-0"
                          onClick={() => handleDeletePosition(position)}
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap justify-between">
                      <div className="col-span-1">
                        {position.team && (
                          <p className="">
                            <span className="font-bold">Team: </span>
                            {position.team} / {position?.language}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-row gap-2">
                        {position.funk && <FunkIcon />}
                        {position.raeumungsposition && (
                          <RaeumungspositionIcon />
                        )}
                        {position.elder && <ElderIcon />}
                        {position.sitzplatz && <ChairIcon />}
                      </div>
                    </div>
                    <div></div>
                  </div>

                  <div
                    className="w-full h-1 rounded-lg my-2"
                    style={{
                      backgroundColor:
                        teams.find((t) => t.team === position.team)?.color ||
                        "#000000",
                    }}
                  ></div>

                  <div className="card-body p-0">
                    {position.tags &&
                      position.tags
                        .sort(
                          (a, b) =>
                            weekdays.indexOf(a.tag) - weekdays.indexOf(b.tag),
                        )
                        .map((tag, tagIndex) => (
                          <div key={tagIndex}>
                            <p className="font-bold text-lg">{tag.tag}</p>
                            {tag.timeSlots.map((ts, timeSlotIndex) => {
                              const timeSlotKey = `${tag.tag}-${timeSlotIndex}`;
                              const currentAssignmentDetails =
                                assignments[position.positionsId as string]?.[
                                  timeSlotKey
                                ];
                              const selectValue =
                                currentAssignmentDetails?.mitarbeiterId ||
                                "none";

                              const availableMitarbeiter =
                                getAvailableMitarbeiter(position, tag.tag, ts);

                              const hatDoppelschicht =
                                selectValue !== "none" &&
                                (mitarbeiterSchichtenProTag[
                                  `${selectValue}-${tag.tag}`
                                ] || 0) > 1;

                              const istOffen = selectValue === "none";

                              return (
                                <div key={timeSlotIndex} className="mb-2">
                                  <p className="text-sm text-gray-500">
                                    {ts.von} - {ts.bis}
                                  </p>
                                  <select
                                    className={`select select-bordered w-full ${hatDoppelschicht ? "border-warning border-2 bg-warning/10" : ""} ${istOffen ? "border-error border-2 bg-error/10" : ""}`}
                                    value={selectValue}
                                    onChange={(e) =>
                                      handleAssignmentChange(
                                        position.positionsId as string,
                                        timeSlotKey,
                                        e.target.value,
                                      )
                                    }
                                  >
                                    <option value="none">
                                      Keine Zuweisung
                                    </option>
                                    {availableMitarbeiter.map((item) => (
                                      <option
                                        key={item.mitarbeiter.mitarbeiterId}
                                        value={item.mitarbeiter.mitarbeiterId}
                                      >
                                        {item.mitarbeiter.name}
                                        {item.assignedShiftsCount > 0 &&
                                          ` (${item.assignedShiftsCount} Schicht${item.assignedShiftsCount !== 1 ? "en" : ""})`}
                                        {item.languageMismatch && " ⚠️ Sprache"}
                                      </option>
                                    ))}
                                    {selectValue !== "none" &&
                                      !availableMitarbeiter.find(
                                        (m) =>
                                          m.mitarbeiter.mitarbeiterId ===
                                          selectValue,
                                      ) && (
                                        <option value={selectValue} disabled>
                                          (Aktuell:{" "}
                                          {
                                            mitarbeiterListe.find(
                                              (m) =>
                                                m.mitarbeiterId === selectValue,
                                            )?.name
                                          }
                                          )
                                        </option>
                                      )}
                                  </select>
                                  {selectValue !== "none" &&
                                    mitarbeiterListe.find(
                                      (m) => m.mitarbeiterId === selectValue,
                                    )?.details && (
                                      <div className="max-h-18 overflow-auto mt-1">
                                        <p>
                                          <span className="font-bold mr-2">
                                            Mitarbeiter Info:
                                          </span>{" "}
                                          {
                                            mitarbeiterListe.find(
                                              (m) =>
                                                m.mitarbeiterId === selectValue,
                                            )?.details
                                          }
                                        </p>
                                      </div>
                                    )}
                                </div>
                              );
                            })}
                          </div>
                        ))}
                    {position.positionsId && (
                      <div className="card-action flex justify-end">
                        <button
                          className="btn btn-error btn-sm"
                          onClick={() =>
                            handleClearPositionAssignments(
                              position.positionsId as string,
                            )
                          }
                        >
                          Alle Mitarbeiter entfernen
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-full text-center py-8">
            {positionen.length === 0
              ? "Noch keine Positionen vorhanden."
              : "Keine passenden Positionen gefunden."}
          </div>
        )}
      </div>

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
    </div>
  );
}
