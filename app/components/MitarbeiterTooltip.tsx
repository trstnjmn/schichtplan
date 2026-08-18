"use client";

import React from "react";
import { Mitarbeiter, Position, AssignmentDetails } from "@/app/lib/types";
import { ExtraSchichtIcon, FunkIcon } from "@/app/components/Icons";
import { WEEKDAYS_DISPLAY as weekdays } from "@/app/lib/weekdays";
import { useI18n } from "@/app/lib/i18n";

interface AssignedShift {
  position: string;
  tag: string;
  von: string;
  bis: string;
}

interface MitarbeiterTooltipProps {
  mitarbeiter: Mitarbeiter;
  positions: Position[];
  assignments: Record<string, Record<string, AssignmentDetails>>;
}

export default function MitarbeiterTooltip({
  mitarbeiter,
  positions,
  assignments,
}: MitarbeiterTooltipProps) {
  const { t } = useI18n();
  const assignedShifts: AssignedShift[] = [];

  positions.forEach((pos) => {
    if (pos.positionsId) {
      const posAssignments = assignments[pos.positionsId] || pos.assignments;
      if (posAssignments) {
        Object.entries(posAssignments).forEach(([timeSlotKey, details]) => {
          if (details?.mitarbeiterId === mitarbeiter.mitarbeiterId) {
            const [tag, tsIndex] = timeSlotKey.split("-");
            const ts = pos.tags?.find((t) => t.tag === tag)?.timeSlots?.[
              parseInt(tsIndex)
            ];
            if (ts) {
              assignedShifts.push({
                position: pos.position,
                tag,
                von: ts.von,
                bis: ts.bis,
              });
            }
          }
        });
      }
    }
  });

  assignedShifts.sort((a, b) => {
    const dayDiff = weekdays.indexOf(a.tag) - weekdays.indexOf(b.tag);
    if (dayDiff !== 0) return dayDiff;
    return a.von.localeCompare(b.von);
  });

  return (
    <div className="p-3 min-w-[260px] max-w-[600px] shadow-2xl">
      <div className="text-base mb-1 flex items-center">
        <h2 className="text-lg font-bold">{mitarbeiter.name}</h2>
        <div className="flex gap-1 ml-auto">
          {mitarbeiter.funk && <FunkIcon />}
          {mitarbeiter.extraschicht && <ExtraSchichtIcon />}
        </div>
      </div>
      {mitarbeiter.team && (
        <div className="mt-2">
          <span className="font-bold mr-1">{t("myShifts.team")}</span>
          {mitarbeiter?.team} / {mitarbeiter?.languages}
        </div>
      )}
      {mitarbeiter.verfuegbareSchichten &&
        mitarbeiter.verfuegbareSchichten.length > 0 && (
          <div className="mt-2 border-t border-base-300 pt-2">
            <div className="font-bold text-lg mb-1">
              {t("tooltip.availableTimes")}
            </div>
            {[...mitarbeiter.verfuegbareSchichten]
              .sort((a, b) => weekdays.indexOf(a.tag) - weekdays.indexOf(b.tag))
              .map(
                (v) =>
                  v.timeSlots &&
                  v.timeSlots.length > 0 && (
                    <div key={v.tag}>
                      <span className="font-bold mr-1">{v.tag}:</span>
                      {v.timeSlots
                        .map((ts) => `${ts.von}-${ts.bis}`)
                        .join(", ")}
                    </div>
                  ),
              )}
          </div>
        )}
      {assignedShifts.length > 0 && (
        <div className="mt-2 border-t border-base-300 pt-2">
          <h3 className="font-bold text-lg mb-1">
            {t("tooltip.assignedShifts", { count: assignedShifts.length })}
          </h3>
          {assignedShifts.map((shift, i) => (
            <div key={i}>
              <span className="font-bold mr-1">{shift.tag}:</span>
              {shift.von}-{shift.bis} ({shift.position})
            </div>
          ))}
        </div>
      )}
      {mitarbeiter.details && (
        <div className="text-gray-500 mt-2 border-t border-base-300 pt-2">
          <span className="font-bold mr-1">{t("tooltip.info")}</span>
          {mitarbeiter.details}
        </div>
      )}
      {assignedShifts.length === 0 && (
        <div className="mt-2 border-t border-base-300 pt-2 text-gray-400">
          {t("tooltip.noShiftsAssigned")}
        </div>
      )}
    </div>
  );
}
