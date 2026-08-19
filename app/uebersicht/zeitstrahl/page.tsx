"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useData } from "@/app/lib/DataProvider";
import { auth } from "@/app/lib/firebase";
import {
  WEEKDAYS_DATE_MAPPING as weekdays,
  GET_DAY_TO_INDEX,
} from "@/app/lib/weekdays";
import { useTime } from "@/app/lib/useTime";
import FilterPanel from "@/app/components/FilterPanel";
import { FunkIcon, ChairIcon, ExportIcon } from "@/app/components/Icons";
import OnboardingHint from "@/app/components/OnboardingHint";
import { useI18n } from "@/app/lib/i18n";

interface ShiftItem {
  positionsId: string;
  positionName: string;
  team: string;
  language: string;
  funk: boolean;
  sitzplatz: boolean;
  day: string;
  timeSlotKey: string;
  von: string;
  bis: string;
  vonMin: number;
  bisMin: number;
  mitarbeiterId: string;
  mitarbeiterName: string | null;
}

interface TooltipState {
  item: ShiftItem;
  x: number;
  y: number;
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

export default function ZeitstrahlPage() {
  const { t } = useI18n();
  const { mitarbeiterListe, positionenListe, teams, settings, dataLoaded } =
    useData();
  const currentTime = useTime();
  const [isAdmin, setIsAdmin] = useState(false);
  const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>("");
  const [teamFilterInitialized, setTeamFilterInitialized] = useState(false);
  const [languageFilter, setLanguageFilter] = useState<string>("");
  const [searchTermPosition, setSearchTermPosition] = useState<string>("");
  const [searchTermMitarbeiter, setSearchTermMitarbeiter] =
    useState<string>("");
  const [filterFunkPositionen, setFilterFunkPositionen] = useState(false);
  const [filterSitzplatzPositionen, setFilterSitzplatzPositionen] =
    useState(false);
  const [filterOffeneSchichten, setFilterOffeneSchichten] = useState(false);
  const [filterFavorit, setFilterFavorit] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("zeitstrahlFilterFavorit");
    if (saved === "true") setFilterFavorit(true);
  }, []);
  const [dayFilter, setDayFilter] = useState<string>("");
  const scrollContainerRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [showNowButton, setShowNowButton] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("zeitstrahlZoomLevel");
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
  const [mobileDetail, setMobileDetail] = useState<ShiftItem | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [favoriteMitarbeiterId, setFavoriteMitarbeiterId] = useState<string>(
    () => {
      if (typeof window !== "undefined") {
        const stored = localStorage.getItem("favoriteMitarbeiterIds");
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed) && parsed.length > 0) return parsed[0];
          } catch {
            // ignore
          }
        }
      }
      return "";
    },
  );

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== "favoriteMitarbeiterIds") return;
      if (event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setFavoriteMitarbeiterId(parsed[0]);
          } else {
            setFavoriteMitarbeiterId("");
          }
        } catch {
          setFavoriteMitarbeiterId("");
        }
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  useEffect(() => {
    if (isAdmin) setFavoriteMitarbeiterId("");
  }, [isAdmin]);

  useEffect(() => {
    const savedDayFilter = localStorage.getItem("zeitstrahlDayFilter");
    if (savedDayFilter) {
      setDayFilter(savedDayFilter);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("zeitstrahlDayFilter", dayFilter);
  }, [dayFilter]);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setIsAdmin(!!user);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (
      !favoriteMitarbeiterId ||
      teamFilterInitialized ||
      !mitarbeiterListe.length
    )
      return;
    const favorit = mitarbeiterListe.find(
      (m) => m.mitarbeiterId === favoriteMitarbeiterId,
    );
    if (favorit?.team) {
      setTeamFilterPositionen(favorit.team);
    }
    setTeamFilterInitialized(true);
  }, [favoriteMitarbeiterId, mitarbeiterListe, teamFilterInitialized]);

  useEffect(() => {
    if (!tooltip) return;
    const handleClick = () => setTooltip(null);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTooltip(null);
    };
    document.addEventListener("click", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("click", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [tooltip]);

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

  const handleClearFilters = () => {
    setTeamFilterPositionen("");
    setLanguageFilter("");
    setSearchTermPosition("");
    setSearchTermMitarbeiter("");
    setFilterFunkPositionen(false);
    setFilterSitzplatzPositionen(false);
    setFilterOffeneSchichten(false);
    setFilterFavorit(false);
    localStorage.removeItem("zeitstrahlFilterFavorit");
    setDayFilter("");
  };

  const handlePrintSinglePage = () => {
    const el = document.getElementById("zeitstrahl-print");
    if (!el) {
      window.print();
      return;
    }
    const heightPx = el.scrollHeight;
    const heightMm = Math.ceil((heightPx * 25.4) / 96) + 20;
    const style = document.createElement("style");
    style.id = "print-single-page";
    style.textContent = `@media print { @page { size: 297mm ${heightMm}mm; margin: 5mm; } }`;
    document.head.appendChild(style);
    window.print();
    document.head.removeChild(style);
  };

  const teamColorMap = useMemo(() => {
    const map: Record<string, string> = {};
    teams.forEach((t) => {
      map[t.team] = t.color || "#000000";
    });
    return map;
  }, [teams]);

  const mitarbeiterNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    mitarbeiterListe.forEach((m) => {
      if (m.mitarbeiterId) map[m.mitarbeiterId] = m.name;
    });
    return map;
  }, [mitarbeiterListe]);

  const allItems = useMemo<ShiftItem[]>(() => {
    const activeDaySet = new Set(settings?.activeDays || []);
    const items: ShiftItem[] = [];
    positionenListe.forEach((pos) => {
      const positionsId = pos.positionsId;
      if (!pos.tags || !positionsId) return;
      pos.tags.forEach((tag) => {
        if (!tag?.timeSlots) return;
        if (activeDaySet.size > 0 && !activeDaySet.has(tag.tag)) return;
        tag.timeSlots.forEach((ts, index) => {
          const timeSlotKey = `${tag.tag}-${index}`;
          const assignment = pos.assignments?.[timeSlotKey];
          const mitarbeiterId =
            assignment &&
            typeof assignment === "object" &&
            "mitarbeiterId" in assignment
              ? assignment.mitarbeiterId
              : "";
          items.push({
            positionsId,
            positionName: pos.position,
            team: pos.team || "",
            language: pos.language || "",
            funk: !!pos.funk,
            sitzplatz: !!pos.sitzplatz,
            day: tag.tag,
            timeSlotKey,
            von: ts.von,
            bis: ts.bis,
            vonMin: parseTime(ts.von),
            bisMin: parseTime(ts.bis),
            mitarbeiterId,
            mitarbeiterName: mitarbeiterId
              ? mitarbeiterNameMap[mitarbeiterId] || null
              : null,
          });
        });
      });
    });
    return items;
  }, [positionenListe, mitarbeiterNameMap, settings?.activeDays]);

  const filteredItems = useMemo(() => {
    const base = allItems.filter((item) => {
      const positionTextMatch =
        !searchTermPosition ||
        item.positionName
          .toLowerCase()
          .includes(searchTermPosition.toLowerCase());
      const mitarbeiterTextMatch =
        !searchTermMitarbeiter ||
        (item.mitarbeiterName ?? "")
          .toLowerCase()
          .includes(searchTermMitarbeiter.toLowerCase());
      const teamMatch =
        !teamFilterPositionen ||
        (teamFilterPositionen === "Nicht zugewiesen"
          ? !item.team
          : item.team === teamFilterPositionen);
      const funkMatch = filterFunkPositionen ? item.funk : true;
      const sitzplatzMatch = filterSitzplatzPositionen ? item.sitzplatz : true;
      const languageMatch =
        !languageFilter ||
        (languageFilter === "Keine Sprache"
          ? !item.language
          : item.language === languageFilter);
      return (
        positionTextMatch &&
        mitarbeiterTextMatch &&
        teamMatch &&
        funkMatch &&
        sitzplatzMatch &&
        languageMatch
      );
    });

    const favoritPositionIds =
      filterFavorit && favoriteMitarbeiterId
        ? new Set(
            allItems
              .filter((i) => i.mitarbeiterId === favoriteMitarbeiterId)
              .map((i) => i.positionsId),
          )
        : null;

    if (!favoritPositionIds && !filterOffeneSchichten) return base;
    if (favoritPositionIds && !filterOffeneSchichten) {
      return base.filter((i) => favoritPositionIds.has(i.positionsId));
    }
    if (!favoritPositionIds && filterOffeneSchichten) {
      return base.filter((i) => !i.mitarbeiterName);
    }
    return base.filter(
      (i) => favoritPositionIds!.has(i.positionsId) || !i.mitarbeiterName,
    );
  }, [
    allItems,
    searchTermPosition,
    searchTermMitarbeiter,
    teamFilterPositionen,
    filterFunkPositionen,
    filterSitzplatzPositionen,
    languageFilter,
    filterOffeneSchichten,
    filterFavorit,
    favoriteMitarbeiterId,
  ]);

  const range = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    filteredItems.forEach((i) => {
      min = Math.min(min, i.vonMin);
      max = Math.max(max, i.bisMin);
    });
    if (min === Infinity) return { startMin: 8 * 60, endMin: 20 * 60 };
    return {
      startMin: Math.floor(min / 60) * 60,
      endMin: Math.ceil(max / 60) * 60,
    };
  }, [filteredItems]);

  const totalMin = range.endMin - range.startMin || 1;

  const hourTicks = useMemo(() => {
    const ticks: number[] = [];
    for (let m = range.startMin; m <= range.endMin; m += 60) ticks.push(m);
    return ticks;
  }, [range]);

  const daysData = useMemo(() => {
    const days =
      settings?.activeDays && settings.activeDays.length > 0
        ? settings.activeDays
        : weekdays;
    return days
      .map((day) => {
        const dayItems = filteredItems.filter((i) => i.day === day);
        const groups: {
          positionName: string;
          team: string;
          items: ShiftItem[];
        }[] = [];
        dayItems.forEach((item) => {
          let group = groups.find((g) => g.positionName === item.positionName);
          if (!group) {
            group = {
              positionName: item.positionName,
              team: item.team || "",
              items: [],
            };
            groups.push(group);
          }
          group.items.push(item);
        });
        groups.forEach((g) =>
          g.items.sort((a, b) => a.vonMin - b.vonMin || a.bisMin - b.bisMin),
        );
        groups.sort(
          (a, b) =>
            a.team.localeCompare(b.team) ||
            a.positionName.localeCompare(b.positionName),
        );
        return { day, items: dayItems, groups };
      })
      .filter((d) => {
        if (!filterFavorit || !favoriteMitarbeiterId) return true;
        return d.items.some((i) => i.mitarbeiterId === favoriteMitarbeiterId);
      });
  }, [
    filteredItems,
    settings?.activeDays,
    filterFavorit,
    favoriteMitarbeiterId,
  ]);

  const visibleDays = useMemo(() => {
    if (!dayFilter) return daysData;
    return daysData.filter((d) => d.day === dayFilter);
  }, [daysData, dayFilter]);

  const teamsWithItems = useMemo(() => {
    if (!isAdmin && filterFavorit && favoriteMitarbeiterId) {
      const set = new Set<string>();
      allItems
        .filter((i) => i.mitarbeiterId === favoriteMitarbeiterId && i.team)
        .forEach((i) => set.add(i.team));
      return [...set].sort();
    }
    const set = new Set<string>();
    filteredItems.forEach((i) => {
      if (i.team) set.add(i.team);
    });
    return [...set].sort();
  }, [filteredItems, filterFavorit, favoriteMitarbeiterId, allItems, isAdmin]);

  const getDayName = (date: Date): string => {
    const idx = GET_DAY_TO_INDEX[date.getDay()];
    return idx !== undefined ? weekdays[idx] : "";
  };

  const currentDayName = getDayName(currentTime);
  const nowMin = currentTime.getHours() * 60 + currentTime.getMinutes();
  const nowPct = ((nowMin - range.startMin) / totalMin) * 100;

  const getActiveScrollContainer = useCallback(() => {
    if (dayFilter) return scrollContainerRefs.current.get(dayFilter) || null;
    return scrollContainerRefs.current.get(currentDayName) || null;
  }, [dayFilter, currentDayName]);

  const scrollToNow = useCallback(() => {
    if (!dayFilter) {
      setDayFilter(currentDayName);
      return;
    }
    const container = getActiveScrollContainer();
    if (!container || nowPct < 0 || nowPct > 100) return;
    const scrollTarget =
      (nowPct / 100) * container.scrollWidth - container.clientWidth / 2;
    container.scrollTo({ left: Math.max(0, scrollTarget), behavior: "smooth" });
  }, [nowPct, getActiveScrollContainer, dayFilter, currentDayName]);

  const timelineMinWidth = isMobile ? 48 : 72;

  useEffect(() => {
    localStorage.setItem("zeitstrahlZoomLevel", String(zoomLevel));
  }, [zoomLevel]);

  useEffect(() => {
    const container = getActiveScrollContainer();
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
    const container = getActiveScrollContainer();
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
  }, [nowPct, filteredItems, dayFilter, getActiveScrollContainer]);

  const isItemActive = (item: ShiftItem, time: Date): boolean => {
    if (item.day !== currentDayName) return false;
    const now = time.getHours() * 60 + time.getMinutes();
    return now >= item.vonMin && now < item.bisMin;
  };

  const getTooltipText = (item: ShiftItem): string => {
    return [
      item.positionName,
      `${item.von} - ${item.bis}`,
      `${t("myShifts.teamLabel")} ${item.team || "-"}`,
      `${t("myShifts.languageSector")} ${item.language || "-"}`,
      `${t("myShifts.team")} ${item.mitarbeiterName || t("common.open")}`,
      item.funk ? t("filter.funk") : null,
      item.sitzplatz ? t("myShifts.longShift") : null,
    ]
      .filter((line) => !!line)
      .join("\n");
  };

  const handleBlockClick = (
    e: React.MouseEvent<HTMLDivElement>,
    item: ShiftItem,
  ) => {
    e.stopPropagation();
    if (isMobile) {
      setMobileDetail((prev) =>
        prev?.positionsId === item.positionsId &&
        prev?.timeSlotKey === item.timeSlotKey
          ? null
          : item,
      );
      return;
    }
    if (
      tooltip &&
      tooltip.item.positionsId === item.positionsId &&
      tooltip.item.timeSlotKey === item.timeSlotKey
    ) {
      setTooltip(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const tooltipWidth = 240;
    const centerX = rect.left + rect.width / 2;
    const clampedX = Math.max(
      tooltipWidth / 2 + 8,
      Math.min(centerX, window.innerWidth - tooltipWidth / 2 - 8),
    );
    setTooltip({ item, x: clampedX, y: rect.top - 8 });
  };

  const renderBar = (item: ShiftItem) => {
    const left = ((item.vonMin - range.startMin) / totalMin) * 100;
    const width = Math.max(((item.bisMin - item.vonMin) / totalMin) * 100, 1.5);
    const teamColor = teamColorMap[item.team] || "#000000";
    const unassigned = !item.mitarbeiterName;
    const active = isItemActive(item, currentTime);
    const isFavorite =
      !!favoriteMitarbeiterId && item.mitarbeiterId === favoriteMitarbeiterId;

    const tooltipText = getTooltipText(item);

    return (
      <div
        key={`${item.positionsId}-${item.timeSlotKey}`}
        className="absolute top-0.5 bottom-0.5 cursor-pointer"
        style={{ left: `${left}%`, width: `${width}%` }}
        onClick={(e) => handleBlockClick(e, item)}
      >
        <div
          className={`print-bar h-full mx-1 rounded-md border px-1.5 flex flex-col justify-center overflow-hidden ${
            unassigned ? "border-dashed" : "border-solid"
          } ${isFavorite ? "ring-2 ring-amber-400" : ""}`}
          style={
            {
              "--bar-color": unassigned ? "#ef4444" : teamColor,
              backgroundColor: unassigned
                ? "rgba(239, 68, 68, 0.12)"
                : hexToRgba(teamColor, 0.25),
              borderColor: unassigned ? "#ef4444" : "transparent",
              borderLeft: `3px solid ${unassigned ? "#ef4444" : teamColor}`,
              boxShadow: active ? "0 0 0 2px #22c55e" : undefined,
            } as React.CSSProperties
          }
          title={tooltipText}
        >
          <div className="flex items-center gap-1 min-w-0">
            {isFavorite && (
              <span
                className="icon-[tabler--carambola] size-8 text-primary shrink-0"
                title="Du"
              />
            )}
            <div className="min-w-0 flex flex-col">
              <span
                className={`text-md font-semibold truncate leading-tight ${
                  unassigned ? "text-error" : ""
                }`}
              >
                {unassigned ? t("common.open") : item.mitarbeiterName}
              </span>
              <span className="text-sm opacity-70 truncate leading-tight">
                {item.von} - {item.bis}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (!dataLoaded) {
    return (
      <div className="flex justify-center items-center h-screen">
        <span className="loading loading-spinner loading-lg text-primary"></span>
        <p className="ml-2">{t("common.loading")}</p>
      </div>
    );
  }

  return (
    <>
      {settings?.active || isAdmin ? (
        <div className="p-4 bg-base-200 print:p-0 print:bg-white">
          <FilterPanel
            storageKey="filterPanel:zeitstrahl"
            className="print-hide"
            onClearFilters={handleClearFilters}
            positionSearch={{
              value: searchTermPosition,
              onChange: setSearchTermPosition,
            }}
            mitarbeiterSearch={{
              value: searchTermMitarbeiter,
              onChange: setSearchTermMitarbeiter,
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
            day={{
              value: dayFilter,
              onChange: setDayFilter,
              days: settings?.activeDays?.length
                ? settings.activeDays
                : [...weekdays],
            }}
            checkboxes={[
              {
                label: t("filter.funk"),
                checked: filterFunkPositionen,
                onChange: setFilterFunkPositionen,
                checkboxClassName: "checkbox-success",
              },
              {
                label: t("filter.longShift"),
                checked: filterSitzplatzPositionen,
                onChange: setFilterSitzplatzPositionen,
                checkboxClassName: "checkbox-secondary",
              },
              {
                label: t("filter.openShifts"),
                checked: filterOffeneSchichten,
                onChange: (v: boolean) => {
                  setFilterOffeneSchichten(v);
                  if (v) setFilterFavorit(false);
                },
                checkboxClassName: "checkbox-error",
              },
            ].filter(
              (cb) => !(filterFavorit && cb.label === t("filter.openShifts")),
            )}
          />

          <OnboardingHint
            isAdmin={isAdmin}
            pageKey="uebersicht-zeitstrahl"
            title={t("onboarding.zeitstrahlTitle")}
            hints={[
              t("onboarding.zeitstrahlHint1"),
              t("onboarding.zeitstrahlHint2"),
              t("onboarding.zeitstrahlHint3"),
              t("onboarding.zeitstrahlHint4"),
              t("onboarding.zeitstrahlHint5"),
              t("onboarding.zeitstrahlHint6"),
            ]}
          />

          {teamsWithItems.length > 0 && (
            <div className="flex flex-wrap gap-3 py-2 sticky top-16 z-20 bg-base-200/95 backdrop-blur-sm print-hide">
              {isAdmin && (
                <button
                  className="btn btn-primary print-hide"
                  onClick={handlePrintSinglePage}
                  title="Exportiert den gesamten Schichtverlauf als eine zusammenhängende große Seite (keine Seitenumbrüche)."
                >
                  <ExportIcon />
                  {t("planning.export")}
                </button>
              )}
              {favoriteMitarbeiterId && (
                <button
                  className={`btn btn-sm print-hide ${filterFavorit ? "btn-accent" : "btn-outline"}`}
                  onClick={() =>
                    setFilterFavorit((prev) => {
                      const next = !prev;
                      localStorage.setItem(
                        "zeitstrahlFilterFavorit",
                        String(next),
                      );
                      if (next) setFilterOffeneSchichten(false);
                      return next;
                    })
                  }
                >
                  {filterFavorit
                    ? t("overview.allShifts")
                    : t("overview.myShifts")}
                </button>
              )}
              {teamsWithItems.map((team) => (
                <button
                  key={team}
                  className={`flex items-center gap-1 cursor-pointer bg-transparent border-none ${
                    teamFilterPositionen === team
                      ? "opacity-100 font-bold"
                      : "opacity-70 hover:opacity-100"
                  }`}
                  onClick={() =>
                    setTeamFilterPositionen((prev) =>
                      prev === team ? "" : team,
                    )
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
                onClick={() =>
                  setFilterOffeneSchichten((prev) => {
                    const next = !prev;
                    if (next) setFilterFavorit(false);
                    return next;
                  })
                }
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

          {filteredItems.length > 0 ? (
            <div id="zeitstrahl-print">
              {visibleDays.map(({ day, items, groups }) => {
                if (items.length === 0) return null;
                return (
                  <div
                    key={day}
                    className="card bg-base-100 shadow-xl p-4 mb-4 print:shadow-none print:border print:border-base-300 print:break-inside-avoid print:mb-[8mm]"
                  >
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
                        {items.length}{" "}
                        {items.length === 1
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
                                <span className="text-xs text-base-content/60 leading-none mb-0.5 whitespace-nowrap">
                                  {formatTime(tick)}
                                </span>
                                <div className="w-px h-2 bg-base-300"></div>
                              </div>
                            ))}
                          </div>
                        </div>
                        {groups.map((group) => {
                          const hasActive = group.items.some((item) =>
                            isItemActive(item, currentTime),
                          );
                          const firstItem = group.items[0];
                          const groupTeam = firstItem?.team || "";
                          const groupLanguage = firstItem?.language || "";
                          return (
                            <div
                              key={group.positionName}
                              className={`flex items-stretch mt-1.5 ${
                                hasActive ? "bg-success/10 rounded-lg" : ""
                              }`}
                            >
                              <div className="w-28 md:w-40 shrink-0 sticky left-0 z-10 bg-base-100 pr-1 py-1 flex flex-col justify-center overflow-hidden border-r border-base-300">
                                <span className="flex items-center gap-0.5 min-w-0">
                                  <span
                                    className="text-lg font-bold leading-tight truncate flex-1 min-w-0"
                                    title={group.positionName}
                                  >
                                    {group.positionName}
                                  </span>
                                  {(firstItem?.funk ||
                                    firstItem?.sitzplatz) && (
                                    <span className="flex items-center gap-1">
                                      {firstItem?.funk && <FunkIcon />}
                                      {firstItem?.sitzplatz && <ChairIcon />}
                                    </span>
                                  )}
                                </span>
                                {(groupTeam || groupLanguage) && (
                                  <span
                                    className="text-sm leading-tight truncate opacity-70"
                                    title={[
                                      groupTeam && `Team: ${groupTeam}`,
                                      groupLanguage &&
                                        `Sprache: ${groupLanguage}`,
                                    ]
                                      .filter(Boolean)
                                      .join("\n")}
                                  >
                                    {groupTeam && (
                                      <>
                                        <span
                                          className="inline-block w-2 h-2 rounded-full mr-1 align-middle"
                                          style={{
                                            backgroundColor:
                                              teamColorMap[groupTeam],
                                          }}
                                        ></span>
                                        {groupTeam}
                                      </>
                                    )}
                                    {groupTeam && groupLanguage && (
                                      <span className="mx-1">·</span>
                                    )}
                                    {groupLanguage}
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
                                {group.items.map((item) => renderBar(item))}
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
                {positionenListe.length === 0
                  ? t("planning.noPositions")
                  : t("planning.noMatchingPositions")}
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="flex justify-center items-center h-screen">
          <div className="alert alert-warning shadow-lg max-w-lg m-8">
            <div className="text-center text-2xl p-8">
              <span>{t("common.planNotReleased")}</span>
            </div>
          </div>
        </div>
      )}

      {tooltip && (
        <div
          className="fixed z-50 pointer-events-none print-hide hidden md:block"
          style={{
            left: tooltip.x,
            top: tooltip.y,
            transform: "translate(-50%, -100%)",
          }}
        >
          <div className="bg-base-content text-base-100 text-xs rounded-lg shadow-lg px-3 py-2 max-w-[240px] whitespace-pre-line text-left">
            {getTooltipText(tooltip.item)}
          </div>
        </div>
      )}

      {mobileDetail && (
        <div
          className="fixed inset-0 z-50 md:hidden print-hide flex flex-col justify-end"
          onClick={() => setMobileDetail(null)}
        >
          <div className="absolute inset-0 bg-base-300/60" />
          <div
            className="relative bg-base-100 border-t border-base-300 shadow-2xl rounded-t-2xl p-5 pb-[max(2rem,env(safe-area-inset-bottom))] max-h-[80dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-1.5 bg-base-300 rounded-full mx-auto mb-4" />
            <div className="flex items-center gap-2 mb-3">
              <span
                className="w-3 h-3 rounded-full shrink-0"
                style={{
                  backgroundColor: teamColorMap[mobileDetail.team] || "#000",
                }}
              />
              <h3 className="text-lg font-bold truncate">
                {mobileDetail.positionName}
              </h3>
              {mobileDetail.funk && <FunkIcon />}
              {mobileDetail.sitzplatz && <ChairIcon />}
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-base-content/60">
                  {t("position.time")}
                </span>
                <p className="font-semibold">
                  {mobileDetail.von} - {mobileDetail.bis}
                </p>
              </div>
              <div>
                <span className="text-base-content/60">
                  {t("position.day")}
                </span>
                <p className="font-semibold">{mobileDetail.day}</p>
              </div>
              <div>
                <span className="text-base-content/60">
                  {t("position.team")}
                </span>
                <p className="font-semibold">{mobileDetail.team || "-"}</p>
              </div>
              <div>
                <span className="text-base-content/60">
                  {t("position.language")}
                </span>
                <p className="font-semibold">{mobileDetail.language || "-"}</p>
              </div>
              <div className="col-span-2">
                <span className="text-base-content/60">
                  {t("statistik.employee")}
                </span>
                <p
                  className={`font-semibold ${
                    !mobileDetail.mitarbeiterName ? "text-error" : ""
                  }`}
                >
                  {mobileDetail.mitarbeiterName || t("common.open")}
                </p>
              </div>
            </div>
            <button
              className="btn btn-ghost mt-4"
              onClick={() => setMobileDetail(null)}
            >
              {t("common.close")}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
