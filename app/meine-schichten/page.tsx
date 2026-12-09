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
import { useTenant } from "@/app/lib/TenantProvider";
import { useI18n } from "@/app/lib/i18n";
import { useDialogA11y } from "@/app/lib/useDialogA11y";
import { useTime } from "@/app/lib/useTime";
import OffeneSchichtenKarten from "@/app/components/OffeneSchichtenKarten";
import { getOffeneSchichten } from "@/app/lib/offeneSchichten";
import RichTextContent from "@/app/components/RichTextContent";
import { hasRichTextContent } from "@/app/lib/richText";
import MitarbeiterDropdown from "@/app/components/MitarbeiterDropdown";
import OnboardingHint from "@/app/components/OnboardingHint";
import MeineSchichtenBadges from "@/app/components/MeineSchichtenBadges";
import { FunkIcon } from "@/app/components/Icons";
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
  const {
    mitarbeiterListe,
    positionenListe,
    teams,
    settings,
    instanceInfo,
    dataLoaded,
  } = useData();
  const { t } = useI18n();
  const currentTime = useTime();
  const { isAdmin } = useTenant();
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

  // Die Card ist nur offen, wenn es tatsächlich offene Schichten gibt.
  const hasOpenTeamShifts = useMemo(
    () =>
      getOffeneSchichten(positionenListe, selectedMitarbeiter?.team || "")
        .length > 0,
    [positionenListe, selectedMitarbeiter?.team],
  );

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

  const mitarbeiterNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    mitarbeiterListe.forEach((m) => {
      if (m.mitarbeiterId) map[m.mitarbeiterId] = m.name;
    });
    return map;
  }, [mitarbeiterListe]);

  const parkausweisLimitMinutes = useMemo(() => {
    const limit = settings?.parkausweisLimit || "08:30";
    const [h, m] = limit.split(":").map(Number);
    return h * 60 + m;
  }, [settings?.parkausweisLimit]);

  const positionDaySlots = useMemo(() => {
    const map: Record<
      string,
      {
        timeSlotKey: string;
        von: string;
        bis: string;
        assigneeId: string | null;
      }[]
    > = {};
    positionenListe.forEach((pos) => {
      if (!pos.positionsId || !pos.tags) return;
      pos.tags.forEach((dayTag) => {
        const key = `${pos.positionsId}_${dayTag.tag}`;
        if (!map[key]) map[key] = [];
        dayTag.timeSlots.forEach((ts, idx) => {
          const tsKey = `${dayTag.tag}-${idx}`;
          const assignment = pos.assignments?.[tsKey];
          const mid =
            assignment &&
            typeof assignment === "object" &&
            "mitarbeiterId" in assignment
              ? (assignment.mitarbeiterId as string)
              : null;
          map[key].push({
            timeSlotKey: tsKey,
            von: ts.von || "",
            bis: ts.bis || "",
            assigneeId: mid,
          });
        });
      });
    });
    Object.values(map).forEach((slots) =>
      slots.sort((a, b) => a.von.localeCompare(b.von)),
    );
    return map;
  }, [positionenListe]);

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

  useDialogA11y(openModalIndex !== null, modalRef, closeModal);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        modalRef.current &&
        !modalRef.current.contains(event.target as Node)
      ) {
        setOpenModalIndex(null);
      }
    };
    if (openModalIndex !== null) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [openModalIndex]);

  if (!dataLoaded) {
    return (
      <div className="flex justify-center items-center h-screen">
        <span className="loading loading-spinner loading-lg text-primary"></span>
        <p className="ml-2">{t("common.loading")}</p>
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
      <h1 className="sr-only">{t("nav.myShifts")}</h1>
      {!settings?.active && !isAdmin ? (
        <div className="flex justify-center items-center">
          <div className="alert alert-warning shadow-lg max-w-lg">
            <div className="text-center text-2xl p-8">
              <span>{t("common.planNotReleased")}</span>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="mb-4 md:max-w-1/3">
            <MitarbeiterDropdown
              mitarbeiterListe={mitarbeiterListe}
              value={selectedMitarbeiterId}
              onChange={setSelectedMitarbeiterId}
            />
          </div>

          <OnboardingHint
            isAdmin={isAdmin}
            pageKey="meine-schichten"
            title={t("onboarding.myShiftsTitle")}
            hints={[
              t("onboarding.myShiftsHint1"),
              <>
                {t("onboarding.myShiftsHint2")}
                <span className="bg-green-200 rounded-lg text-black px-1">
                  {t("onboarding.myShiftsHint2Highlight")}
                </span>
                {t("onboarding.myShiftsHint2Suffix")}
              </>,
              <>
                {t("onboarding.myShiftsHint3")}
                <span className="bg-blue-200 rounded-lg text-black px-1">
                  {t("onboarding.myShiftsHint3Highlight")}
                </span>
                {t("onboarding.myShiftsHint3Suffix")}
              </>,
              t("onboarding.myShiftsHint4"),
              <>
                {t("onboarding.myShiftsHint5Prefix")}{" "}
                <span className="icon-[tabler--headset] size-5 align-middle text-success"></span>{" "}
                {t("onboarding.myShiftsHint5Middle")}
              </>,
              <>
                {t("onboarding.myShiftsHint6Prefix")}{" "}
                <span className="icon-[tabler--armchair] size-5 align-middle text-muted"></span>{" "}
                {t("onboarding.myShiftsHint6Middle")}
              </>,
              t("onboarding.myShiftsHint7"),
              t("onboarding.myShiftsHint8"),
            ]}
          />

          {!selectedMitarbeiter && (
            <div className="card bg-base-100 shadow-lg p-4 text-center">
              <p className="text-lg mb-4">{t("myShifts.welcome")}</p>
              <p className="text-lg mb-4">{t("myShifts.selectName")}</p>
              <p className="text-lg">{t("myShifts.selectionSaved")}</p>
            </div>
          )}

          {selectedMitarbeiter && (
            <div className="flex flex-col gap-4">
              <div className="card bg-base-100">
                <div className="card-header">
                  <h2 className="card-title">
                    {selectedMitarbeiter.name}
                    <div
                      className="w-full h-1 rounded-lg"
                      style={{
                        backgroundColor: employeeTeam?.color || "#000000",
                      }}
                    ></div>
                  </h2>
                </div>

                <div className="card-body flex flex-col gap-2">
                  <p>
                    <span className="font-semibold">{t("myShifts.team")}</span>{" "}
                    {selectedMitarbeiter.team || "-"}
                  </p>
                  <p>
                    <span className="font-semibold">
                      {t("myShifts.language")}
                    </span>{" "}
                    {selectedMitarbeiter.languages?.join(", ") || "-"}
                  </p>
                  {selectedMitarbeiter.funk && (
                    <p className="flex flex-row gap-2 items-center">
                      <span className="font-semibold">
                        {t("myShifts.funk")}
                      </span>{" "}
                      <FunkIcon />
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
                <div className="card xl:col-span-2">
                  <div className="card-header">
                    <h2 className="card-title">
                      {t("myShifts.myShiftsLabel")}
                    </h2>
                  </div>
                  <div className="card-body flex flex-col gap-4">
                    {currentActiveShift && (
                      <div className="card p-2 bg-green-200 text-black">
                        <p>
                          {t("myShifts.currentShift")}{" "}
                          <span className="font-semibold">
                            {currentActiveShift.position.position}
                          </span>{" "}
                          {t("myShifts.isNowFrom")}{" "}
                          <span className="font-semibold">
                            {currentActiveShift.timeSlot.von} -{" "}
                            {currentActiveShift.timeSlot.bis}
                          </span>{" "}
                          {t("myShifts.to")}
                        </p>
                      </div>
                    )}
                    {nextShiftData.found &&
                      nextShiftData.minutes !== null &&
                      nextShiftData.minutes <= 60 && (
                        <div
                          className="card p-2 bg-blue-200 text-black"
                          role="alert"
                        >
                          <p>
                            {t("myShifts.nextShift")}{" "}
                            <span className="font-semibold">
                              {nextShiftData.positionName}
                            </span>{" "}
                            {t("myShifts.startsIn")}{" "}
                            <span className="font-semibold">
                              {nextShiftData.minutes} {t("myShifts.minutes")}
                            </span>
                          </p>
                        </div>
                      )}
                    <div className="overflow-hidden">
                      {zuweisungen.length > 0 ? (
                        <div className="flex flex-col gap-4">
                          {zuweisungenNachTag.map((gruppe) => (
                            <div
                              key={gruppe.tag}
                              className="flex flex-col gap-4"
                            >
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

                                const posDayKey = zuweisung.position
                                  ?.positionsId
                                  ? `${zuweisung.position.positionsId}_${zuweisung.tag}`
                                  : null;
                                const allSlots = posDayKey
                                  ? positionDaySlots[posDayKey] || []
                                  : [];
                                const slotIdx = allSlots.findIndex(
                                  (s) =>
                                    s.timeSlotKey === zuweisung.timeSlotKey,
                                );
                                const isFirstOnPosition =
                                  slotIdx === 0 && allSlots.length > 0;
                                const isLastOnPosition =
                                  slotIdx === allSlots.length - 1 &&
                                  allSlots.length > 0;

                                // Erste/letzte Schicht bezieht sich auf die
                                // Schichten der Position an diesem Tag
                                const isFirstShiftOfDay = isFirstOnPosition;
                                const isLastShiftOfDay = isLastOnPosition;
                                const hasOpenEnd =
                                  zuweisung.position?.openEnd === true;
                                const prevSlot =
                                  slotIdx > 0 ? allSlots[slotIdx - 1] : null;
                                const nextSlot =
                                  slotIdx >= 0 && slotIdx < allSlots.length - 1
                                    ? allSlots[slotIdx + 1]
                                    : null;

                                const prevName = prevSlot?.assigneeId
                                  ? mitarbeiterNameMap[prevSlot.assigneeId] ||
                                    null
                                  : null;
                                const nextName = nextSlot?.assigneeId
                                  ? mitarbeiterNameMap[nextSlot.assigneeId] ||
                                    null
                                  : null;

                                const vonMinutes = (
                                  zuweisung.timeSlot.von || "00:00"
                                )
                                  .split(":")
                                  .reduce(
                                    (acc, v, i) =>
                                      i === 0
                                        ? acc + Number(v) * 60
                                        : acc + Number(v),
                                    0,
                                  );
                                const hasParkausweis =
                                  isFirstOnPosition &&
                                  vonMinutes <= parkausweisLimitMinutes;

                                return (
                                  <div
                                    key={zuweisung.timeSlotKey}
                                    className={`card  ${
                                      isActive
                                        ? "bg-green-200 text-black"
                                        : isNext
                                          ? "bg-blue-200 text-black"
                                          : "bg-base-200"
                                    }`}
                                  >
                                    <div>
                                      <div className="card-header flex items-center gap-2 w-full">
                                        <div>
                                          <p className="card-title text-xl font-semibold">
                                            {zuweisung.position?.position}
                                          </p>
                                          <p>
                                            <span className="text-lg font-semibold">
                                              {gruppe.tag}:{" "}
                                            </span>{" "}
                                            {zuweisung.timeSlot.von} -{" "}
                                            {zuweisung.timeSlot.bis}{" "}
                                            {t("myShifts.to")}
                                          </p>
                                        </div>

                                        <div className="flex flex-row gap-2 items-center ml-auto">
                                          {zuweisung.position?.sitzplatz && (
                                            <span
                                              className="icon-[tabler--armchair] size-8 text-muted"
                                              title={t("myShifts.longShift")}
                                            ></span>
                                          )}
                                          {zuweisung.position?.funk && (
                                            <span
                                              className="icon-[tabler--headset] size-8 text-success"
                                              title={t("filter.funk")}
                                            ></span>
                                          )}
                                        </div>
                                      </div>
                                      <div className="card-body flex flex-col gap-2">
                                        <MeineSchichtenBadges
                                          sitzplatz={
                                            zuweisung.position?.sitzplatz
                                          }
                                          funk={zuweisung.position?.funk}
                                          hasOpenEnd={hasOpenEnd}
                                          isFirstShiftOfDay={isFirstShiftOfDay}
                                          isLastShiftOfDay={isLastShiftOfDay}
                                          isLastOnPosition={isLastOnPosition}
                                          hasParkausweis={hasParkausweis}
                                        />
                                        <div className="flex flex-wrap gap-2.5 items-center">
                                          {prevSlot && (
                                            <span className="text-sm text-base-content/70">
                                              {prevName
                                                ? `${t("myShifts.before")} ${prevSlot.von}–${prevSlot.bis} (${prevName})`
                                                : `${t("myShifts.before")} ${prevSlot.von}–${prevSlot.bis}`}
                                            </span>
                                          )}
                                          {nextSlot && (
                                            <span className="text-sm text-base-content/70">
                                              {nextName
                                                ? `${t("myShifts.after")} ${nextSlot.von}–${nextSlot.bis} (${nextName})`
                                                : `${t("myShifts.after")} ${nextSlot.von}–${nextSlot.bis}`}
                                            </span>
                                          )}
                                        </div>
                                        <div className="card-actions">
                                          <button
                                            type="button"
                                            className="btn btn-secondary w-full"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              openModal(index);
                                            }}
                                          >
                                            {t("myShifts.details")}
                                          </button>
                                        </div>
                                      </div>
                                    </div>

                                    {openModalIndex === index && (
                                      <div
                                        className="fixed inset-0 bg-base-300/60 flex items-center justify-center z-50 p-4"
                                        aria-hidden="true"
                                        onClick={closeModal}
                                      >
                                        <div
                                          role="dialog"
                                          aria-modal="true"
                                          aria-labelledby="meine-schicht-modal-title"
                                          tabIndex={-1}
                                          className="modal-content"
                                          onClick={(e) => e.stopPropagation()}
                                          ref={modalRef}
                                        >
                                          <div className="modal-header">
                                            <div>
                                              <h2
                                                id="meine-schicht-modal-title"
                                                className="modal-title"
                                              >
                                                {zuweisung.position?.position}
                                              </h2>
                                              <p className="text-xl">
                                                <span className="font-semibold">
                                                  {zuweisung.tag}:{" "}
                                                </span>
                                                {zuweisung.timeSlot.von} -{" "}
                                                {zuweisung.timeSlot.bis}{" "}
                                                {t("myShifts.to")}
                                              </p>
                                            </div>

                                            <button
                                              type="button"
                                              className="btn btn-text btn-circle btn-sm absolute end-3 top-3"
                                              aria-label={t("common.close")}
                                              onClick={closeModal}
                                            >
                                              <span className="icon-[tabler--x] size-4"></span>
                                            </button>
                                          </div>
                                          <div className="modal-body flex flex-col gap-2">
                                            <div className="flex flex-col gap-2">
                                              <MeineSchichtenBadges
                                                sitzplatz={
                                                  zuweisung.position?.sitzplatz
                                                }
                                                funk={zuweisung.position?.funk}
                                                hasOpenEnd={hasOpenEnd}
                                                isFirstShiftOfDay={
                                                  isFirstShiftOfDay
                                                }
                                                isLastShiftOfDay={
                                                  isLastShiftOfDay
                                                }
                                                isLastOnPosition={
                                                  isLastOnPosition
                                                }
                                                hasParkausweis={hasParkausweis}
                                              />
                                              <p>
                                                <span className="font-semibold">
                                                  {t("myShifts.team")}{" "}
                                                </span>
                                                {zuweisung.position?.team ||
                                                  "-"}
                                              </p>
                                              {zuweisung.position?.language && (
                                                <p>
                                                  <span className="font-semibold">
                                                    {t(
                                                      "myShifts.language",
                                                    )}{" "}
                                                  </span>
                                                  {zuweisung.position?.language}
                                                </p>
                                              )}
                                              <div className="flex flex-row gap-2">
                                                {zuweisung.position?.funk && (
                                                  <p className="flex gap-2">
                                                    <span className="font-semibold">
                                                      {t(
                                                        "myShifts.funkPosition",
                                                      )}
                                                    </span>
                                                    <FunkIcon />
                                                  </p>
                                                )}
                                              </div>
                                              {zuweisung.position
                                                ?.wegweiser && (
                                                <p className="flex gap-2">
                                                  <span className="font-semibold">
                                                    {t("myShifts.where")}
                                                  </span>
                                                  {renderDetailsWithLineBreaks(
                                                    zuweisung.position
                                                      ?.wegweiser,
                                                  )}
                                                </p>
                                              )}
                                              {zuweisung.position?.details &&
                                                zuweisung.position?.details !==
                                                  "<p></p>" && (
                                                  <div className="flex flex-col">
                                                    <p className="font-semibold">
                                                      {t("myShifts.note")}
                                                    </p>
                                                    <RichTextContent
                                                      content={
                                                        zuweisung.position
                                                          ?.details
                                                      }
                                                    />
                                                  </div>
                                                )}
                                            </div>
                                          </div>
                                          <div className="p-4 flex justify-end gap-2 shrink-0">
                                            <button
                                              type="button"
                                              className="btn btn-ghost"
                                              onClick={closeModal}
                                            >
                                              {t("common.close")}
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
                        <p>{t("myShifts.noShiftsAssigned")}</p>
                      )}
                    </div>
                  </div>
                  <div></div>
                </div>

                <div className="flex flex-col gap-4">
                  <details
                    className="card bg-base-100 shadow-xl p-4 group"
                    open
                  >
                    <summary className="card-header p-0 cursor-pointer list-none flex items-center justify-between marker:hidden [&::-webkit-details-marker]:hidden">
                      <h2 className="card-title">{t("myShifts.teamInfo")}</h2>
                      <span className="transition-transform group-open:rotate-90 text-base-content/70 text-xl select-none">
                        ›
                      </span>
                    </summary>

                    <div className="card-body flex flex-col gap-2 p-0">
                      <div className="divider my-0"></div>
                      <p>
                        <span className="font-semibold">
                          {t("myShifts.team")}{" "}
                        </span>
                        <span>{selectedMitarbeiter.team || "-"}</span>
                      </p>
                      <p>
                        <span className="font-semibold">Sprachsektor: </span>
                        <span>
                          {selectedMitarbeiter.languages?.join(", ") || "-"}
                        </span>
                      </p>
                      {employeeTeam && employeeTeam.links.length > 0 && (
                        <div>
                          <span className="font-semibold">Links:</span>
                          <div className="flex flex-col gap-2 mt-1">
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
                      {employeeTeam &&
                        hasRichTextContent(employeeTeam.info) && (
                          <div>
                            <div className="divider my-0"></div>
                            <RichTextContent
                              content={employeeTeam.info || ""}
                            />
                          </div>
                        )}
                    </div>
                  </details>

                  <details
                    className="card bg-base-100 shadow-xl p-4 group"
                    open={hasOpenTeamShifts}
                  >
                    <summary className="card-header p-0 cursor-pointer list-none flex items-center justify-between marker:hidden [&::-webkit-details-marker]:hidden">
                      <h2 className="card-title">
                        {t("myShifts.openTeamShifts")}
                      </h2>
                      <span className="transition-transform group-open:rotate-90 text-base-content/70 text-xl select-none">
                        ›
                      </span>
                    </summary>
                    <div className="card-body p-0">
                      <div className="divider my-0"></div>
                      <p>
                        <span className="font-semibold">
                          {t("tooltip.info") + " "}
                        </span>
                        {t("myShifts.infoTakeOver")}
                      </p>
                      <OffeneSchichtenKarten
                        positionenListe={positionenListe}
                        team={selectedMitarbeiter.team || ""}
                      />
                    </div>
                  </details>

                  {(hasRichTextContent(instanceInfo) ||
                    (settings?.links?.length || 0) > 0) && (
                    <details
                      className="card bg-base-100 shadow-xl p-4 group"
                      open
                    >
                      <summary className="card-header p-0 cursor-pointer list-none flex items-center justify-between marker:hidden [&::-webkit-details-marker]:hidden">
                        <h2 className="card-title">
                          {t("myShifts.instanceInfo")}
                        </h2>
                        <span className="transition-transform group-open:rotate-90 text-base-content/70 text-xl select-none">
                          ›
                        </span>
                      </summary>
                      <div className="card-body p-0">
                        <div className="divider my-0"></div>
                        {hasRichTextContent(instanceInfo) && (
                          <RichTextContent content={instanceInfo} />
                        )}
                        {(settings?.links?.length || 0) > 0 && (
                          <div>
                            {hasRichTextContent(instanceInfo) && (
                              <div className="divider my-0"></div>
                            )}
                            <span className="font-semibold">
                              {t("myShifts.links")}
                            </span>
                            <div className="flex flex-col gap-2 mt-1">
                              {settings?.links?.map((link, index) => (
                                <a
                                  key={index}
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
                    </details>
                  )}

                  <details
                    className="card bg-base-100 shadow-xl p-4 group"
                    open
                  >
                    <summary className="card-header p-0 cursor-pointer list-none flex items-center justify-between marker:hidden [&::-webkit-details-marker]:hidden">
                      <h2 className="card-title">
                        {t("myShifts.availableTimes")}
                      </h2>
                      <span className="transition-transform group-open:rotate-90 text-base-content/70 text-xl select-none">
                        ›
                      </span>
                    </summary>

                    <div className="card-body flex flex-col gap-2 p-0">
                      <div className="divider my-0"></div>
                      {selectedMitarbeiter.verfuegbareSchichten?.length > 0 ? (
                        <div className="flex flex-col gap-1">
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
                          <p>
                            <span className="font-semibold">
                              {t("tooltip.info") + " "}
                            </span>
                            {t("myShifts.infoTimesWrong")}
                          </p>
                        </div>
                      ) : (
                        <p className="text-sm opacity-60 mt-1">
                          {t("myShifts.noTimesRecorded")}
                        </p>
                      )}
                    </div>
                  </details>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
