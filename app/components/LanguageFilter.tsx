"use client";

import React from "react";
import { useData } from "@/app/lib/DataProvider";

interface LanguageFilterProps {
  filterValue: string;
  onChange: (value: string) => void;
}

const LanguageFilter: React.FC<LanguageFilterProps> = ({
  filterValue,
  onChange,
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
        className="select select-bordered"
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
      </select>
    </div>
  );
};

export default LanguageFilter;
