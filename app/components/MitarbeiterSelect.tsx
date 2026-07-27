"use client";

import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useLayoutEffect,
  useMemo,
} from "react";
import { Position, Mitarbeiter, AssignmentDetails } from "@/app/lib/types";
import MitarbeiterTooltip from "./MitarbeiterTooltip";
import { LanguagesIcon } from "@/app/components/Icons";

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
  const tooltipRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (tooltipRef.current && hoveredId) {
      const el = tooltipRef.current;
      const rect = el.getBoundingClientRect();
      let { x, y } = tooltipPos;

      if (rect.right > window.innerWidth) {
        x = window.innerWidth - rect.width - 8;
      }
      if (rect.bottom > window.innerHeight) {
        y = window.innerHeight - rect.height - 8;
      }
      if (x < 0) x = 8;
      if (y < 0) y = 8;

      if (x !== tooltipPos.x || y !== tooltipPos.y) {
        setTooltipPos({ x, y });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hoveredId]);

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

      if (x + 320 > window.innerWidth) {
        x = rect.left - 328;
      }
      if (y + 350 > window.innerHeight) {
        y = Math.max(8, window.innerHeight - 358);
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

  const selectedEntry = mitarbeiter.find(
    (m) => m.mitarbeiter.mitarbeiterId === selectedValue,
  );

  const sortedMitarbeiter = useMemo(
    () =>
      [...mitarbeiter].sort(
        (a, b) => a.assignedShiftsCount - b.assignedShiftsCount,
      ),
    [mitarbeiter],
  );

  return (
    <div className="relative w-full" ref={containerRef}>
      <button
        type="button"
        className={`select select-bordered w-full text-left flex items-center ${hatDoppelschicht ? "border-warning border-2 bg-warning/10" : ""} ${istOffen ? "border-error border-2 bg-error/10" : ""}`}
        onClick={() => {
          setIsOpen(!isOpen);
          handleMouseLeave();
        }}
        onMouseEnter={(e) => {
          if (selectedMitarbeiter?.mitarbeiterId) {
            handleMouseEnter(e, selectedMitarbeiter.mitarbeiterId);
          }
        }}
        onMouseLeave={handleMouseLeave}
        onBlur={handleMouseLeave}
      >
        {selectedEntry?.languageMismatch && (
          <span className="text-warning mr-1">
            <LanguagesIcon />
          </span>
        )}
        {selectedName}
      </button>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-base-100 border border-base-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
          <div
            className="px-3 py-1 hover:bg-base-200 cursor-pointer"
            onClick={() => {
              onChange("none");
              setIsOpen(false);
            }}
          >
            Keine Zuweisung
          </div>
          {sortedMitarbeiter.map((item) => (
            <div
              key={item.mitarbeiter.mitarbeiterId}
              className={`px-3 py-1 hover:bg-base-200 cursor-pointer flex items-center gap-1 
              ${selectedValue === item.mitarbeiter.mitarbeiterId ? "bg-primary/10 font-bold" : ""} 
              ${item.languageMismatch ? "opacity-70" : ""}
              `}
              onClick={() => {
                onChange(item.mitarbeiter.mitarbeiterId || "");
                setIsOpen(false);
              }}
              onMouseEnter={(e) =>
                handleMouseEnter(e, item.mitarbeiter.mitarbeiterId || "")
              }
              onMouseLeave={handleMouseLeave}
            >
              {item.languageMismatch && (
                <span className="text-warning">
                  <LanguagesIcon />
                </span>
              )}
              {item.mitarbeiter.name}
              {item.assignedShiftsCount > 0 && (
                <span className="text-xs">
                  ({item.assignedShiftsCount} Schicht
                  {item.assignedShiftsCount !== 1 ? "en" : ""} Heute)
                </span>
              )}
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
          ref={tooltipRef}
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
