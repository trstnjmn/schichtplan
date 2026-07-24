"use client";

import React from "react";
import { Mitarbeiter, Position, AssignmentDetails } from "@/app/lib/types";
import {
  ElderIcon,
  ExtraSchichtIcon,
  FunkIcon,
  RaeumungspositionIcon,
} from "@/app/components/Icons";
import { WEEKDAYS_DISPLAY as weekdays } from "@/app/lib/weekdays";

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

  assignedShifts.sort(
    (a, b) => weekdays.indexOf(a.tag) - weekdays.indexOf(b.tag),
  );

  return (
    <div className="p-3 text-sm min-w-[220px] max-w-[300px]">
      <div className="font-bold text-base mb-1">{mitarbeiter.name}</div>
      {mitarbeiter.team && (
        <div>
          <span className="font-bold mr-1">Team:</span>
          {mitarbeiter.team}
        </div>
      )}
      {mitarbeiter.languages && mitarbeiter.languages.length > 0 && (
        <div>
          <span className="font-bold mr-1">Sprachen:</span>
          {mitarbeiter.languages.join(", ")}
        </div>
      )}
      <div className="flex gap-1 mt-1 flex-wrap">
        {mitarbeiter.funk && <FunkIcon />}
        {mitarbeiter.raeumungsposition && <RaeumungspositionIcon />}
        {mitarbeiter.elder && <ElderIcon />}
        {mitarbeiter.extraschicht && <ExtraSchichtIcon />}
      </div>
      {mitarbeiter.details && (
        <div className="mt-1 text-gray-500">{mitarbeiter.details}</div>
      )}
      {assignedShifts.length > 0 && (
        <div className="mt-2 border-t border-base-300 pt-2">
          <div className="font-bold  mb-1">Zugewiesene Schichten:</div>
          {assignedShifts.map((shift, i) => (
            <div key={i}>
              <span className="font-bold mr-1">{shift.tag}:</span>
              {shift.von}-{shift.bis} ({shift.position})
            </div>
          ))}
        </div>
      )}
      {assignedShifts.length === 0 && (
        <div className="mt-2 border-t border-base-300 pt-2 text-gray-400">
          Keine Schichten zugewiesen
        </div>
      )}
    </div>
  );
}
