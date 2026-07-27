import React, {
  useRef,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from "react";
import {
  Mitarbeiter,
  Position,
  TimeSlot,
  AssignmentDetails,
  Teams,
} from "@/app/lib/types";
import {
  ChairIcon,
  ElderIcon,
  ExtraSchichtIcon,
  FunkIcon,
  InfoIcon,
  RaeumungspositionIcon,
} from "@/app/components/Icons";
import { HeartIcon, HeartIconOutline } from "@/app/components/Icons";
import RichTextContent from "@/app/components/RichTextContent";
import { useTime } from "@/app/lib/useTime";

import {
  WEEKDAYS_DATE_MAPPING as weekdays,
  GET_DAY_TO_INDEX,
} from "@/app/lib/weekdays";

interface MitarbeiterCardUebersichtProps {
  mitarbeiter: Mitarbeiter;
  positionenListe: Position[];
  isFavorite: boolean;
  onToggleFavorite: (mitarbeiterId: string) => void;
  teams: Teams[];
  isAdmin?: boolean;
}

const MitarbeiterCardUebersicht: React.FC<MitarbeiterCardUebersichtProps> = ({
  mitarbeiter,
  positionenListe,
  isFavorite,
  onToggleFavorite,
  teams,
  isAdmin = false,
}) => {
  const [openModalIndex, setOpenModalIndex] = useState<number | null>(null);
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);
  const currentTime = useTime();

  const getDayName = (date: Date): string => {
    const dayIndex = date.getDay();
    const mappedIndex = GET_DAY_TO_INDEX[dayIndex];
    return mappedIndex !== undefined ? weekdays[mappedIndex] : "";
  };

  const employeeTeam = teams.find((t) => t.team === mitarbeiter.team);

  const normalizedSchichten = useMemo(() => {
    const raw = mitarbeiter.verfuegbareSchichten;
    if (Array.isArray(raw)) return raw;
    return [];
  }, [mitarbeiter.verfuegbareSchichten]);

  const collectedZuweisungen = useMemo(() => {
    const zuweisungen: {
      tag: string;
      position: Position;
      timeSlot: TimeSlot;
      assignmentDetails: AssignmentDetails;
      timeSlotKey: string;
    }[] = [];

    positionenListe.forEach((pos) => {
      if (pos.assignments) {
        Object.entries(pos.assignments).forEach(
          ([timeSlotKey, assignedValue]) => {
            if (
              assignedValue &&
              typeof assignedValue === "object" &&
              "mitarbeiterId" in assignedValue &&
              assignedValue.mitarbeiterId === mitarbeiter.mitarbeiterId
            ) {
              const [dayTag, timeSlotIndexStr] = timeSlotKey.split("-");
              const timeSlotIndex = parseInt(timeSlotIndexStr, 10);

              const dayDetails = pos.tags?.find((tag) => tag.tag === dayTag);
              if (
                dayDetails &&
                dayDetails.timeSlots &&
                dayDetails.timeSlots[timeSlotIndex]
              ) {
                zuweisungen.push({
                  tag: dayTag,
                  position: pos,
                  timeSlot: dayDetails.timeSlots[timeSlotIndex],
                  assignmentDetails: assignedValue,
                  timeSlotKey: timeSlotKey,
                });
              }
            }
          },
        );
      }
    });

    zuweisungen.sort((a, b) => {
      const dayIndexA = weekdays.indexOf(a.tag);
      const dayIndexB = weekdays.indexOf(b.tag);
      if (dayIndexA !== dayIndexB) {
        return dayIndexA - dayIndexB;
      }
      const vonA = a.timeSlot.von || "";
      const vonB = b.timeSlot.von || "";
      return vonA.localeCompare(vonB);
    });

    return zuweisungen;
  }, [mitarbeiter.mitarbeiterId, positionenListe]);

  const getMinutesUntilNextShift = useCallback(() => {
    const now = new Date();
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
  }, [collectedZuweisungen]);

  const openModal = (index: number) => {
    setOpenModalIndex(index);
  };

  const closeModal = () => {
    setOpenModalIndex(null);
  };

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenModalIndex(null);
        setShowEmployeeModal(false);
      }
    };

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
      document.addEventListener("keydown", handleEscape);
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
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
    (zuweisung: { tag: string; timeSlot: TimeSlot }, time: Date): boolean => {
      const currentDayName = getDayName(time);

      if (zuweisung.tag !== currentDayName) {
        return false;
      }

      const currentHours = time.getHours();
      const currentMinutes = time.getMinutes();
      const currentTotalMinutes = currentHours * 60 + currentMinutes;

      const [shiftVonHours, shiftVonMinutes] = zuweisung.timeSlot.von
        .split(":")
        .map(Number);
      const [shiftBisHours, shiftBisMinutes] = zuweisung.timeSlot.bis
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
    [],
  );

  const nextShiftData = getMinutesUntilNextShift();
  const minutesUntilNextShift = nextShiftData.minutes;
  const foundNextShift = nextShiftData.found;
  const nextPositionName = nextShiftData.positionName;
  const nextShiftTimeSlotKey = nextShiftData.timeSlotKey;

  const currentActiveShift = useMemo(() => {
    return collectedZuweisungen.find((zuweisung) =>
      isCurrentTimeSlotActive(zuweisung, currentTime),
    );
  }, [collectedZuweisungen, currentTime, isCurrentTimeSlotActive]);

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
                isFavorite ? "Remove from favorites" : "Add to favorites"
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
                const isActive = isCurrentTimeSlotActive(
                  zuweisung,
                  currentTime,
                );
                const isNext =
                  isFavorite &&
                  !isActive &&
                  foundNextShift &&
                  minutesUntilNextShift !== null &&
                  minutesUntilNextShift <= 60 &&
                  zuweisung.timeSlotKey === nextShiftTimeSlotKey;

                return (
                  <div key={index}>
                    <div
                      className={`flex flex-col gap-1 justify-between bg-base-200 p-2 rounded-lg pointer ${isActive ? "bg-green-200 text-black hover:bg-green-300" : isNext ? "bg-blue-200 text-black hover:bg-blue-300" : "hover:bg-base-300/10"}`}
                      onClick={() => openModal(index)}
                      title="Klicke um mehr anzuzeigen"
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
                          {zuweisung.position?.raeumungsposition && (
                            <RaeumungspositionIcon />
                          )}
                          {zuweisung.position?.sitzplatz && <ChairIcon />}
                          {zuweisung.position?.funk && <FunkIcon />}
                          {zuweisung.position?.elder && <ElderIcon />}
                        </div>
                      </div>

                      {isFavorite && (
                        <div>
                          <span className="font-bold">Wo: </span>
                          {zuweisung.position?.wegweiser}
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
                              aria-label="Close"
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
                                {zuweisung.position?.raeumungsposition && (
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
          onClick={() => setShowEmployeeModal(false)}
        >
          <div
            className="modal-content max-w-lg w-full"
            onClick={(e) => e.stopPropagation()}
            ref={modalRef}
          >
            <div className="modal-header">
              <h1 className="modal-title">{mitarbeiter.name}</h1>
              <button
                type="button"
                className="btn btn-text btn-circle btn-sm absolute end-3 top-3"
                aria-label="Schließen"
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
              {mitarbeiter.raeumungsposition && (
                <p className="flex items-center gap-1">
                  <span className="font-bold mr-1">Räumung:</span>
                  <RaeumungspositionIcon />
                </p>
              )}
              {mitarbeiter.elder && isAdmin && (
                <p className="flex items-center gap-1">
                  <span className="font-bold mr-1">Ältester:</span>
                  <ElderIcon />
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
