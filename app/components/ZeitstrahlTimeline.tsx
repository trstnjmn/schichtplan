"use client";

import React from "react";

export interface ShiftItem {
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

interface TimelineBarProps {
  item: ShiftItem;
  activeItemKeys: string;
  startMin: number;
  totalMin: number;
  teamColor: string;
  favoriteMitarbeiterId: string;
  t: (key: string, params?: Record<string, string | number>) => string;
  onBlockClick: (
    event: React.MouseEvent<HTMLDivElement>,
    item: ShiftItem,
  ) => void;
}

export function getTooltipText(
  item: ShiftItem,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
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
}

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

/**
 * Memoisiert: ein Balken rendert nur neu, wenn sich seine Daten oder seine
 * Aktivierung ändert – nicht bei jedem Minuten-Tick der Seite.
 */
export const TimelineBar = React.memo(function TimelineBar({
  item,
  activeItemKeys,
  startMin,
  totalMin,
  teamColor,
  favoriteMitarbeiterId,
  t,
  onBlockClick,
}: TimelineBarProps) {
  const activeItems = React.useMemo(
    () => new Set(activeItemKeys.split("|").filter(Boolean)),
    [activeItemKeys],
  );
  const left = ((item.vonMin - startMin) / totalMin) * 100;
  const width = Math.max(((item.bisMin - item.vonMin) / totalMin) * 100, 1.5);
  const unassigned = !item.mitarbeiterName;
  const active = activeItems.has(`${item.positionsId}-${item.timeSlotKey}`);
  const isFavorite =
    !!favoriteMitarbeiterId && item.mitarbeiterId === favoriteMitarbeiterId;

  const tooltipText = getTooltipText(item, t);

  return (
    <button
      type="button"
      className="absolute top-0.5 bottom-0.5 cursor-pointer"
      style={{ left: `${left}%`, width: `${width}%` }}
      aria-label={tooltipText}
      onClick={(e) => onBlockClick(e, item)}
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
    </button>
  );
});
