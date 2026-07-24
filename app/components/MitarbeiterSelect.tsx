"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Position, Mitarbeiter, AssignmentDetails } from "@/app/lib/types";
import MitarbeiterTooltip from "./MitarbeiterTooltip";

interface AvailableEntry {
  mitarbeiter: Mitarbeiter;
  languageMismatch: boolean;
  assignedShiftsCount: number;
}

interface MitarbeiterSelectProps {
  mitarbeiter: AvailableEntry[];
  mitarbeiterListe: Mitarbeiter[];
  selectedValue: string;
  onChange: (value: string) => void;
  positions: Position[];
  assignments: Record<string, Record<string, AssignmentDetails>>;
  hatDoppelschicht: boolean;
  istOffen: boolean;
}

export default function MitarbeiterSelect({
  mitarbeiter,
  mitarbeiterListe,
  selectedValue,
  onChange,
  positions,
  assignments,
  hatDoppelschicht,
  istOffen,
}: MitarbeiterSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMouseEnter = useCallback(
    (event: React.MouseEvent, id: string) => {
      const rect = event.currentTarget.getBoundingClientRect();
      let x = rect.right + 8;
      let y = rect.top;

      if (x + 300 > window.innerWidth) {
        x = rect.left - 308;
      }
      if (y + 200 > window.innerHeight) {
        y = window.innerHeight - 210;
      }

      setTooltipPos({ x, y });
      setHoveredId(id);
    },
    [],
  );

  const handleMouseLeave = useCallback(() => {
    setHoveredId(null);
  }, []);

  const selectedMitarbeiter = mitarbeiterListe.find(
    (m) => m.mitarbeiterId === selectedValue,
  );
  const selectedName = selectedMitarbeiter?.name || "Keine Zuweisung";

  const hoveredMitarbeiter = hoveredId
    ? mitarbeiterListe.find((m) => m.mitarbeiterId === hoveredId)
    : null;

  const isInAvailableList = mitarbeiter.some(
    (m) => m.mitarbeiter.mitarbeiterId === selectedValue,
  );

  return (
    <div className="relative w-full" ref={containerRef}>
      <button
        type="button"
        className={`select select-bordered w-full text-left flex items-center ${hatDoppelschicht ? "border-warning border-2 bg-warning/10" : ""} ${istOffen ? "border-error border-2 bg-error/10" : ""}`}
        onClick={() => setIsOpen(!isOpen)}
        onMouseEnter={(e) => {
          if (selectedMitarbeiter?.mitarbeiterId) {
            handleMouseEnter(e, selectedMitarbeiter.mitarbeiterId);
          }
        }}
        onMouseLeave={handleMouseLeave}
      >
        {selectedName}
      </button>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-base-100 border border-base-300 rounded-lg shadow-lg max-h-140 overflow-y-auto">
          <div
            className="px-3 py-1 hover:bg-base-200 cursor-pointer"
            onClick={() => {
              onChange("none");
              setIsOpen(false);
            }}
          >
            Keine Zuweisung
          </div>
          {mitarbeiter.map((item) => (
            <div
              key={item.mitarbeiter.mitarbeiterId}
              className={`px-3 py-1 hover:bg-base-200 cursor-pointer ${selectedValue === item.mitarbeiter.mitarbeiterId ? "bg-primary/10 font-bold" : ""}`}
              onClick={() => {
                onChange(item.mitarbeiter.mitarbeiterId || "");
                setIsOpen(false);
              }}
              onMouseEnter={(e) =>
                handleMouseEnter(e, item.mitarbeiter.mitarbeiterId || "")
              }
              onMouseLeave={handleMouseLeave}
            >
              {item.mitarbeiter.name}
              {item.assignedShiftsCount > 0 &&
                ` (${item.assignedShiftsCount} Schicht${item.assignedShiftsCount !== 1 ? "en" : ""})`}
              {item.languageMismatch && " ⚠️ Sprache"}
            </div>
          ))}
          {selectedValue !== "none" && !isInAvailableList && (
            <div
              className="px-3 py-1 bg-base-200 text-gray-500 cursor-default"
              onMouseEnter={(e) => handleMouseEnter(e, selectedValue)}
              onMouseLeave={handleMouseLeave}
            >
              (Aktuell: {selectedName})
            </div>
          )}
        </div>
      )}

      {hoveredMitarbeiter && (
        <div
          className="fixed z-[100] bg-base-100 border border-base-300 rounded-lg shadow-xl pointer-events-none"
          style={{ left: tooltipPos.x, top: tooltipPos.y }}
        >
          <MitarbeiterTooltip
            mitarbeiter={hoveredMitarbeiter}
            positions={positions}
            assignments={assignments}
          />
        </div>
      )}
    </div>
  );
}
