"use client";

import React from "react";
import { useData } from "@/app/lib/DataProvider";

interface LanguageFilterProps {
  filterValue: string;
  onChange: (value: string) => void;
  showUnassigned?: boolean;
}

const LanguageFilter: React.FC<LanguageFilterProps> = ({
  filterValue,
  onChange,
  showUnassigned = false,
}) => {
  const { settings } = useData();
  const availableLanguages = settings?.languages || [];

  const handleChange = (value: string) => {
    onChange(value);
  };

  return (
    <div className="flex items-center">
      <select
        id="languageFilter"
        className={`select select-bordered ${filterValue ? "border-primary border-2 text-primary font-semibold" : ""}`}
        value={filterValue}
        onChange={(e) => handleChange(e.target.value)}
      >
        <option value="">Alle Sprachsektoren</option>
        {availableLanguages.length > 0 ? (
          availableLanguages.map((lang) => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))
        ) : (
          <option value="" disabled>
            Keine Sprachen in den App-Einstellungen definiert
          </option>
        )}
        {showUnassigned && <option value="Keine Sprache">Keine Sprache</option>}
      </select>
    </div>
  );
};

export default LanguageFilter;
