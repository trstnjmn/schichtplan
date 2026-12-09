"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Mitarbeiter } from "@/app/lib/types";
import SearchInput from "@/app/components/SearchInput";

interface MitarbeiterDropdownProps {
  mitarbeiterListe: Mitarbeiter[];
  value: string;
  onChange: (mitarbeiterId: string) => void;
}

const MitarbeiterDropdown: React.FC<MitarbeiterDropdownProps> = ({
  mitarbeiterListe,
  value,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = useMemo(
    () => mitarbeiterListe.find((m) => m.mitarbeiterId === value) || null,
    [mitarbeiterListe, value],
  );

  const filtered = useMemo(() => {
    if (!isOpen) return [];
    const term = searchTerm.trim().toLowerCase();
    return mitarbeiterListe
      .filter(
        (m) =>
          !term ||
          m.name.toLowerCase().includes(term) ||
          (m.team || "").toLowerCase().includes(term),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [mitarbeiterListe, searchTerm, isOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleEscape);
      document.getElementById("mitarbeiterDropdownSearch")?.focus();
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-base-300 bg-base-100 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
        onClick={() => {
          setIsOpen((o) => !o);
          setSearchTerm("");
        }}
        aria-controls="mitarbeiterDropdownOptions"
        aria-expanded={isOpen}
      >
        <span className={selected ? "" : "opacity-60"}>
          {selected ? selected.name : "Mitarbeiter auswählen..."}
        </span>
        <span className="icon-[tabler--chevron-down] size-4 shrink-0 opacity-60"></span>
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1 w-full overflow-hidden rounded-lg border border-base-300 bg-base-100 shadow-xl">
          <div className="border-b border-base-200 p-2">
            <SearchInput
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              placeholder="Mitarbeiter suchen ..."
              id="mitarbeiterDropdownSearch"
            />
          </div>
          <ul
            id="mitarbeiterDropdownOptions"
            className="max-h-60 overflow-y-auto py-1"
          >
            {filtered.length === 0 ? (
              <li className="px-3 py-2 opacity-60">
                Keine Mitarbeiter gefunden.
              </li>
            ) : (
              filtered.map((m) => (
                <li key={m.mitarbeiterId}>
                  <button
                    type="button"
                    aria-current={
                      value === m.mitarbeiterId ? "true" : undefined
                    }
                    className={`w-full px-3 py-2 text-left hover:bg-base-200 ${
                      value === m.mitarbeiterId ? "bg-primary/10" : ""
                    }`}
                    onClick={() => {
                      if (m.mitarbeiterId) onChange(m.mitarbeiterId);
                      setIsOpen(false);
                    }}
                  >
                    {m.name}
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

export default MitarbeiterDropdown;
