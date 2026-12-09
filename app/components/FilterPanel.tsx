"use client";

import React, { useEffect, useState } from "react";
import ClearFilterButton from "@/app/components/ClearFilterButton";
import SearchInput from "@/app/components/SearchInput";
import TeamFilter from "@/app/components/TeamFilter";
import LanguageFilter from "@/app/components/LanguageFilter";
import { useI18n } from "@/app/lib/i18n";

export interface FilterSearchProps {
  value: string;
  onChange: (value: string) => void;
}

export interface FilterCheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  checkboxClassName?: string;
}

interface FilterPanelProps {
  storageKey?: string;
  onClearFilters: () => void;
  className?: string;
  positionSearch?: FilterSearchProps;
  mitarbeiterSearch?: FilterSearchProps;
  search?: FilterSearchProps & { placeholder?: string };
  team?: FilterSearchProps & { showUnassigned?: boolean };
  language?: FilterSearchProps & { showUnassigned?: boolean };
  day?: FilterSearchProps & { days: string[] };
  time?: FilterSearchProps;
  checkboxes?: FilterCheckboxProps[];
  children?: React.ReactNode;
}

const FilterPanel: React.FC<FilterPanelProps> = ({
  storageKey,
  onClearFilters,
  className = "",
  positionSearch,
  mitarbeiterSearch,
  search,
  team,
  language,
  day,
  time,
  checkboxes = [],
  children,
}) => {
  const { t } = useI18n();
  const [expanded, setExpanded] = useState<boolean>(false);

  useEffect(() => {
    if (!storageKey) return;
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored !== null) setExpanded(stored === "true");
    } catch {
      // Ignore localStorage errors
    }
  }, [storageKey]);

  const toggleExpanded = () => {
    setExpanded((prev) => {
      const next = !prev;
      if (storageKey) {
        try {
          localStorage.setItem(storageKey, String(next));
        } catch {
          // Ignore localStorage errors
        }
      }
      return next;
    });
  };

  const activeFilterCount =
    (team?.value ? 1 : 0) +
    (language?.value ? 1 : 0) +
    (day?.value ? 1 : 0) +
    (time?.value ? 1 : 0) +
    checkboxes.filter((cb) => cb.checked).length;

  const hasExtended =
    !!team ||
    !!language ||
    !!day ||
    !!time ||
    checkboxes.length > 0 ||
    !!children;

  return (
    <div className={`card bg-base-100 shadow-xl p-3 mb-4 ${className}`}>
      <div className="flex flex-wrap items-center gap-2">
        {positionSearch && (
          <div className="flex-1 min-w-40">
            <SearchInput
              id="filterPanel-position"
              searchTerm={positionSearch.value}
              setSearchTerm={positionSearch.onChange}
              placeholder={t("filter.searchPositions")}
            />
          </div>
        )}
        {mitarbeiterSearch && (
          <div className="flex-1 min-w-40">
            <SearchInput
              id="filterPanel-mitarbeiter"
              searchTerm={mitarbeiterSearch.value}
              setSearchTerm={mitarbeiterSearch.onChange}
              placeholder={t("filter.searchEmployees")}
            />
          </div>
        )}
        {search && (
          <div className="flex-1 min-w-40">
            <SearchInput
              id="filterPanel-search"
              searchTerm={search.value}
              setSearchTerm={search.onChange}
              placeholder={search.placeholder || t("common.search")}
            />
          </div>
        )}
        {hasExtended && (
          <button
            type="button"
            className="btn btn-outline"
            onClick={toggleExpanded}
            aria-expanded={expanded}
            aria-controls="filter-panel-extended"
          >
            <span
              className={`icon-[tabler--chevron-down] size-4 transition-transform ${
                expanded ? "rotate-180" : ""
              }`}
            ></span>
            {t("filter.moreFilters")}
            {activeFilterCount > 0 && (
              <span className="badge badge-primary badge-sm">
                {activeFilterCount}
              </span>
            )}
          </button>
        )}
        <ClearFilterButton onClick={onClearFilters} />
      </div>

      {expanded && (
        <div
          id="filter-panel-extended"
          className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 mt-3 items-end"
        >
          {team && (
            <TeamFilter
              filterValue={team.value}
              onChange={team.onChange}
              showUnassigned={team.showUnassigned}
            />
          )}
          {language && (
            <LanguageFilter
              filterValue={language.value}
              onChange={language.onChange}
              showUnassigned={language.showUnassigned}
            />
          )}
          {day && (
            <div className="flex items-center">
              <select
                aria-label={t("filter.allDays")}
                className={`select select-bordered w-full ${day.value ? "border-primary border-2 text-primary font-semibold" : ""}`}
                value={day.value}
                onChange={(e) => day.onChange(e.target.value)}
              >
                <option value="">{t("filter.allDays")}</option>
                {day.days.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          )}
          {time && (
            <div className="flex items-center">
              <input
                type="time"
                className="input input-bordered w-full"
                value={time.value}
                onChange={(e) => time.onChange(e.target.value)}
                aria-label={t("filter.filterByTime")}
              />
            </div>
          )}
          {checkboxes.map((cb) => (
            <label
              key={cb.label}
              className="flex flex-row mb-1.5 items-center gap-2"
            >
              <input
                type="checkbox"
                className={`checkbox bg-base-100 ${cb.checkboxClassName}`}
                checked={cb.checked}
                onChange={(e) => cb.onChange(e.target.checked)}
              />
              {cb.label}
            </label>
          ))}
          {children}
        </div>
      )}
    </div>
  );
};

export default FilterPanel;
