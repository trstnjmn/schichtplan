"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Position, TimeSlot } from "@/app/lib/types";
import { useData } from "@/app/lib/DataProvider";
import { useTime } from "@/app/lib/useTime";
import OffeneSchichtenKarten from "@/app/components/OffeneSchichtenKarten";
import RichTextContent from "@/app/components/RichTextContent";
import {
  ChairIcon,
  ElderIcon,
  ExtraSchichtIcon,
  FunkIcon,
  RaeumungspositionIcon,
} from "@/app/components/Icons";
import {
  WEEKDAYS_DATE_MAPPING as weekdays,
  GET_DAY_TO_INDEX,
} from "@/app/lib/weekdays";

const FAVORITES_STORAGE_KEY = "favoriteMitarbeiterIds";

interface Zuweisung {
  tag: string;
  position: Position;
  timeSlot: TimeSlot;
  timeSlotKey: string;
}

export default function MeineSchichten() {
  const { mitarbeiterListe, positionenListe, teams, dataLoaded } = useData();
  const currentTime = useTime();
  const [selectedMitarbeiterId, setSelectedMitarbeiterId] = useState<string>(
    () => {
      if (typeof window !== "undefined") {
        // Single source of truth: the favorite from the Einsatzplan page
        const stored = localStorage.getItem(FAVORITES_STORAGE_KEY);
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed) && parsed.length > 0) {
              return parsed[0];
            }
          } catch {
            // Ignore parsing errors
          }
        }
      }
      return "";
    },
  );
  const [openModalIndex, setOpenModalIndex] = useState<number | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem(
        FAVORITES_STORAGE_KEY,
        JSON.stringify(selectedMitarbeiterId ? [selectedMitarbeiterId] : []),
      );
    }
  }, [selectedMitarbeiterId]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== FAVORITES_STORAGE_KEY) return;
      if (event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setSelectedMitarbeiterId(parsed[0]);
          } else {
            setSelectedMitarbeiterId("");
          }
        } catch {
          setSelectedMitarbeiterId("");
        }
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const getDayName = useCallback((date: Date): string => {
    const dayIndex = date.getDay();
    const mappedIndex = GET_DAY_TO_INDEX[dayIndex];
    return mappedIndex !== undefined ? weekdays[mappedIndex] : "";
  }, []);

  const selectedMitarbeiter = useMemo(
    () =>
      mitarbeiterListe.find((m) => m.mitarbeiterId === selectedMitarbeiterId) ||
      null,
    [mitarbeiterListe, selectedMitarbeiterId],
  );

  const employeeTeam = teams.find((t) => t.team === selectedMitarbeiter?.team);

  const zuweisungen = useMemo<Zuweisung[]>(() => {
    if (!selectedMitarbeiter?.mitarbeiterId) return [];

    const collected: Zuweisung[] = [];
    positionenListe.forEach((pos) => {
      if (!pos.assignments) return;
      Object.entries(pos.assignments).forEach(
        ([timeSlotKey, assignedValue]) => {
          if (
            assignedValue &&
            typeof assignedValue === "object" &&
            "mitarbeiterId" in assignedValue &&
            assignedValue.mitarbeiterId === selectedMitarbeiter.mitarbeiterId
          ) {
            const [dayTag, timeSlotIndexStr] = timeSlotKey.split("-");
            const timeSlotIndex = parseInt(timeSlotIndexStr, 10);
            const dayDetails = pos.tags?.find((tag) => tag.tag === dayTag);
            if (dayDetails?.timeSlots?.[timeSlotIndex]) {
              collected.push({
                tag: dayTag,
                position: pos,
                timeSlot: dayDetails.timeSlots[timeSlotIndex],
                timeSlotKey,
              });
            }
          }
        },
      );
    });

    collected.sort((a, b) => {
      const dayIndexA = weekdays.indexOf(a.tag);
      const dayIndexB = weekdays.indexOf(b.tag);
      if (dayIndexA !== dayIndexB) return dayIndexA - dayIndexB;
      return (a.timeSlot.von || "").localeCompare(b.timeSlot.von || "");
    });

    return collected;
  }, [selectedMitarbeiter, positionenListe]);

  const isCurrentTimeSlotActive = useCallback(
    (zuweisung: Zuweisung, time: Date): boolean => {
      const currentDayName = getDayName(time);
      if (zuweisung.tag !== currentDayName) return false;

      const currentTotalMinutes = time.getHours() * 60 + time.getMinutes();
      const [vonHours, vonMinutes] = (zuweisung.timeSlot.von || "00:00")
        .split(":")
        .map(Number);
      const [bisHours, bisMinutes] = (zuweisung.timeSlot.bis || "00:00")
        .split(":")
        .map(Number);
      const startTotal = vonHours * 60 + vonMinutes;
      const endTotal = bisHours * 60 + bisMinutes;
      const roundedCurrentMinutes = Math.floor(currentTotalMinutes / 5) * 5;

      return (
        roundedCurrentMinutes >= startTotal && roundedCurrentMinutes < endTotal
      );
    },
    [getDayName],
  );

  const nextShiftData = useMemo(() => {
    const now = new Date();
    let closestMinutes: number | null = null;
    let found = false;
    let positionName: string | null = null;
    let timeSlotKey: string | null = null;

    zuweisungen.forEach((z) => {
      const dayIndex = weekdays.indexOf(z.tag);
      const todayIndex = weekdays.indexOf(getDayName(now));
      let daysUntilShift = dayIndex - todayIndex;
      if (daysUntilShift < 0) daysUntilShift += 7;

      const [vonHours, vonMinutes] = (z.timeSlot.von || "00:00")
        .split(":")
        .map(Number);
      const shiftStart = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + daysUntilShift,
        vonHours,
        vonMinutes,
      );
      const minutesUntilShift = Math.floor(
        (shiftStart.getTime() - now.getTime()) / (1000 * 60),
      );

      if (daysUntilShift === 0 && minutesUntilShift <= 0) return;

      if (closestMinutes === null || minutesUntilShift < closestMinutes) {
        closestMinutes = minutesUntilShift;
        positionName = z.position.position;
        timeSlotKey = z.timeSlotKey;
        found = true;
      }
    });

    return { minutes: closestMinutes, found, positionName, timeSlotKey };
  }, [zuweisungen, getDayName]);

  const currentActiveShift = useMemo(
    () =>
      zuweisungen.find((z) => isCurrentTimeSlotActive(z, currentTime)) || null,
    [zuweisungen, currentTime, isCurrentTimeSlotActive],
  );

  const openModal = (index: number) => setOpenModalIndex(index);
  const closeModal = () => setOpenModalIndex(null);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenModalIndex(null);
    };
    const handleClickOutside = (event: MouseEvent) => {
      if (
        modalRef.current &&
        !modalRef.current.contains(event.target as Node)
      ) {
        setOpenModalIndex(null);
      }
    };
    if (openModalIndex !== null) {
      document.addEventListener("keydown", handleEscape);
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [openModalIndex]);

  if (!dataLoaded) {
    return (
      <div className="flex justify-center items-center h-screen">
        <span className="loading loading-spinner loading-lg text-primary"></span>
        <p className="ml-2">Daten werden geladen...</p>
      </div>
    );
  }

  const renderDetailsWithLineBreaks = (text: string | undefined) => {
    if (!text) return null;
    if (text.includes("<")) {
      return <RichTextContent content={text} />;
    }
    return text.split("\n").map((line, index) => (
      <React.Fragment key={index}>
        {line}
        {index < text.split("\n").length - 1 && <br />}
      </React.Fragment>
    ));
  };

  return (
    <div className="p-4 bg-base-200">
      <div className="flex flex-wrap items-center gap-4 mb-4">
        <h2 className="text-2xl font-bold">Meine Schichten</h2>
        <select
          className="select select-bordered w-full max-w-xs bg-base-100"
          value={selectedMitarbeiterId}
          onChange={(e) => setSelectedMitarbeiterId(e.target.value)}
        >
          <option value="">Mitarbeiter auswählen...</option>
          {mitarbeiterListe.map((mitarbeiter) => (
            <option
              key={mitarbeiter.mitarbeiterId}
              value={mitarbeiter.mitarbeiterId}
            >
              {mitarbeiter.name}
            </option>
          ))}
        </select>
      </div>

      {!selectedMitarbeiter && (
        <div className="card bg-base-100 shadow-xl p-8 text-center">
          <p className="text-lg">
            Bitte wähle oben einen Mitarbeiter aus. Deine Auswahl wird in deinem
            Browser gespeichert.
          </p>
        </div>
      )}

      {selectedMitarbeiter && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <div className="xl:col-span-2 flex flex-col gap-4">
            <div className="card bg-base-100 shadow-xl p-4">
              <div className="card-header p-0">
                <div className="flex flex-col">
                  <h2 className="card-title text-2xl">
                    {selectedMitarbeiter.name}
                  </h2>
                  <p className="flex flex-wrap items-center gap-1">
                    Team: {selectedMitarbeiter.team || "-"} /{" "}
                    {selectedMitarbeiter.languages?.join("; ") || "-"}
                  </p>
                  <div className="flex flex-row gap-2 mt-1">
                    {selectedMitarbeiter.funk && <FunkIcon />}
                    {selectedMitarbeiter.raeumungsposition && (
                      <RaeumungspositionIcon />
                    )}
                    {selectedMitarbeiter.elder && <ElderIcon />}
                    {selectedMitarbeiter.extraschicht && <ExtraSchichtIcon />}
                  </div>
                </div>
              </div>
              <div
                className="w-full h-1 rounded-lg mt-3"
                style={{ backgroundColor: employeeTeam?.color || "#000000" }}
              ></div>

              <div className="card-body p-0 mt-3">
                {currentActiveShift && (
                  <div className="bg-green-200 text-black items-center p-2 rounded-lg text-xl mb-2">
                    Deine aktuelle Schicht{" "}
                    <span className="font-bold">
                      {currentActiveShift.position.position}
                    </span>{" "}
                    ist jetzt von{" "}
                    <span className="font-bold">
                      {currentActiveShift.timeSlot.von} -{" "}
                      {currentActiveShift.timeSlot.bis}
                    </span>{" "}
                    Uhr
                  </div>
                )}
                {nextShiftData.found &&
                  nextShiftData.minutes !== null &&
                  nextShiftData.minutes <= 60 && (
                    <div
                      className="bg-blue-200 text-black items-center p-2 rounded-lg text-xl mb-2"
                      role="alert"
                    >
                      Deine nächste Schicht{" "}
                      <span className="font-bold">
                        {nextShiftData.positionName}
                      </span>{" "}
                      beginnt in{" "}
                      <span className="font-bold">
                        {nextShiftData.minutes} Minuten.
                      </span>
                    </div>
                  )}

                {zuweisungen.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    {zuweisungen.map((zuweisung, index) => {
                      const isActive = isCurrentTimeSlotActive(
                        zuweisung,
                        currentTime,
                      );
                      const isNext =
                        nextShiftData.found &&
                        !isActive &&
                        nextShiftData.minutes !== null &&
                        nextShiftData.minutes <= 60 &&
                        zuweisung.timeSlotKey === nextShiftData.timeSlotKey;

                      return (
                        <div key={index}>
                          <div
                            className={`flex flex-col gap-1 justify-between bg-base-200 p-2 rounded-lg cursor-pointer hover:bg-base-300/10 ${
                              isActive
                                ? "bg-green-200 text-black hover:bg-green-300"
                                : isNext
                                  ? "bg-blue-200 text-black hover:bg-blue-300"
                                  : ""
                            }`}
                            onClick={() => openModal(index)}
                            title="Klicke um mehr anzuzeigen"
                          >
                            <div className="flex flex-row flex-wrap">
                              <div className="flex flex-row flex-wrap gap-4">
                                <span className="font-bold">
                                  {zuweisung.position?.position}
                                </span>
                                <span>
                                  <span className="font-bold">
                                    {zuweisung.tag}:{" "}
                                  </span>
                                  {zuweisung.timeSlot.von} -{" "}
                                  {zuweisung.timeSlot.bis}
                                </span>
                              </div>
                              <div className="flex flex-row gap-1 ml-auto">
                                {zuweisung.position?.raeumungsposition && (
                                  <RaeumungspositionIcon />
                                )}
                                {zuweisung.position?.sitzplatz && <ChairIcon />}
                                {zuweisung.position?.funk && <FunkIcon />}
                                {zuweisung.position?.elder && <ElderIcon />}
                              </div>
                            </div>
                            {zuweisung.position?.wegweiser && (
                              <div>
                                <span className="font-bold">Wo: </span>
                                {renderDetailsWithLineBreaks(
                                  zuweisung.position?.wegweiser,
                                )}
                              </div>
                            )}
                          </div>

                          {openModalIndex === index && (
                            <div
                              className="fixed inset-0 bg-base-300/60 flex items-center justify-center z-50 p-4"
                              onClick={closeModal}
                            >
                              <div
                                className="modal-content"
                                onClick={(e) => e.stopPropagation()}
                                ref={modalRef}
                              >
                                <div className="modal-header">
                                  <h1 className="modal-title">
                                    {zuweisung.position?.position}
                                  </h1>
                                  <button
                                    type="button"
                                    className="btn btn-text btn-circle btn-sm absolute end-3 top-3"
                                    aria-label="Schließen"
                                    onClick={closeModal}
                                  >
                                    <span className="icon-[tabler--x] size-4"></span>
                                  </button>
                                </div>
                                <div className="modal-body flex flex-col gap-2">
                                  <div className="flex flex-col gap-2">
                                    <p>
                                      <span className="font-bold">Zeit: </span>
                                      {zuweisung.tag}: {zuweisung.timeSlot.von}{" "}
                                      - {zuweisung.timeSlot.bis} Uhr
                                    </p>
                                    <p>
                                      <span className="font-bold">Team: </span>
                                      {zuweisung.position?.team || "-"}
                                    </p>
                                    {zuweisung.position?.language && (
                                      <p>
                                        <span className="font-bold">
                                          Sprache:{" "}
                                        </span>
                                        {zuweisung.position?.language}
                                      </p>
                                    )}
                                    <div className="flex flex-row gap-2">
                                      {zuweisung.position
                                        ?.raeumungsposition && (
                                        <p className="flex gap-1">
                                          <span className="font-semibold">
                                            Räumungsposition:
                                          </span>
                                          <RaeumungspositionIcon />
                                        </p>
                                      )}
                                      {zuweisung.position?.funk && (
                                        <p className="flex gap-1">
                                          <span className="font-semibold">
                                            Funkposition:
                                          </span>
                                          <FunkIcon />
                                        </p>
                                      )}
                                      {zuweisung.position?.elder && (
                                        <p className="flex gap-1">
                                          <span className="font-semibold">
                                            Nur Älteste:
                                          </span>
                                          <ElderIcon />
                                        </p>
                                      )}
                                    </div>
                                    {zuweisung.position?.wegweiser && (
                                      <div className="flex flex-col">
                                        <p className="font-semibold">
                                          Wegweiser:
                                        </p>
                                        {renderDetailsWithLineBreaks(
                                          zuweisung.position?.wegweiser,
                                        )}
                                      </div>
                                    )}
                                    {zuweisung.position?.details &&
                                      zuweisung.position?.details !==
                                        "<p></p>" && (
                                        <div className="flex flex-col">
                                          <p className="font-semibold">
                                            Hinweis:
                                          </p>
                                          <RichTextContent
                                            content={
                                              zuweisung.position?.details
                                            }
                                          />
                                        </div>
                                      )}
                                    {(() => {
                                      const positionTeam = teams.find(
                                        (t) =>
                                          t.team === zuweisung.position?.team,
                                      );
                                      if (
                                        !positionTeam ||
                                        !positionTeam.links ||
                                        positionTeam.links.length === 0
                                      )
                                        return null;
                                      return (
                                        <div className="flex flex-col">
                                          <p className="font-semibold">
                                            Wichtige Links ({positionTeam.team}
                                            ):
                                          </p>
                                          <div className="flex flex-col gap-2">
                                            {positionTeam.links.map(
                                              (link, linkIndex) => (
                                                <a
                                                  key={linkIndex}
                                                  href={link.link}
                                                  target="_blank"
                                                  rel="noopener noreferrer"
                                                  className="link link-primary"
                                                >
                                                  {link.title}
                                                </a>
                                              ),
                                            )}
                                          </div>
                                        </div>
                                      );
                                    })()}
                                  </div>
                                </div>
                                <div className="p-4 flex justify-end gap-2 shrink-0">
                                  <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={closeModal}
                                  >
                                    Schließen
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p>Keine Schichten zugewiesen.</p>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="card bg-base-100 shadow-xl p-4">
              <div
                className="w-full h-1 rounded-lg mb-3"
                style={{ backgroundColor: employeeTeam?.color || "#000000" }}
              ></div>
              <div className="card-body p-0">
                <p className="flex items-center gap-1">
                  <span className="font-bold">Team:</span>
                  {selectedMitarbeiter.team || "-"}
                </p>
                <p className="flex items-center gap-1">
                  <span className="font-bold">Sprache:</span>
                  {selectedMitarbeiter.languages?.length > 0
                    ? selectedMitarbeiter.languages.join(", ")
                    : "-"}
                </p>
                {employeeTeam && employeeTeam.links.length > 0 && (
                  <div className="flex flex-col mt-2">
                    <p className="font-semibold">Wichtige Links:</p>
                    <div className="flex flex-col gap-2">
                      {employeeTeam.links.map((link, linkIndex) => (
                        <a
                          key={linkIndex}
                          href={link.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link link-primary"
                        >
                          {link.title}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
                {selectedMitarbeiter.details && (
                  <div className="mt-2">
                    <span className="font-bold">Details: </span>
                    <p className="mt-1">{selectedMitarbeiter.details}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="card bg-base-100 shadow-xl p-4">
              <h3 className="font-bold text-lg mb-2">Verfügbare Zeiten</h3>
              <div className="card-body p-0">
                {selectedMitarbeiter.verfuegbareSchichten?.length > 0 ? (
                  <div className="flex flex-col gap-1">
                    {selectedMitarbeiter.verfuegbareSchichten.map((day) => (
                      <div
                        key={day.tag}
                        className="flex flex-wrap items-center"
                      >
                        <span className="font-semibold mr-1">{day.tag}:</span>
                        {day.timeSlots.map((ts, i) => (
                          <span key={`${day.tag}-${i}`}>
                            {ts.von} - {ts.bis}
                            {i < day.timeSlots.length - 1 && ", "}
                          </span>
                        ))}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm opacity-60">Keine Zeiten hinterlegt.</p>
                )}
              </div>
            </div>
          </div>

          <div className="card bg-base-100 shadow-xl p-4 xl:col-span-2">
            <div className="card-header p-0 flex flex-wrap items-center gap-2">
              <h2 className="card-title">Offene Schichten meines Teams</h2>
            </div>
            <div className="card-body p-0 mt-3">
              <OffeneSchichtenKarten
                positionenListe={positionenListe}
                team={selectedMitarbeiter.team || ""}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
