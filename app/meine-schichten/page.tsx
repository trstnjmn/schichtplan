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
import OnboardingHint from "@/app/components/OnboardingHint";
import MitarbeiterDropdown from "@/app/components/MitarbeiterDropdown";
import { ChairIcon, ExtraSchichtIcon, FunkIcon } from "@/app/components/Icons";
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
  const { mitarbeiterListe, positionenListe, teams, settings, dataLoaded } =
    useData();
  const currentTime = useTime();
  const [hintKey, setHintKey] = useState(0);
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

  const isTodayInRange = useMemo(() => {
    if (!settings?.startDate && !settings?.endDate) return true;
    const today = new Date();
    const todayStr = today.toISOString().slice(0, 10);
    if (settings.startDate && todayStr < settings.startDate) return false;
    if (settings.endDate && todayStr > settings.endDate) return false;
    return true;
  }, [settings?.startDate, settings?.endDate]);

  const selectedMitarbeiter = useMemo(
    () =>
      mitarbeiterListe.find((m) => m.mitarbeiterId === selectedMitarbeiterId) ||
      null,
    [mitarbeiterListe, selectedMitarbeiterId],
  );

  const employeeTeam = teams.find((t) => t.team === selectedMitarbeiter?.team);

  const zuweisungen = useMemo<Zuweisung[]>(() => {
    if (!selectedMitarbeiter?.mitarbeiterId) return [];

    const activeDaySet = new Set(settings?.activeDays || []);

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
            if (activeDaySet.size > 0 && !activeDaySet.has(dayTag)) return;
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
  }, [selectedMitarbeiter, positionenListe, settings?.activeDays]);

  const zuweisungenNachTag = useMemo(() => {
    const grouped: { tag: string; zuweisungen: Zuweisung[] }[] = [];
    zuweisungen.forEach((z) => {
      let group = grouped.find((g) => g.tag === z.tag);
      if (!group) {
        group = { tag: z.tag, zuweisungen: [] };
        grouped.push(group);
      }
      group.zuweisungen.push(z);
    });
    return grouped;
  }, [zuweisungen]);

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
    if (!isTodayInRange)
      return {
        minutes: null,
        found: false,
        positionName: null,
        timeSlotKey: null,
      };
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
  }, [zuweisungen, getDayName, isTodayInRange]);

  const currentActiveShift = useMemo(
    () =>
      isTodayInRange
        ? zuweisungen.find((z) => isCurrentTimeSlotActive(z, currentTime)) ||
          null
        : null,
    [zuweisungen, currentTime, isCurrentTimeSlotActive, isTodayInRange],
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
        <MitarbeiterDropdown
          mitarbeiterListe={mitarbeiterListe}
          value={selectedMitarbeiterId}
          onChange={setSelectedMitarbeiterId}
        />
      </div>

      <OnboardingHint
        key={hintKey}
        isAdmin={false}
        title="Willkommen beim Schichtplan!"
        hints={[
          "Suche oben deinen Namen im Dropdown aus.",
          "Deine Auswahl wird in deinem Browser gespeichert und bleibt erhalten.",
          "Deine Schichten werden dir nach Tag geordnet angezeigt.",
          "Klicke auf eine Schicht, um mehr Details zu erfahren.",
          <>
            <span
              className="bg-green-200 rounded-lg text-black items-center p-2 py-0 px-1"
              role="alert"
            >
              Deine aktuelle Schicht wird grün hervorgehoben
            </span>
          </>,
          <>
            <span
              className="bg-blue-200 rounded-lg text-black items-center p-2 py-0 px-1"
              role="alert"
            >
              60 Minuten vor deiner Schicht wird deine nächste Schicht blau
              hervorgehoben
            </span>
          </>,
          <>
            Das Icon: <FunkIcon /> bedeutet, dass dies eine Schicht mit
            Funkgerät ist.
          </>,
          <>
            Das Icon: <ChairIcon /> bedeutet, dass dies eine reservierte feste
            Dauerposition ist.
          </>,
          "Unten siehst du die offenen Schichten deines Teams.",
        ]}
      />

      {!settings?.active ? (
        <div className="flex justify-center items-center">
          <div className="alert alert-warning shadow-lg max-w-lg">
            <div className="text-center text-2xl p-8">
              <span>Der Schichtplan wurde noch nicht freigegeben</span>
            </div>
          </div>
        </div>
      ) : (
        <>
          {!selectedMitarbeiter && (
            <div className="card bg-base-100 shadow-xl p-8 text-center">
              <p className="text-lg">
                Bitte wähle oben deinen Namen aus. Deine Auswahl wird in deinem
                Browser gespeichert.
              </p>
            </div>
          )}

          {selectedMitarbeiter && (
            <div className="flex flex-col gap-4">
              <div className="bg-base-100 rounded-xl shadow p-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold">
                  {selectedMitarbeiter.name}
                </h2>
                <div className="flex flex-row gap-2">
                  {selectedMitarbeiter.funk && <FunkIcon />}
                  {selectedMitarbeiter.extraschicht && <ExtraSchichtIcon />}
                </div>
                <div className="w-full flex flex-wrap gap-x-6 gap-y-1 text-sm">
                  <span>
                    <span className="font-semibold">Team:</span>{" "}
                    {selectedMitarbeiter.team || "-"}
                  </span>
                  <span>
                    <span className="font-semibold">Sprache:</span>{" "}
                    {selectedMitarbeiter.languages?.join(", ") || "-"}
                  </span>
                </div>
                <div
                  className="w-full h-1 rounded-lg"
                  style={{ backgroundColor: employeeTeam?.color || "#000000" }}
                ></div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
                <div className="xl:col-span-2 flex flex-col gap-4">
                  {currentActiveShift && (
                    <div className="bg-green-200 text-black p-3 rounded-xl text-lg">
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
                        className="bg-blue-200 text-black p-3 rounded-xl text-lg"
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

                  <div className="bg-base-100 rounded-xl shadow overflow-hidden">
                    <div className="px-3 py-2 border-b border-base-200">
                      <h2 className="font-bold">Meine Schichten</h2>
                    </div>
                    {zuweisungen.length > 0 ? (
                      <div className="divide-y divide-base-200">
                        {zuweisungenNachTag.map((gruppe) => (
                          <div key={gruppe.tag}>
                            <div className="px-3 py-1.5 bg-base-200 font-semibold text-xs uppercase tracking-wide">
                              {gruppe.tag}
                            </div>
                            {gruppe.zuweisungen.map((zuweisung) => {
                              const index = zuweisungen.indexOf(zuweisung);
                              const isActive = isCurrentTimeSlotActive(
                                zuweisung,
                                currentTime,
                              );
                              const isNext =
                                nextShiftData.found &&
                                !isActive &&
                                nextShiftData.minutes !== null &&
                                nextShiftData.minutes <= 60 &&
                                zuweisung.timeSlotKey ===
                                  nextShiftData.timeSlotKey;

                              return (
                                <div key={zuweisung.timeSlotKey}>
                                  <div
                                    className={`flex items-center justify-between gap-2 px-3 py-2 cursor-pointer hover:bg-base-200 ${
                                      isActive
                                        ? "bg-green-200 text-black hover:bg-green-300"
                                        : isNext
                                          ? "bg-blue-200 text-black hover:bg-blue-300"
                                          : ""
                                    }`}
                                    onClick={() => openModal(index)}
                                    title="Klicke um mehr anzuzeigen"
                                  >
                                    <div className="flex flex-col min-w-0">
                                      <span className="font-bold">
                                        {zuweisung.position?.position}
                                      </span>
                                      <span className="text-sm">
                                        {zuweisung.timeSlot.von} -{" "}
                                        {zuweisung.timeSlot.bis} Uhr
                                      </span>
                                      {zuweisung.position?.wegweiser && (
                                        <span className="text-sm text-base-content/70">
                                          <span className="font-semibold">
                                            Wo:{" "}
                                          </span>
                                          {renderDetailsWithLineBreaks(
                                            zuweisung.position?.wegweiser,
                                          )}
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex flex-row gap-1">
                                      {zuweisung.position?.sitzplatz && (
                                        <ChairIcon />
                                      )}
                                      {zuweisung.position?.funk && <FunkIcon />}
                                    </div>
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
                                              <span className="font-bold">
                                                Zeit:{" "}
                                              </span>
                                              {zuweisung.tag}:{" "}
                                              {zuweisung.timeSlot.von} -{" "}
                                              {zuweisung.timeSlot.bis} Uhr
                                            </p>
                                            <p>
                                              <span className="font-bold">
                                                Team:{" "}
                                              </span>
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
                                              {zuweisung.position?.funk && (
                                                <p className="flex gap-1">
                                                  <span className="font-semibold">
                                                    Funkposition:
                                                  </span>
                                                  <FunkIcon />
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
                                                      zuweisung.position
                                                        ?.details
                                                    }
                                                  />
                                                </div>
                                              )}
                                            {(() => {
                                              const positionTeam = teams.find(
                                                (t) =>
                                                  t.team ===
                                                  zuweisung.position?.team,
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
                                                    Wichtige Links (
                                                    {positionTeam.team}):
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
                        ))}
                      </div>
                    ) : (
                      <p className="p-4">Keine Schichten zugewiesen.</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-4">
                  <div className="bg-base-100 rounded-xl shadow overflow-hidden">
                    <div className="px-3 py-2 border-b border-base-200">
                      <h2 className="font-bold">Informationen</h2>
                    </div>
                    <div className="divide-y divide-base-200">
                      <div className="px-3 py-1.5 flex flex-wrap items-center justify-between gap-1">
                        <span className="font-semibold">Team</span>
                        <span>{selectedMitarbeiter.team || "-"}</span>
                      </div>
                      <div className="px-3 py-1.5 flex flex-wrap items-center justify-between gap-1">
                        <span className="font-semibold">Sprache</span>
                        <span>
                          {selectedMitarbeiter.languages?.join(", ") || "-"}
                        </span>
                      </div>
                      {employeeTeam && employeeTeam.links.length > 0 && (
                        <div className="px-3 py-1.5">
                          <span className="font-semibold">Wichtige Links</span>
                          <div className="flex flex-col gap-1 mt-1">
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
                        <div className="px-3 py-1.5">
                          <span className="font-semibold">Details</span>
                          <p className="mt-1">{selectedMitarbeiter.details}</p>
                        </div>
                      )}
                      <div className="px-3 py-1.5">
                        <span className="font-semibold">Verfügbare Zeiten</span>
                        {selectedMitarbeiter.verfuegbareSchichten?.length >
                        0 ? (
                          <div className="flex flex-col gap-1 mt-1">
                            {selectedMitarbeiter.verfuegbareSchichten.map(
                              (day) => (
                                <div
                                  key={day.tag}
                                  className="flex flex-wrap items-center"
                                >
                                  <span className="font-semibold mr-1">
                                    {day.tag}:
                                  </span>
                                  {day.timeSlots.map((ts, i) => (
                                    <span key={`${day.tag}-${i}`}>
                                      {ts.von} - {ts.bis}
                                      {i < day.timeSlots.length - 1 && ", "}
                                    </span>
                                  ))}
                                </div>
                              ),
                            )}
                          </div>
                        ) : (
                          <p className="text-sm opacity-60 mt-1">
                            Keine Zeiten hinterlegt.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <h2 className="font-bold mb-2">
                      Offene Schichten meines Teams
                    </h2>
                    <OffeneSchichtenKarten
                      positionenListe={positionenListe}
                      team={selectedMitarbeiter.team || ""}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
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
  );
}
