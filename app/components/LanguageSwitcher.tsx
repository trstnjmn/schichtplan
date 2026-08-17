"use client";

import React, { useRef } from "react";
import { useI18n, LOCALE_LABELS, type Locale } from "@/app/lib/i18n";

const FLAGS: Record<Locale, string> = {
  de: "🇩🇪",
  en: "🇬🇧",
  ru: "🇷🇺",
};

export default function LanguageSwitcher() {
  const { locale, setLocale } = useI18n();
  const detailsRef = useRef<HTMLDetailsElement>(null);

  const handleSelectLocale = (loc: Locale) => {
    setLocale(loc);
    // Schließt das Menü nach der Auswahl automatisch
    if (detailsRef.current) {
      detailsRef.current.removeAttribute("open");
    }
  };

  return (
    <details ref={detailsRef} className="dropdown dropdown-end">
      <summary
        className="btn btn-sm btn-ghost gap-1 list-none cursor-pointer"
        title="Sprache / Language / Язык"
      >
        <span className="text-lg">{FLAGS[locale]}</span>
        <span className="icon-[tabler--chevron-down] size-3" />
      </summary>
      <ul className="dropdown-content menu bg-base-100 rounded-box z-[100] w-40 p-2 shadow-lg border border-base-300 mt-2 absolute">
        {(Object.keys(LOCALE_LABELS) as Locale[]).map((loc) => (
          <li key={loc}>
            <button
              type="button"
              className={locale === loc ? "active font-bold" : ""}
              onClick={() => handleSelectLocale(loc)}
            >
              <span className="text-lg">{FLAGS[loc]}</span>
              {LOCALE_LABELS[loc]}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
