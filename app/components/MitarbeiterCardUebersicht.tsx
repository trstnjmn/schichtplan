import React, {
  useRef,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from "react";
import { Mitarbeiter, Position, TimeSlot, Teams } from "@/app/lib/types";
import {
  ChairIcon,
  ExtraSchichtIcon,
  FunkIcon,
  InfoIcon,
} from "@/app/components/Icons";
import { HeartIcon, HeartIconOutline } from "@/app/components/Icons";
import RichTextContent from "@/app/components/RichTextContent";
import { useData } from "@/app/lib/DataProvider";
import type {
  AssignmentsIndex,
  EmployeeAssignment,
} from "@/app/lib/assignmentsIndex";

import { WEEKDAYS_DATE_MAPPING as weekdays } from "@/app/lib/weekdays";
import { getDayName, isTimeSlotActive } from "@/app/lib/timeSlotActive";
import { useI18n } from "@/app/lib/i18n";
import { useDialogA11y } from "@/app/lib/useDialogA11y";

interface MitarbeiterCardUebersichtProps {
  mitarbeiter: Mitarbeiter;
  positionenListe: Position[];
  isFavorite: boolean;
  onToggleFavorite: (mitarbeiterId: string) => void;
  teams: Teams[];
  isAdmin?: boolean;
  /** Optional vom Parent geteilter Index; sonst wird lokal gebaut. */
  assignmentsIndex?: AssignmentsIndex;
  /** Nur Favoriten erhalten den laufenden Tick (für „nächste Schicht"). */
  currentTime?: Date;
  /** Vorab berechnete aktive Slots als `"key1|key2"` – stabil für React.memo. */
  activeTimeSlotKeys?: string;
}

const MitarbeiterCardUebersicht: React.FC<MitarbeiterCardUebersichtProps> = ({
  mitarbeiter,
  positionenListe,
  isFavorite,
  onToggleFavorite,
  teams,
  isAdmin = false,
  assignmentsIndex,
  currentTime,
  activeTimeSlotKeys = "",
}) => {
  const [openModalIndex, setOpenModalIndex] = useState<number | null>(null);
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);
  const { settings } = useData();
  const { t } = useI18n();

  const isTodayInRange = useMemo(() => {
    if (!settings?.startDate && !settings?.endDate) return true;
    const today = new Date();
    const todayStr = today.toISOString().slice(0, 10);
    if (settings.startDate && todayStr < settings.startDate) return false;
    if (settings.endDate && todayStr > settings.endDate) return false;
    return true;
  }, [settings?.startDate, settings?.endDate]);

  const activeSlots = useMemo(
    () => new Set(activeTimeSlotKeys.split("|").filter(Boolean)),
    [activeTimeSlotKeys],
  );

  const employeeTeam = teams.find((t) => t.team === mitarbeiter.team);

  const normalizedSchichten = useMemo(() => {
    const raw = mitarbeiter.verfuegbareSchichten;
    if (Array.isArray(raw)) return raw;
    return [];
  }, [mitarbeiter.verfuegbareSchichten]);

  const collectedZuweisungen = useMemo<EmployeeAssignment[]>(() => {
    // Mit geteiltem Index ist das ein Map-Lookup statt eines Scans über alle
    // Positionen und Assignments für jede einzelne Karte.
    const shared = assignmentsIndex?.get(mitarbeiter.mitarbeiterId || "");
    if (shared) return shared;

    const zuweisungen: EmployeeAssignment[] = [];
    positionenListe.forEach((pos) => {
      if (!pos.assignments) return;
      Object.entries(pos.assignments).forEach(
        ([timeSlotKey, assignedValue]) => {
          if (
            assignedValue &&
            typeof assignedValue === "object" &&
            "mitarbeiterId" in assignedValue &&
            assignedValue.mitarbeiterId === mitarbeiter.mitarbeiterId
          ) {
            const [dayTag, timeSlotIndexStr] = timeSlotKey.split("-");
            const dayDetails = pos.tags?.find((tag) => tag.tag === dayTag);
            const timeSlot =
              dayDetails?.timeSlots?.[parseInt(timeSlotIndexStr, 10)];
            if (timeSlot) {
              zuweisungen.push({
                tag: dayTag,
                position: pos,
                timeSlot,
                assignmentDetails: assignedValue,
                timeSlotKey,
              });
            }
          }
        },
      );
    });

    return zuweisungen.sort((a, b) => {
      const dayIndexA = weekdays.indexOf(a.tag);
      const dayIndexB = weekdays.indexOf(b.tag);
      if (dayIndexA !== dayIndexB) return dayIndexA - dayIndexB;
      return (a.timeSlot.von || "").localeCompare(b.timeSlot.von || "");
    });
  }, [mitarbeiter.mitarbeiterId, positionenListe, assignmentsIndex]);

  const getMinutesUntilNextShift = useCallback(
    (now: Date) => {
      let closestShiftTimeInMinutes: number | null = null;
      let foundNextShift = false;
      let nextPositionName: string | null = null;
      let nextTimeSlotKey: string | null = null;

      collectedZuweisungen.forEach((zuweisung) => {
        const dayIndex = weekdays.indexOf(zuweisung.tag);
        const todayIndex = weekdays.indexOf(getDayName(now));

        let daysUntilShift = dayIndex - todayIndex;
        if (daysUntilShift < 0) {
          daysUntilShift += 7;
        }

        if (daysUntilShift === 0) {
          const [shiftVonHours, shiftVonMinutes] = zuweisung.timeSlot.von
            .split(":")
            .map(Number);
          const shiftStart = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate(),
            shiftVonHours,
            shiftVonMinutes,
          );
          const timeUntilShift = shiftStart.getTime() - now.getTime();
          const minutesUntilShift = Math.floor(timeUntilShift / (1000 * 60));

          if (minutesUntilShift > 0) {
            if (
              closestShiftTimeInMinutes === null ||
              minutesUntilShift < closestShiftTimeInMinutes
            ) {
              closestShiftTimeInMinutes = minutesUntilShift;
              nextPositionName = zuweisung.position.position;
              nextTimeSlotKey = zuweisung.timeSlotKey;
              foundNextShift = true;
            }
          }
        } else if (daysUntilShift > 0) {
          const [shiftVonHours, shiftVonMinutes] = zuweisung.timeSlot.von
            .split(":")
            .map(Number);
          const shiftStart = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate() + daysUntilShift,
            shiftVonHours,
            shiftVonMinutes,
          );
          const timeUntilShift = shiftStart.getTime() - now.getTime();
          const minutesUntilShift = Math.floor(timeUntilShift / (1000 * 60));

          if (
            closestShiftTimeInMinutes === null ||
            minutesUntilShift < closestShiftTimeInMinutes
          ) {
            closestShiftTimeInMinutes = minutesUntilShift;
            nextPositionName = zuweisung.position.position;
            nextTimeSlotKey = zuweisung.timeSlotKey;
            foundNextShift = true;
          }
        }
      });
      return {
        minutes: closestShiftTimeInMinutes,
        found: foundNextShift,
        positionName: nextPositionName,
        timeSlotKey: nextTimeSlotKey,
      };
    },
    [collectedZuweisungen],
  );

  const openModal = (index: number) => {
    setOpenModalIndex(index);
  };

  const closeModal = () => {
    setOpenModalIndex(null);
  };

  const closeAllModals = useCallback(() => {
    setOpenModalIndex(null);
    setShowEmployeeModal(false);
  }, []);

  useDialogA11y(
    openModalIndex !== null || showEmployeeModal,
    modalRef,
    closeAllModals,
  );

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        modalRef.current &&
        !modalRef.current.contains(event.target as Node)
      ) {
        setOpenModalIndex(null);
        setShowEmployeeModal(false);
      }
    };

    if (openModalIndex !== null || showEmployeeModal) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [openModalIndex, showEmployeeModal]);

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

  const handleFavoriteClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onToggleFavorite(mitarbeiter.mitarbeiterId!);
    },
    [mitarbeiter.mitarbeiterId, onToggleFavorite],
  );

  const isCurrentTimeSlotActive = useCallback(
    (zuweisung: { tag: string; timeSlot: TimeSlot }, time: Date): boolean =>
      isTimeSlotActive(zuweisung.tag, zuweisung.timeSlot, time),
    [],
  );

  const nextShiftData = useMemo(
    () =>
      currentTime
        ? getMinutesUntilNextShift(currentTime)
        : {
            minutes: null,
            found: false,
            positionName: null,
            timeSlotKey: null,
          },
    [getMinutesUntilNextShift, currentTime],
  );
  const minutesUntilNextShift = isTodayInRange ? nextShiftData.minutes : null;
  const foundNextShift = isTodayInRange ? nextShiftData.found : false;
  const nextPositionName = isTodayInRange ? nextShiftData.positionName : null;
  const nextShiftTimeSlotKey = isTodayInRange
    ? nextShiftData.timeSlotKey
    : null;

  const currentActiveShift = useMemo(() => {
    if (!isTodayInRange || !currentTime) return null;
    return collectedZuweisungen.find((zuweisung) =>
      isCurrentTimeSlotActive(zuweisung, currentTime),
    );
  }, [
    collectedZuweisungen,
    currentTime,
    isCurrentTimeSlotActive,
    isTodayInRange,
  ]);

  return (
    <div className="card bg-base-100 shadow-xl p-4">
      <div className="card-header p-0">
        <div className="flex justify-between mb-2">
          <div className="flex flex-col">
            <div className="flex items-center gap-1">
              <h2 className="card-title">{mitarbeiter.name}</h2>
              <button
                className="btn btn-text p-2"
                aria-label="Mitarbeiter-Details anzeigen"
                title="Mitarbeiter-Details anzeigen"
                onClick={() => setShowEmployeeModal(true)}
              >
                <InfoIcon />
              </button>
            </div>
            <p>
              Team: {mitarbeiter.team} / {mitarbeiter.languages.join("; ")}
            </p>
          </div>
          <div className="card-actions flex justify-end align-items-center">
            <button
              onClick={handleFavoriteClick}
              className="btn btn-circle btn-md"
              aria-label={
                isFavorite
                  ? t("myShifts.removeFavorite")
                  : t("myShifts.addFavorite")
              }
            >
              {isFavorite ? <HeartIcon /> : <HeartIconOutline />}
            </button>
          </div>
        </div>
        <div
          className="w-full h-1 rounded-lg mb-4"
          style={{ backgroundColor: employeeTeam?.color || "#000000" }}
        ></div>
      </div>
      <div className="card-body p-0">
        {isFavorite && currentActiveShift && (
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
        {isFavorite &&
          foundNextShift &&
          minutesUntilNextShift !== null &&
          minutesUntilNextShift <= 60 && (
            <div
              className="bg-blue-200 text-black items-center p-2 rounded-lg text-xl mb-2"
              role="alert"
            >
              Deine nächste Schicht{" "}
              <span className="font-bold">{nextPositionName}</span> beginnt in{" "}
              <span className="font-bold">
                {minutesUntilNextShift} Minuten.
              </span>
            </div>
          )}

        <div className="grid grid-cols-1 md:grid-cols-2">
          {collectedZuweisungen.length > 0 ? (
            <div
              className={`flex flex-col gap-2 ${isFavorite ? "col-span-1" : "col-span-2"}`}
            >
              {collectedZuweisungen.map((zuweisung, index) => {
                const isActive = currentTime
                  ? isCurrentTimeSlotActive(zuweisung, currentTime)
                  : activeSlots.has(zuweisung.timeSlotKey);
                const isNext =
                  isFavorite &&
                  !isActive &&
                  foundNextShift &&
                  minutesUntilNextShift !== null &&
                  minutesUntilNextShift <= 60 &&
                  zuweisung.timeSlotKey === nextShiftTimeSlotKey;

                return (
                  <div key={index}>
                    <button
                      type="button"
                      className={`flex w-full flex-col gap-1 justify-between rounded-lg bg-base-200 p-2 text-left ${isActive ? "bg-green-200 text-black hover:bg-green-300" : isNext ? "bg-blue-200 text-black hover:bg-blue-300" : "hover:bg-base-300/10"}`}
                      onClick={() => openModal(index)}
                      aria-label={`${zuweisung.position?.position ?? ""} ${zuweisung.tag}: ${zuweisung.timeSlot.von} - ${zuweisung.timeSlot.bis} – Details anzeigen`}
                    >
                      <div className="flex flex-row">
                        <div className="flex gap-4">
                          <span className="font-bold">
                            {zuweisung.position?.position}
                          </span>
                          <span>
                            <span className="font-bold">{zuweisung.tag}: </span>{" "}
                            {zuweisung.timeSlot.von} - {zuweisung.timeSlot.bis}
                          </span>
                        </div>
                        <div className="flex flex-row gap-1 ml-auto">
                          {zuweisung.position?.sitzplatz && <ChairIcon />}
                          {zuweisung.position?.funk && <FunkIcon />}
                        </div>
                      </div>

                      {isFavorite && (
                        <div>
                          <span className="font-bold">Wo: </span>
                          {zuweisung.position?.wegweiser}
                        </div>
                      )}
                    </button>
                    {openModalIndex === index && (
                      <div
                        className="fixed inset-0 bg-base-300/60 flex items-center justify-center z-50 p-4"
                        aria-hidden="true"
                        onClick={closeModal}
                      >
                        <div
                          role="dialog"
                          aria-modal="true"
                          aria-labelledby="schicht-details-modal-title"
                          tabIndex={-1}
                          className="modal-content"
                          onClick={(e) => e.stopPropagation()}
                          ref={modalRef}
                        >
                          <div className="modal-header">
                            <h2
                              id="schicht-details-modal-title"
                              className="modal-title"
                            >
                              {zuweisung.position?.position}
                            </h2>
                            <button
                              type="button"
                              className="btn btn-text btn-circle btn-sm absolute end-3 top-3"
                              aria-label={t("common.close")}
                              data-overlay="#slide-up-animated-modal"
                              onClick={closeModal}
                            >
                              <span className="icon-[tabler--x] size-4"></span>
                            </button>
                          </div>
                          <div className="modal-body flex flex-col gap-2">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="flex flex-col justify-start gap-2">
                                {zuweisung.timeSlot.von && (
                                  <p>
                                    <span className="font-bold">Zeit: </span>
                                    {zuweisung.tag}: {zuweisung.timeSlot.von} -{" "}
                                    {zuweisung.timeSlot.bis} Uhr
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
                                {zuweisung.position?.wegweiser && (
                                  <div className="flex flex-col">
                                    <p className="font-semibold">Wegweiser:</p>
                                    <p>
                                      {renderDetailsWithLineBreaks(
                                        zuweisung.position?.wegweiser,
                                      )}
                                    </p>
                                  </div>
                                )}

                                <div>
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
                                      <div className="flex flex-col mt-4 md:mt-0">
                                        <p className="font-semibold">
                                          Wichtige Links ({positionTeam.team}):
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
                              <div></div>
                            </div>
                            {zuweisung.position?.details &&
                              zuweisung.position?.details !== "<p></p>" && (
                                <div className="flex flex-col">
                                  <p className="font-semibold">Hinweis:</p>
                                  <RichTextContent
                                    content={zuweisung.position?.details}
                                  />
                                </div>
                              )}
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
          <div>
            {isFavorite && employeeTeam && employeeTeam.links.length !== 0 && (
              <div className="flex flex-col ml-2">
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
          </div>
        </div>
      </div>

      {showEmployeeModal && (
        <div
          className="fixed inset-0 bg-base-300/60 flex items-center justify-center z-50 p-4"
          aria-hidden="true"
          onClick={() => setShowEmployeeModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="mitarbeiter-details-modal-title"
            tabIndex={-1}
            className="modal-content max-w-lg w-full"
            onClick={(e) => e.stopPropagation()}
            ref={modalRef}
          >
            <div className="modal-header">
              <h2 id="mitarbeiter-details-modal-title" className="modal-title">
                {mitarbeiter.name}
              </h2>
              <button
                type="button"
                className="btn btn-text btn-circle btn-sm absolute end-3 top-3"
                aria-label={t("common.close")}
                onClick={() => setShowEmployeeModal(false)}
              >
                <span className="icon-[tabler--x] size-4"></span>
              </button>
            </div>
            <div className="modal-body flex flex-col gap-1">
              <div
                className="w-full h-1 rounded-lg"
                style={{ backgroundColor: employeeTeam?.color || "#000000" }}
              ></div>
              <p className="flex items-center gap-1">
                <span className="font-bold">Team:</span>
                {mitarbeiter.team || "-"}
              </p>
              <p className="flex items-center gap-1">
                <span className="font-bold">Sprache: </span>
                {mitarbeiter.languages?.length > 0
                  ? mitarbeiter.languages.join(", ")
                  : "-"}
              </p>
              {mitarbeiter.funk && (
                <p className="flex items-center gap-1">
                  <span className="font-bold mr-1">Funk:</span>
                  <FunkIcon />
                </p>
              )}
              {mitarbeiter.extraschicht && isAdmin && (
                <p className="flex items-center gap-1">
                  <span className="font-bold mr-1">Extraschicht:</span>
                  <ExtraSchichtIcon />
                </p>
              )}

              {mitarbeiter.details && isAdmin && (
                <div>
                  <span className="font-bold">Details: </span>
                  <p className="mt-1">{mitarbeiter.details}</p>
                </div>
              )}

              <div
                className="w-full h-1 rounded-lg my-1"
                style={{ backgroundColor: employeeTeam?.color || "#000000" }}
              ></div>

              <div>
                <p className="font-bold text-lg">Verfügbare Zeiten:</p>
                <div className="flex flex-col gap-1 mt-1">
                  {normalizedSchichten.length > 0 ? (
                    normalizedSchichten.map((day) => (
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
                    ))
                  ) : (
                    <p className="text-sm opacity-60">
                      Keine Zeiten hinterlegt.
                    </p>
                  )}
                </div>
              </div>

              {collectedZuweisungen.length > 0 && (
                <>
                  <div
                    className="w-full h-1 rounded-lg my-1"
                    style={{
                      backgroundColor: employeeTeam?.color || "#000000",
                    }}
                  ></div>
                  <div>
                    <p className="font-bold text-lg">Zugewiesene Schichten:</p>
                    <div className="flex flex-col gap-1 mt-1">
                      {collectedZuweisungen.map((z, i) => (
                        <div key={i} className="flex items-center gap-1">
                          <span className="font-semibold">{z.tag}</span>
                          <span>
                            {z.timeSlot.von} - {z.timeSlot.bis}
                          </span>
                          <span className="opacity-80">
                            ({z.position.position})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="p-4 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowEmployeeModal(false)}
              >
                Schließen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default React.memo(MitarbeiterCardUebersicht);
