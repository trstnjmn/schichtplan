"use client";

import React from "react";
import { useData } from "@/app/lib/DataProvider";
import { useI18n } from "@/app/lib/i18n";
import { NO_LANGUAGE } from "@/app/lib/filterValues";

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
  const { t } = useI18n();
  const availableLanguages = settings?.languages || [];

  const handleChange = (value: string) => {
    onChange(value);
  };

  return (
    <div className="flex items-center">
      <select
        id="languageFilter"
        aria-label={t("filter.allLanguages")}
        className={`select select-bordered ${filterValue ? "border-primary border-2 text-primary font-semibold" : ""}`}
        value={filterValue}
        onChange={(e) => handleChange(e.target.value)}
      >
        <option value="">{t("filter.allLanguages")}</option>
        {availableLanguages.length > 0 ? (
          availableLanguages.map((lang) => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))
        ) : (
          <option value="" disabled>
            {t("position.noLanguagesDefined")}
          </option>
        )}
        {showUnassigned && (
          <option value={NO_LANGUAGE}>{t("filter.noLanguage")}</option>
        )}
      </select>
    </div>
  );
};

export default LanguageFilter;
