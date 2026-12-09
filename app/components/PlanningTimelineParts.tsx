"use client";

import React from "react";
import { AssignmentDetails, DayWithTimeSlots, Position } from "@/app/lib/types";

export interface OpenSlotState {
  positionsId: string;
  timeSlotKey: string;
  day: string;
}

interface TimelineSlotsProps {
  day: string;
  position: Position;
  tag?: DayWithTimeSlots;
  positionAssignments?: Record<string, AssignmentDetails>;
  mitarbeiterNameMap: Record<string, string>;
  mitarbeiterSchichtenProTag: Record<string, number>;
  teamColor: string;
  activeSlotKeys: string;
  openSlot: OpenSlotState | null;
  startMin: number;
  totalMin: number;
  slotRefs: { current: Record<string, HTMLElement | null> };
  t: (key: string, params?: Record<string, string | number>) => string;
  onToggleSlotDropdown: (
    event: React.MouseEvent,
    positionsId: string,
    timeSlotKey: string,
    day: string,
  ) => void;
}

const parseTime = (t: string): number => {
  if (!t) return 0;
  const [h, m] = t.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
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

/**
 * Memoisiert: die Schichtblöcke einer Position. Der Minuten-Tick der Seite
 * ändert nur `activeSlotKeys` (ein String) – solange sich keine Schicht
 * tatsächlich aktiv wird, rendert React.memo diesen Block nicht neu.
 */
export const TimelineSlots = React.memo(function TimelineSlots({
  day,
  position,
  tag,
  positionAssignments,
  mitarbeiterNameMap,
  mitarbeiterSchichtenProTag,
  teamColor,
  activeSlotKeys,
  openSlot,
  startMin,
  totalMin,
  slotRefs,
  t,
  onToggleSlotDropdown,
}: TimelineSlotsProps) {
  const activeSlots = React.useMemo(
    () => new Set(activeSlotKeys.split("|").filter(Boolean)),
    [activeSlotKeys],
  );

  return (
    <>
      {tag?.timeSlots?.map((ts, timeSlotIndex) => {
        const timeSlotKey = `${day}-${timeSlotIndex}`;
        const currentAssignmentDetails = positionAssignments?.[timeSlotKey];
        const selectValue = currentAssignmentDetails?.mitarbeiterId || "none";
        const assignedName =
          selectValue !== "none"
            ? mitarbeiterNameMap[selectValue] || null
            : null;
        const left = ((parseTime(ts.von) - startMin) / totalMin) * 100;
        const width = Math.max(
          ((parseTime(ts.bis) - parseTime(ts.von)) / totalMin) * 100,
          1.5,
        );
        const unassigned = selectValue === "none";
        const active = activeSlots.has(timeSlotKey);
        const hatDoppelschicht =
          selectValue !== "none" &&
          (mitarbeiterSchichtenProTag[`${selectValue}-${day}`] || 0) > 1;

        return (
          <button
            type="button"
            key={timeSlotKey}
            ref={(el) => {
              slotRefs.current[`${position.positionsId}-${timeSlotKey}`] = el;
            }}
            aria-label={`${position.position} · ${day} · ${ts.von}-${ts.bis}`}
            className="absolute top-0.5 bottom-0.5 cursor-pointer"
            style={{ left: `${left}%`, width: `${width}%` }}
            onClick={(e) =>
              onToggleSlotDropdown(
                e,
                position.positionsId as string,
                timeSlotKey,
                day,
              )
            }
          >
            <div
              className={`h-full mx-1 rounded-md border px-1.5 flex items-center gap-1 overflow-hidden ${
                unassigned ? "border-dashed border-2" : "border-solid"
              } ${hatDoppelschicht ? "ring-4 ring-warning" : ""}`}
              style={
                {
                  backgroundColor: unassigned
                    ? "rgba(239, 68, 68, 0.12)"
                    : hexToRgba(teamColor, 0.25),
                  borderColor: unassigned ? "#ef4444" : "transparent",
                  borderLeft: `3px solid ${unassigned ? "#ef4444" : teamColor}`,
                  boxShadow: active ? "0 0 0 2px #22c55e" : undefined,
                } as React.CSSProperties
              }
              title={`${position.position} · ${day} · ${ts.von}-${ts.bis}`}
            >
              <span
                className={`font-semibold truncate leading-tight flex-1 ${
                  unassigned ? "text-error" : ""
                }`}
              >
                {unassigned ? t("common.open") : assignedName || "?"}
              </span>
              <span className="opacity-70 truncate leading-tight">
                {ts.von} - {ts.bis}
              </span>
              <span
                className={`shrink-0 ${
                  openSlot?.positionsId === position.positionsId &&
                  openSlot?.timeSlotKey === timeSlotKey
                    ? "rotate-180"
                    : ""
                }`}
              >
                <span className="icon-[tabler--chevron-down] size-4"></span>
              </span>
            </div>
          </button>
        );
      })}
    </>
  );
});
