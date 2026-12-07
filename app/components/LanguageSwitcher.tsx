"use client";

import React, { useState, useEffect, useRef } from "react";
import { useI18n, LOCALE_LABELS, type Locale } from "@/app/lib/i18n";

export default function LanguageSwitcher() {
  const { locale, setLocale } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleSelectLocale = (loc: Locale) => {
    setLocale(loc);
    setIsOpen(false);
  };

  return (
    <div
      ref={dropdownRef}
      className={`dropdown dropdown-bottom dropdown-end dropdown-toggle ${isOpen ? "dropdown-open" : ""}`}
    >
      <button
        type="button"
        className="dropdown-toggle btn btn-secondary btn-soft btn-outline p-1"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label="Sprache wählen"
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <span className="icon-[tabler--language] size-8 transition-transform duration-200" />
      </button>

      {isOpen && (
        <ul
          className="dropdown-content menu bg-base-100 rounded-box z-[100] w-40 p-2 shadow-md border border-base-200 mt-2 dropdown-content absolute"
          role="menu"
        >
          {(Object.keys(LOCALE_LABELS) as Locale[]).map((loc) => (
            <li key={loc} role="menuitem">
              <button
                type="button"
                className={`dropdown-item ${locale === loc ? "active font-bold" : ""}`}
                onClick={() => handleSelectLocale(loc)}
              >
                {LOCALE_LABELS[loc]}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
