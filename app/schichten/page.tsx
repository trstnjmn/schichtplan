"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import { doc, writeBatch, deleteDoc, updateDoc } from "firebase/firestore";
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
  } = useData();
  const [positionen, setPositionen] = useState<Position[]>([]);
  const [assignments, setAssignments] = useState<
    Record<string, Record<string, AssignmentDetails>>
  >({});
  const [loading, setLoading] = useState(true);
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
    setLoading(false);
  }, [positionenFromContext]);

  const filteredPositionen = useMemo(() => {
    const searchTerm = filter.toLowerCase();
    return positionen
      .filter((pos) => {
        const textMatch =
          pos.position?.toLowerCase().includes(searchTerm) || false;
        const teamMatch =
          !teamFilterPositionen ||
          teamFilterPositionen === "all" ||
          (pos.team && pos.team === teamFilterPositionen);
        const funkMatch = filterFunkPositionen ? pos.funk : true;
        const raeumungMatch = filterRaeumungspositionen
          ? pos.raeumungsposition
          : true;
        const elderMatch = filterElderPositionen ? pos.elder : true;
        const sitzplatzMatch = filterSitzplatzPositionen ? pos.sitzplatz : true;
        const languageMatch =
          !languageFilter || pos.language === languageFilter;

        return (
          textMatch &&
          teamMatch &&
          funkMatch &&
          raeumungMatch &&
          elderMatch &&
          sitzplatzMatch &&
          languageMatch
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

  const availableMitarbeiterCache = useMemo(() => {
    const cache = new Map<string, AvailableMitarbeiterEntry[]>();

    positionen.forEach((position) => {
      if (!position.tags || !position.positionsId) return;

      position.tags.forEach((tag) => {
        tag.timeSlots.forEach((ts) => {
          const cacheKey = `${position.positionsId}-${tag.tag}-${ts.von}-${ts.bis}`;

          const filtered = mitarbeiterListe.filter((mitarbeiter) => {
            const matchesCriteria =
              (!position.team || mitarbeiter.team === position.team) &&
              (!position.funk || mitarbeiter.funk) &&
              (!position.raeumungsposition || mitarbeiter.raeumungsposition) &&
              (!position.elder || mitarbeiter.elder);

            const mitarbeiterAvailabilityForDay =
              mitarbeiter.verfuegbareSchichten?.find(
                (verfuegbarkeit) => verfuegbarkeit.tag === tag.tag,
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

            let isAssignedToOverlappingSlot = false;
            const currentDay = tag.tag;
            positionen.forEach((p) => {
              if (
                p.positionsId !== position.positionsId &&
                p.positionsId &&
                p.assignments
              ) {
                Object.entries(p.assignments).forEach(
                  ([otherTimeSlotKey, assignedDetails]) => {
                    const assignedMitarbeiterId =
                      assignedDetails?.mitarbeiterId;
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
                        )?.timeSlots?.[
                          parseInt(otherTimeSlotKey.split("-")[1])
                        ];

                      if (otherAssignedTimeSlot) {
                        const posStartMin =
                          parseInt(ts.von.split(":")[0]) * 60 +
                          parseInt(ts.von.split(":")[1]);
                        const posEndMin =
                          parseInt(ts.bis.split(":")[0]) * 60 +
                          parseInt(ts.bis.split(":")[1]);
                        const otherStartMin =
                          parseInt(otherAssignedTimeSlot.von.split(":")[0]) *
                            60 +
                          parseInt(otherAssignedTimeSlot.von.split(":")[1]);
                        const otherEndMin =
                          parseInt(otherAssignedTimeSlot.bis.split(":")[0]) *
                            60 +
                          parseInt(otherAssignedTimeSlot.bis.split(":")[1]);

                        const overlaps =
                          otherEndMin > posStartMin &&
                          otherStartMin < posEndMin;
                        if (overlaps) {
                          isAssignedToOverlappingSlot = true;
                        }
                      }
                    }
                  },
                );
              }
            });

            return (
              matchesCriteria &&
              isTimeSlotAvailable &&
              !isAssignedToOverlappingSlot
            );
          });

          cache.set(
            cacheKey,
            filtered.map((mitarbeiter) => {
              const languageMismatch =
                position.language &&
                !mitarbeiter.languages?.includes(position.language);
              let assignedShiftsCount = 0;
              const currentDay = tag.tag;
              positionen.forEach((pos_) => {
                if (pos_.assignments && pos_.positionsId) {
                  Object.entries(pos_.assignments).forEach(
                    ([timeSlotKey_, assignedDetails_]) => {
                      const assignedMitarbeiterId_ =
                        assignedDetails_?.mitarbeiterId;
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
            }),
          );
        });
      });
    });

    return cache;
  }, [mitarbeiterListe, positionen]);

  const getAvailableMitarbeiter = useCallback(
    (
      position: Position,
      currentDay: string,
      positionTimeSlot: TimeSlot,
    ): AvailableMitarbeiterEntry[] => {
      if (!position.positionsId) return [];
      const cacheKey = `${position.positionsId}-${currentDay}-${positionTimeSlot.von}-${positionTimeSlot.bis}`;
      return availableMitarbeiterCache.get(cacheKey) || [];
    },
    [availableMitarbeiterCache],
  );

  const handleAssignmentChange = async (
    positionsId: string,
    timeSlotKey: string,
    mitarbeiterId: string,
  ) => {
    try {
      const batch = writeBatch(db);
      const positionDocRef = doc(db, "position", positionsId);

      const existingDetails = assignments[positionsId]?.[timeSlotKey];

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

      const newAssignmentsForPosition = {
        ...(assignments[positionsId] || {}),
        [timeSlotKey]: newAssignmentDetails,
      };

      if (newAssignmentDetails.mitarbeiterId === "") {
        delete newAssignmentsForPosition[timeSlotKey];
      }

      batch.update(positionDocRef, { assignments: newAssignmentsForPosition });
      await batch.commit();

      setAssignments((prev) => ({
        ...prev,
        [positionsId]: newAssignmentsForPosition,
      }));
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
    setPositionen((prev) =>
      prev.map((p) =>
        p.positionsId === updatedPosition.positionsId ? updatedPosition : p,
      ),
    );
    setIsModalOpen(false);
  };

  const handlePositionAdded = () => {
    setIsModalOpen(false);
  };

  if (loading && positionen.length === 0 && mitarbeiterListe.length === 0) {
    return (
      <div className="flex justify-center items-center h-screen">
        <span className="loading loading-spinner loading-lg text-primary"></span>
        <p className="ml-2">Daten werden geladen...</p>
      </div>
    );
  }

  return (
    <div className="p-4 bg-base-200">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-8">
        <button className="btn btn-primary" onClick={handleOpenModal}>
          Neue Position hinzufügen
        </button>
        <RandomAssignmentButton
          positionen={positionen}
          mitarbeiterListe={mitarbeiterListe}
          assignments={assignments}
          setAssignmentsAction={setAssignments}
          handleOpenAlertModalAction={handleOpenAlertModal}
          languageFilter={languageFilter}
        />
        <SearchInput
          searchTerm={filter}
          setSearchTerm={setFilter}
          placeholder="Position suchen ..."
        />
        <TeamFilter
          filterValue={teamFilterPositionen}
          onChange={setTeamFilterPositionen}
        />
        <LanguageFilter
          filterValue={languageFilter}
          onChange={setLanguageFilter}
        />
        <label className="flex items-center gap-1">
          <input
            type="checkbox"
            className="checkbox checkbox-success bg-base-100"
            checked={filterFunkPositionen}
            onChange={(e) => setFilterFunkPositionen(e.target.checked)}
          />
          Funkpositionen
        </label>
        <label className="flex items-center gap-1">
          <input
            type="checkbox"
            className="checkbox checkbox-warning bg-base-100"
            checked={filterRaeumungspositionen}
            onChange={(e) => setFilterRaeumungspositionen(e.target.checked)}
          />
          Räumungspositionen
        </label>
        <label className="flex items-center gap-1">
          <input
            type="checkbox"
            className="checkbox checkbox-primary bg-base-100"
            checked={filterElderPositionen}
            onChange={(e) => setFilterElderPositionen(e.target.checked)}
          />
          Ältestenpositionen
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
                      <div>
                        <button
                          className="btn btn-text"
                          onClick={() => handleEditPosition(position)}
                        >
                          <EditIcon />
                        </button>
                        <button
                          className="btn btn-text"
                          onClick={() => handleCopyPosition(position)}
                        >
                          <ClipboardIcon />
                        </button>
                        <button
                          className="btn btn-text btn-error"
                          onClick={() => handleDeletePosition(position)}
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    </div>
                    <div
                      className="w-full h-1 rounded-lg my-2"
                      style={{
                        backgroundColor:
                          teams.find((t) => t.team === position.team)?.color ||
                          "#000000",
                      }}
                    ></div>
                    <div className="flex flex-wrap justify-between">
                      <div className="flex gap-1">
                        {position.funk && <FunkIcon />}
                        {position.raeumungsposition && (
                          <RaeumungspositionIcon />
                        )}
                        {position.elder && <ElderIcon />}
                        {position.sitzplatz && <ChairIcon />}
                      </div>
                      {unassignedCount > 0 && (
                        <div className="col-span-1">
                          <div
                            className="badge badge-lg badge-warning"
                            title={`${unassignedCount} offene Schichten`}
                          >
                            {unassignedCount} offen
                          </div>
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="col-span-1">
                        {position.team && (
                          <p className="">
                            <span className="font-bold">Team: </span>
                            {position.team}
                          </p>
                        )}
                        {position.language && (
                          <p className="">
                            <span className="font-bold">Sprache: </span>
                            {position.language}
                          </p>
                        )}
                        {position.wegweiser && (
                          <p>
                            <span className="font-bold">Wegweiser: </span>
                            {position.wegweiser}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="card-body p-0">
                    <div className="divider my-0"></div>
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

                              return (
                                <div key={timeSlotIndex} className="mb-4">
                                  <p className="text-sm text-gray-500">
                                    {ts.von} - {ts.bis}
                                  </p>
                                  <select
                                    className="select select-bordered w-full"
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
                                  {selectValue !== "none" && (
                                    <div className="max-h-18 overflow-auto mt-1">
                                      <p>
                                        <span className="font-bold mr-2">
                                          Mitarbeiter Info:
                                        </span>{" "}
                                        {mitarbeiterListe.find(
                                          (m) =>
                                            m.mitarbeiterId === selectValue,
                                        )?.details || "-"}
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
