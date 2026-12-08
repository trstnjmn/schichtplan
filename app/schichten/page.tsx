"use client";

import React, {
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { deleteDoc, updateDoc } from "firebase/firestore";
import { positionDoc } from "@/app/lib/firestorePaths";
import { useTenant } from "@/app/lib/TenantProvider";
import {
  Position,
  Mitarbeiter,
  AssignmentDetails,
  TimeSlot,
} from "@/app/lib/types";
import AddPosition from "@/app/components/AddPosition";
import FilterPanel from "@/app/components/FilterPanel";
import {
  ChairIcon,
  EditIcon,
  ClipboardIcon,
  TrashIcon,
  FunkIcon,
} from "@/app/components/Icons";
import { LanguagesIcon } from "@/app/components/Icons";
import RandomAssignmentButton from "@/app/components/RandomAssignmentButton";
import { useData } from "@/app/lib/DataProvider";
import { useTime } from "@/app/lib/useTime";
import PlanningGate from "@/app/components/PlanningGate";
import MitarbeiterTooltip from "@/app/components/MitarbeiterTooltip";
import ActivePeriodBadge from "@/app/components/ActivePeriodBadge";
import { useI18n } from "@/app/lib/i18n";

import {
  WEEKDAYS_DISPLAY as weekdays,
  GET_DAY_TO_INDEX,
} from "@/app/lib/weekdays";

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

// Vergleicht Zuweisungen ohne teures JSON.stringify über die gesamte Map.
const assignmentsEqual = (
  a: Record<string, Record<string, AssignmentDetails>>,
  b: Record<string, Record<string, AssignmentDetails>>,
): boolean => {
  const aPositions = Object.keys(a);
  const bPositions = Object.keys(b);
  if (aPositions.length !== bPositions.length) return false;
  for (const positionId of aPositions) {
    const aSlots = a[positionId];
    const bSlots = b[positionId];
    if (!bSlots) return false;
    const aKeys = Object.keys(aSlots);
    const bKeys = Object.keys(bSlots);
    if (aKeys.length !== bKeys.length) return false;
    for (const key of aKeys) {
      const da = aSlots[key];
      const db = bSlots[key];
      if (
        !db ||
        da.mitarbeiterId !== db.mitarbeiterId ||
        Boolean(da.parkausweisAbgegeben) !== Boolean(db.parkausweisAbgegeben) ||
        Boolean(da.parkausweisErhalten) !== Boolean(db.parkausweisErhalten)
      ) {
        return false;
      }
    }
  }
  return true;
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
  const { tenantId, isHauptordner } = useTenant();
  const { t } = useI18n();
  const currentTime = useTime();
  const [positionen, setPositionen] = useState<Position[]>([]);
  const [assignments, setAssignments] = useState<
    Record<string, Record<string, AssignmentDetails>>
  >({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [positionToEdit, setPositionToEdit] = useState<Position | null>(null);
  const [filter, setFilter] = useState<string>("");
  const [filterMitarbeiter, setFilterMitarbeiter] = useState<string>("");
  const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>("");
  const [filterFunkPositionen, setFilterFunkPositionen] = useState(false);
  const [filterElderPositionen, setFilterElderPositionen] = useState(false);
  const [filterSitzplatzPositionen, setFilterSitzplatzPositionen] =
    useState(false);
  const [filterOffeneSchichten, setFilterOffeneSchichten] = useState(false);
  const [languageFilter, setLanguageFilter] = useState<string>("");
  const [dayFilter, setDayFilter] = useState<string>("");
  const scrollContainerRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [showNowButton, setShowNowButton] = useState(false);
  const [activeInfoMitarbeiter, setActiveInfoMitarbeiter] = useState<{
    mitarbeiter: Mitarbeiter;
    rect: DOMRect;
  } | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLongPressRef = useRef(false);
  const [slotSearch, setSlotSearch] = useState("");
  const [zoomLevel, setZoomLevel] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("schichtenZoomLevel");
      if (saved) {
        const parsed = parseFloat(saved);
        if (!isNaN(parsed) && parsed >= 0.5 && parsed <= 3) return parsed;
      }
    }
    return 1;
  });
  const isPanningRef = useRef(false);
  const panStartXRef = useRef(0);
  const panScrollLeftRef = useRef(0);
  const panContainerRef = useRef<HTMLDivElement | null>(null);
  const [isMobile, setIsMobile] = useState(false);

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
    setFilterMitarbeiter("");
    setTeamFilterPositionen("");
    setFilterFunkPositionen(false);
    setFilterElderPositionen(false);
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
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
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
    setAssignments((prev) =>
      assignmentsEqual(prev, initialAssignments) ? prev : initialAssignments,
    );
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

  const mitarbeiterNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    mitarbeiterListe.forEach((m) => {
      if (m.mitarbeiterId) map[m.mitarbeiterId] = m.name;
    });
    return map;
  }, [mitarbeiterListe]);

  const filteredPositionen = useMemo(() => {
    const searchTerm = filter.toLowerCase();
    const mitarbeiterSearchTerm = filterMitarbeiter.toLowerCase();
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
        const elderMatch = filterElderPositionen ? pos.elder : true;
        const sitzplatzMatch = filterSitzplatzPositionen ? pos.sitzplatz : true;
        const languageMatch =
          !languageFilter ||
          (languageFilter === "Keine Sprache"
            ? !pos.language
            : pos.language === languageFilter);

        let mitarbeiterMatch = true;
        if (filterMitarbeiter && pos.positionsId) {
          const assignedIds = Object.values(assignments[pos.positionsId] || {})
            .map((d) => d?.mitarbeiterId)
            .filter(Boolean) as string[];
          mitarbeiterMatch = assignedIds.some(
            (id) =>
              mitarbeiterNameMap[id]
                ?.toLowerCase()
                .includes(mitarbeiterSearchTerm) || false,
          );
        }

        let offeneSchichtenMatch = true;
        if (filterOffeneSchichten && pos.positionsId) {
          const totalTimeSlots =
            pos.tags
              ?.filter((tag) => activeDaysSet.has(tag.tag))
              .reduce((sum, tag) => sum + (tag.timeSlots?.length || 0), 0) || 0;
          const assignedCount = Object.entries(
            assignments[pos.positionsId] || {},
          ).filter(([key, d]) => {
            if (!d?.mitarbeiterId) return false;
            const day = key.split("-")[0];
            return activeDaysSet.has(day);
          }).length;
          offeneSchichtenMatch = assignedCount < totalTimeSlots;
        }

        return (
          textMatch &&
          mitarbeiterMatch &&
          teamMatch &&
          funkMatch &&
          elderMatch &&
          sitzplatzMatch &&
          languageMatch &&
          offeneSchichtenMatch
        );
      })
      .sort(
        (a, b) =>
          (a.team || "").localeCompare(b.team || "") ||
          (a.position || "").localeCompare(b.position || ""),
      );
  }, [
    positionen,
    filter,
    filterMitarbeiter,
    mitarbeiterNameMap,
    teamFilterPositionen,
    filterFunkPositionen,
    filterElderPositionen,
    filterSitzplatzPositionen,
    languageFilter,
    filterOffeneSchichten,
    assignments,
    activeDaysSet,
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

  // Vorberechnete Indizes: Die Verfügbarkeitsprüfung war zuvor eine verschachtelte
  // Schleife über Mitarbeiter × Positionen × Assignments und lief bei jedem
  // Tastendruck im Popover erneut. Jetzt genügen Map-Lookups.
  const availabilityIndex = useMemo(() => {
    const positionSlots = new Map<string, Map<string, TimeSlot[]>>();
    positionen.forEach((pos) => {
      if (!pos.positionsId) return;
      const byDay = new Map<string, TimeSlot[]>();
      pos.tags?.forEach((tag) => {
        if (tag.timeSlots?.length) byDay.set(tag.tag, tag.timeSlots);
      });
      positionSlots.set(pos.positionsId, byDay);
    });

    const availabilityByEmployee = new Map<
      string,
      Map<string, { start: number; end: number }[]>
    >();
    mitarbeiterListe.forEach((m) => {
      if (!m.mitarbeiterId) return;
      const byDay = new Map<string, { start: number; end: number }[]>();
      m.verfuegbareSchichten?.forEach((v) => {
        if (!v.tag) return;
        byDay.set(
          v.tag,
          (v.timeSlots || []).map((ts) => ({
            start: parseTime(ts.von),
            end: parseTime(ts.bis),
          })),
        );
      });
      availabilityByEmployee.set(m.mitarbeiterId, byDay);
    });

    const assignedSlots = new Map<
      string,
      { positionId: string; day: string; start: number; end: number }[]
    >();
    positionen.forEach((pos) => {
      if (!pos.positionsId) return;
      const byDay = positionSlots.get(pos.positionsId);
      const currentAssignments =
        assignments[pos.positionsId] || pos.assignments || {};
      Object.entries(currentAssignments).forEach(([key, details]) => {
        if (!details?.mitarbeiterId) return;
        const [day, indexStr] = key.split("-");
        const slot = byDay?.get(day)?.[parseInt(indexStr, 10)];
        if (!slot) return;
        const list = assignedSlots.get(details.mitarbeiterId) || [];
        list.push({
          positionId: pos.positionsId!,
          day,
          start: parseTime(slot.von),
          end: parseTime(slot.bis),
        });
        assignedSlots.set(details.mitarbeiterId, list);
      });
    });

    return { availabilityByEmployee, assignedSlots };
  }, [positionen, assignments, mitarbeiterListe]);

  // Cache pro Slot: Filter-, Such- und Minuten-Tick-Render greifen auf das
  // bereits berechnete Ergebnis zurück.
  const availabilityCacheRef = useRef<{
    index: typeof availabilityIndex;
    map: Map<string, AvailableMitarbeiterEntry[]>;
  } | null>(null);
  if (
    !availabilityCacheRef.current ||
    availabilityCacheRef.current.index !== availabilityIndex
  ) {
    availabilityCacheRef.current = {
      index: availabilityIndex,
      map: new Map<string, AvailableMitarbeiterEntry[]>(),
    };
  }
  const availabilityCache = availabilityCacheRef.current.map;

  const computeAvailableMitarbeiter = useCallback(
    (
      position: Position,
      currentDay: string,
      ts: TimeSlot,
    ): AvailableMitarbeiterEntry[] => {
      if (!position.tags || !position.positionsId) return [];
      const cacheKey = `${position.positionsId}|${currentDay}|${ts.von}-${ts.bis}`;
      const cached = availabilityCache.get(cacheKey);
      if (cached) return cached;

      const start = parseTime(ts.von);
      const end = parseTime(ts.bis);
      const result: AvailableMitarbeiterEntry[] = [];

      mitarbeiterListe.forEach((mitarbeiter) => {
        if (!mitarbeiter.mitarbeiterId) return;
        if (position.team && mitarbeiter.team !== position.team) return;
        if (position.funk && !mitarbeiter.funk) return;

        const availability = availabilityIndex.availabilityByEmployee
          .get(mitarbeiter.mitarbeiterId)
          ?.get(currentDay);
        if (
          !availability?.some((slot) => slot.start <= start && end <= slot.end)
        ) {
          return;
        }

        let hasOverlap = false;
        let assignedShiftsCount = 0;
        availabilityIndex.assignedSlots
          .get(mitarbeiter.mitarbeiterId)
          ?.forEach((assigned) => {
            if (assigned.day !== currentDay) return;
            assignedShiftsCount++;
            if (
              assigned.positionId !== position.positionsId &&
              assigned.end > start &&
              assigned.start < end
            ) {
              hasOverlap = true;
            }
          });
        if (hasOverlap) return;

        result.push({
          mitarbeiter,
          languageMismatch: Boolean(
            position.language &&
            !mitarbeiter.languages?.includes(position.language),
          ),
          assignedShiftsCount,
        });
      });

      availabilityCache.set(cacheKey, result);
      return result;
    },
    [mitarbeiterListe, availabilityIndex, availabilityCache],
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

  const scrollToNow = useCallback(() => {
    if (!dayFilter) {
      setDayFilter(currentDayName);
      return;
    }
    const container = dayFilter
      ? scrollContainerRefs.current.get(dayFilter)
      : scrollContainerRefs.current.get(currentDayName);
    if (!container || nowPct < 0 || nowPct > 100) return;
    const scrollTarget =
      (nowPct / 100) * container.scrollWidth - container.clientWidth / 2;
    container.scrollTo({ left: Math.max(0, scrollTarget), behavior: "smooth" });
  }, [nowPct, dayFilter, currentDayName]);

  const timelineMinWidth = isMobile ? 48 : 72;

  useEffect(() => {
    localStorage.setItem("schichtenZoomLevel", String(zoomLevel));
  }, [zoomLevel]);

  useEffect(() => {
    const container = dayFilter
      ? scrollContainerRefs.current.get(dayFilter)
      : scrollContainerRefs.current.get(currentDayName);
    if (!container || nowPct < 0 || nowPct > 100) return;
    const timer = setTimeout(() => {
      const scrollTarget =
        (nowPct / 100) * container.scrollWidth - container.clientWidth / 2;
      container.scrollLeft = Math.max(0, scrollTarget);
    }, 200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataLoaded, dayFilter]);

  useEffect(() => {
    const container = dayFilter
      ? scrollContainerRefs.current.get(dayFilter)
      : scrollContainerRefs.current.get(currentDayName);
    if (!container) return;
    const handleScroll = () => {
      const nowMarkerPos = (nowPct / 100) * container.scrollWidth;
      const viewCenter = container.scrollLeft + container.clientWidth / 2;
      setShowNowButton(
        Math.abs(nowMarkerPos - viewCenter) > container.clientWidth / 3,
      );
    };
    container.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => container.removeEventListener("scroll", handleScroll);
  }, [nowPct, filteredPositionen, dayFilter, currentDayName]);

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
          handleOpenAlertModal(t("common.positionOrEmployeeNotFound"));
          return;
        }

        const [day] = timeSlotKey.split("-");
        const tsIndex = parseInt(timeSlotKey.split("-")[1]);
        const ts = position.tags?.find((t) => t.tag === day)?.timeSlots?.[
          tsIndex
        ];

        if (!ts) {
          handleOpenAlertModal(t("planning.timeslotNotExist"));
          return;
        }

        const matchesCriteria =
          (!position.team || mitarbeiter.team === position.team) &&
          (!position.funk || mitarbeiter.funk);

        if (!matchesCriteria) {
          handleOpenAlertModal(
            t("planning.employeeDoesNotMeetCriteria", {
              name: mitarbeiter.name,
            }),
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
            t("planning.noAvailability", {
              name: mitarbeiter.name,
              day,
              start: ts.von,
              end: ts.bis,
            }),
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
      if (!tenantId) return;
      const positionDocRef = positionDoc(tenantId, positionsId);
      await updateDoc(positionDocRef, {
        assignments: newAssignmentsForPosition,
      });
    } catch (error) {
      console.error("Fehler beim Speichern der Zuweisung:", error);
      handleOpenAlertModal(t("planning.saveError"));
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
      t("position.deleteConfirm", { name: positionToDelete.position }),
    );
    if (confirmDelete && positionToDelete.positionsId && tenantId) {
      try {
        const positionDocRef = positionDoc(
          tenantId,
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
        handleOpenAlertModal(t("planning.deletePositionError"));
      }
    }
  };

  const handlePositionUpdated = (updatedPosition: Position) => {
    if (!tenantId) return;
    // Berechnung und Side Effects außerhalb des State-Updaters: React kann
    // Updater in StrictMode/Concurrent mehrfach aufrufen.
    const oldPosition = positionen.find(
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
                positionen.forEach((p) => {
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
                          const otherTsIndex = parseInt(otherKey.split("-")[1]);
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

            const positionDocRef = positionDoc(
              tenantId,
              updatedPosition.positionsId,
            );
            updateDoc(positionDocRef, {
              assignments: updatedAssignments,
            }).catch(console.error);

            setAssignments((prevAssignments) => ({
              ...prevAssignments,
              [updatedPosition.positionsId!]: updatedAssignments,
            }));

            handleOpenAlertModal(
              t("planning.assignmentsRemoved", {
                names: uniqueRemoved.join("\n- "),
              }),
            );
          }
        }
      }
    }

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

  useEffect(() => {
    if (!activeInfoMitarbeiter) return;
    const closeInfo = () => setActiveInfoMitarbeiter(null);
    document.addEventListener("touchend", closeInfo);
    document.addEventListener("touchcancel", closeInfo);
    document.addEventListener("touchmove", closeInfo);
    return () => {
      document.removeEventListener("touchend", closeInfo);
      document.removeEventListener("touchcancel", closeInfo);
      document.removeEventListener("touchmove", closeInfo);
    };
  }, [activeInfoMitarbeiter]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isPanningRef.current || !panContainerRef.current) return;
      e.preventDefault();
      const dx = e.clientX - panStartXRef.current;
      panContainerRef.current.scrollLeft = panScrollLeftRef.current - dx;
    };
    const stopPanning = () => {
      isPanningRef.current = false;
      panContainerRef.current = null;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", stopPanning);
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", stopPanning);
    };
  }, []);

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
    setSlotSearch("");
    setActiveInfoMitarbeiter(null);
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
        <p className="ml-2">{t("common.loading")}</p>
      </div>
    );
  }

  return (
    <PlanningGate>
      <div className="p-4 bg-base-200">
        <FilterPanel
          storageKey="filterPanel:schichten"
          onClearFilters={handleClearFilters}
          positionSearch={{ value: filter, onChange: setFilter }}
          mitarbeiterSearch={{
            value: filterMitarbeiter,
            onChange: setFilterMitarbeiter,
          }}
          team={{
            value: teamFilterPositionen,
            onChange: setTeamFilterPositionen,
            showUnassigned: true,
          }}
          language={{
            value: languageFilter,
            onChange: setLanguageFilter,
            showUnassigned: true,
          }}
          day={{ value: dayFilter, onChange: setDayFilter, days: displayDays }}
          checkboxes={[
            {
              label: t("filter.funk"),
              checked: filterFunkPositionen,
              onChange: setFilterFunkPositionen,
              checkboxClassName: "switch-success",
            },
            {
              label: t("filter.elder"),
              checked: filterElderPositionen,
              onChange: setFilterElderPositionen,
              checkboxClassName: "switch-primary",
            },
            {
              label: t("filter.longShift"),
              checked: filterSitzplatzPositionen,
              onChange: setFilterSitzplatzPositionen,
              checkboxClassName: "switch-secondary",
            },
            {
              label: t("filter.openShifts"),
              checked: filterOffeneSchichten,
              onChange: setFilterOffeneSchichten,
              checkboxClassName: "switch-error",
            },
          ]}
        />

        <ActivePeriodBadge />

        {teamsWithItems.length > 0 && (
          <div className="flex flex-wrap gap-3 py-2 sticky top-16 z-20 bg-base-200/95 backdrop-blur-sm print-hide">
            {!isHauptordner && (
              <button className="btn btn-primary" onClick={handleOpenModal}>
                {t("position.newPosition")}
              </button>
            )}
            <RandomAssignmentButton
              positionen={positionen}
              mitarbeiterListe={mitarbeiterListe}
              assignments={assignments}
              setAssignmentsAction={setAssignments}
              handleOpenAlertModalAction={handleOpenAlertModal}
              languageFilter={languageFilter}
            />
            {teamsWithItems.map((team) => (
              <button
                key={team}
                className={`flex items-center gap-1 cursor-pointer bg-transparent border-none ${
                  teamFilterPositionen === team
                    ? "opacity-100 font-bold"
                    : "opacity-70 hover:opacity-100"
                }`}
                onClick={() =>
                  setTeamFilterPositionen((prev) => (prev === team ? "" : team))
                }
              >
                <span
                  className={`w-3 h-3 rounded-full inline-block ${
                    teamFilterPositionen === team
                      ? "ring-2 ring-offset-1 ring-base-content/50"
                      : ""
                  }`}
                  style={{ backgroundColor: teamColorMap[team] }}
                ></span>
                {team}
              </button>
            ))}
            <button
              className={`flex items-center gap-1 cursor-pointer bg-transparent border-none ${
                filterOffeneSchichten
                  ? "opacity-100 font-bold"
                  : "opacity-70 hover:opacity-100"
              }`}
              onClick={() => setFilterOffeneSchichten((prev) => !prev)}
            >
              <span className="w-3 h-3 rounded-full inline-block border border-dashed border-error bg-error/10"></span>
              {t("common.open")}
            </button>
            <div className="flex items-center gap-1 ml-auto">
              {showNowButton && (
                <button
                  onClick={scrollToNow}
                  className="btn btn-primary btn-sm gap-1"
                >
                  <span className="icon-[tabler--clock] size-4" />
                  {t("planning.now")}
                </button>
              )}
              <button
                onClick={() => setZoomLevel((p) => Math.max(p - 0.25, 0.5))}
                className="btn btn-circle btn-sm btn-outline bg-base-100"
                title={t("planning.zoomOut")}
              >
                <span className="icon-[tabler--minus] size-4" />
              </button>
              <button
                onClick={() => setZoomLevel((p) => Math.min(p + 0.25, 3))}
                className="btn btn-circle btn-sm btn-outline bg-base-100"
                title={t("planning.zoomIn")}
              >
                <span className="icon-[tabler--plus] size-4" />
              </button>
            </div>
          </div>
        )}

        {filteredPositionen.length > 0 ? (
          <div className="max-w-full overflow-hidden">
            {visibleDays.map((day) => {
              const positionsWithSlots = filteredPositionen.filter((position) =>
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
                          {t("common.today")}
                        </span>
                      )}
                    </h3>
                    <span className="badge badge-neutral">
                      {slotCount}{" "}
                      {slotCount === 1
                        ? t("shift.singular")
                        : t("shift.plural")}
                    </span>
                  </div>
                  <div
                    ref={(el) => {
                      if (el) scrollContainerRefs.current.set(day, el);
                      else scrollContainerRefs.current.delete(day);
                    }}
                    className="table-x-scroll print:overflow-visible relative max-w-full"
                    onMouseDown={(e) => {
                      if (e.button !== 1) return;
                      e.preventDefault();
                      isPanningRef.current = true;
                      panContainerRef.current = e.currentTarget;
                      panStartXRef.current = e.clientX;
                      panScrollLeftRef.current = e.currentTarget.scrollLeft;
                      document.body.style.cursor = "grabbing";
                      document.body.style.userSelect = "none";
                    }}
                    onAuxClick={(e) => {
                      if (e.button === 1) e.preventDefault();
                    }}
                  >
                    <div
                      className="print:min-w-0"
                      style={{
                        minWidth: `${timelineMinWidth * zoomLevel}rem`,
                      }}
                    >
                      <div className="flex items-stretch">
                        <div className="w-28 md:w-40 shrink-0 sticky left-0 z-10 bg-base-100 border-r border-base-300"></div>
                        <div className="relative flex-1 h-7 border-b border-base-300">
                          {hourTicks.map((tick) => (
                            <div
                              key={tick}
                              className="absolute bottom-0 -translate-x-1/2 flex flex-col items-center"
                              style={{
                                left: `${((tick - range.startMin) / totalMin) * 100}%`,
                              }}
                            >
                              <span className="text-base-content/60 leading-none mb-0.5 whitespace-nowrap">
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
                            <div className="w-36 md:w-50 shrink-0 sticky left-0 z-10 bg-base-100 pr-2 py-1 flex flex-col justify-center overflow-hidden border-r border-base-300">
                              <span className="flex items-center gap-0.5">
                                <div className="flex flex-row flex-1 gap-1">
                                  <span
                                    className="text-lg font-bold"
                                    title={position.position}
                                  >
                                    {position.position}
                                  </span>
                                  {(position.funk || position.sitzplatz) && (
                                    <span className="flex items-center">
                                      {position.funk && <FunkIcon />}
                                      {position.sitzplatz && <ChairIcon />}
                                    </span>
                                  )}
                                </div>

                                {!isHauptordner && (
                                  <>
                                    <button
                                      className="btn btn-text p-0"
                                      title={t("position.edit")}
                                      onClick={() =>
                                        handleEditPosition(position)
                                      }
                                    >
                                      <EditIcon />
                                    </button>
                                    <button
                                      className="btn btn-text p-0"
                                      title={t("position.copy")}
                                      onClick={() =>
                                        handleCopyPosition(position)
                                      }
                                    >
                                      <ClipboardIcon />
                                    </button>
                                    <button
                                      className="btn btn-text btn-error p-0"
                                      title={t("position.delete")}
                                      onClick={() =>
                                        handleDeletePosition(position)
                                      }
                                    >
                                      <TrashIcon />
                                    </button>
                                  </>
                                )}
                              </span>
                              {(position.team || position.language) && (
                                <span
                                  className="leading-tight truncate opacity-70"
                                  title={[
                                    position.team &&
                                      `${t("position.team")}: ${position.team}`,
                                    position.language &&
                                      `${t("position.language")}: ${position.language}`,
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
                                    title={t("planning.currentTime")}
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
                                          ? "border-dashed border-2"
                                          : "border-solid"
                                      } ${
                                        hatDoppelschicht
                                          ? "ring-4 ring-warning"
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
                                        className={`font-semibold truncate leading-tight flex-1 ${
                                          unassigned ? "text-error" : ""
                                        }`}
                                      >
                                        {unassigned
                                          ? t("common.open")
                                          : assignedName || "?"}
                                      </span>
                                      <span className="opacity-70 truncate leading-tight">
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
                ? t("planning.noPositions")
                : t("planning.noMatchingPositions")}
            </p>
          </div>
        )}

        {isModalOpen && !isHauptordner && (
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
              <h3 className="font-bold text-lg mb-4">{t("common.notice")}</h3>
              <p className="mb-4">{alertMessage}</p>
              <div className="modal-action justify-end">
                <button
                  className="btn btn-primary"
                  onClick={handleCloseAlertModal}
                >
                  {t("common.close")}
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
            const filtered = slotSearch
              ? available.filter((e) =>
                  e.mitarbeiter.name
                    .toLowerCase()
                    .includes(slotSearch.toLowerCase()),
                )
              : available;
            const current =
              assignments[positionsId]?.[timeSlotKey]?.mitarbeiterId || "none";
            return (
              <div
                ref={popoverRef}
                className={`fixed z-[100] w-100 max-h-80 overflow-y-auto bg-base-100 border border-base-300 rounded-lg shadow-xl ${
                  isMobile
                    ? "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 max-w-[90vw]"
                    : ""
                }`}
                style={
                  isMobile
                    ? undefined
                    : { left: popoverPos.x, top: popoverPos.y }
                }
              >
                <div className="px-3 py-2 font-semibold border-b border-base-200 sticky top-0 bg-base-100 z-10">
                  {position.position} · {day} · {ts.von}-{ts.bis}
                </div>
                <div className="px-2 py-1.5 border-b border-base-200 sticky top-8 bg-base-100 z-10">
                  <input
                    type="text"
                    className="input input-bordered w-full"
                    placeholder={t("planning.employeeSearch")}
                    value={slotSearch}
                    onChange={(e) => setSlotSearch(e.target.value)}
                    autoFocus
                    onKeyDown={(e) => e.stopPropagation()}
                  />
                </div>
                <div
                  className={`px-3 py-1.5 hover:bg-base-200 cursor-pointer ${
                    current === "none" ? "bg-primary/10 font-bold" : ""
                  }`}
                  onClick={() => {
                    handleAssignmentChange(positionsId, timeSlotKey, "none");
                    setOpenSlot(null);
                  }}
                >
                  {t("filter.unassigned")}
                </div>
                {filtered.map((entry) => (
                  <div
                    key={entry.mitarbeiter.mitarbeiterId}
                    className={`relative px-3 py-1.5 hover:bg-base-200 cursor-pointer flex items-center gap-1 select-none ${
                      current === entry.mitarbeiter.mitarbeiterId
                        ? "bg-primary/10 font-bold"
                        : ""
                    }`}
                    onClick={() => {
                      if (isLongPressRef.current) {
                        isLongPressRef.current = false;
                        return;
                      }
                      handleAssignmentChange(
                        positionsId,
                        timeSlotKey,
                        entry.mitarbeiter.mitarbeiterId || "",
                      );
                      setOpenSlot(null);
                    }}
                    onMouseEnter={
                      isMobile
                        ? undefined
                        : (e) => {
                            setActiveInfoMitarbeiter({
                              mitarbeiter: entry.mitarbeiter,
                              rect: e.currentTarget.getBoundingClientRect(),
                            });
                          }
                    }
                    onMouseLeave={
                      isMobile
                        ? undefined
                        : () => setActiveInfoMitarbeiter(null)
                    }
                    onTouchStart={(e) => {
                      isLongPressRef.current = false;
                      const target = e.currentTarget;
                      longPressTimerRef.current = setTimeout(() => {
                        isLongPressRef.current = true;
                        setActiveInfoMitarbeiter({
                          mitarbeiter: entry.mitarbeiter,
                          rect: target.getBoundingClientRect(),
                        });
                      }, 350);
                    }}
                    onTouchEnd={() => {
                      if (longPressTimerRef.current) {
                        clearTimeout(longPressTimerRef.current);
                        longPressTimerRef.current = null;
                      }
                    }}
                    onTouchCancel={() => {
                      if (longPressTimerRef.current) {
                        clearTimeout(longPressTimerRef.current);
                        longPressTimerRef.current = null;
                      }
                    }}
                  >
                    {entry.languageMismatch && (
                      <span className="text-warning">
                        <LanguagesIcon />
                      </span>
                    )}
                    {entry.mitarbeiter.name}
                    {entry.assignedShiftsCount > 0 && (
                      <span className="ml-auto">
                        ({entry.assignedShiftsCount}{" "}
                        {entry.assignedShiftsCount !== 1
                          ? t("shift.plural")
                          : t("shift.singular")}{" "}
                        {t("common.today")})
                      </span>
                    )}
                  </div>
                ))}
                {filtered.length === 0 && (
                  <div className="px-3 py-2 text-gray-500">
                    {slotSearch
                      ? t("planning.noResults")
                      : t("planning.noShiftsAssignable")}
                  </div>
                )}
              </div>
            );
          })()}

        {activeInfoMitarbeiter &&
          (isMobile ? (
            <div className="fixed inset-0 z-[200] bg-base-300/60 flex items-center justify-center pointer-events-none px-4">
              <div className="bg-base-100 border border-base-300 rounded-lg shadow-2xl max-w-[90vw] max-h-[70vh] overflow-y-auto pointer-events-none">
                <MitarbeiterTooltip
                  mitarbeiter={activeInfoMitarbeiter.mitarbeiter}
                  positions={positionen}
                  assignments={assignments}
                />
              </div>
            </div>
          ) : (
            <div
              className="fixed z-[200] pointer-events-none"
              style={{
                right: window.innerWidth - activeInfoMitarbeiter.rect.left + 8,
                top: activeInfoMitarbeiter.rect.top,
              }}
            >
              <div className="bg-base-100 border border-base-300 rounded-lg shadow-2xl">
                <MitarbeiterTooltip
                  mitarbeiter={activeInfoMitarbeiter.mitarbeiter}
                  positions={positionen}
                  assignments={assignments}
                />
              </div>
            </div>
          ))}
      </div>
    </PlanningGate>
  );
}
