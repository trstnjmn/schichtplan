"use client";

import React, { useState } from "react";
import Parkausweise from "@/app/components/Parkausweise";
import FilterPanel from "@/app/components/FilterPanel";
import { useViewMode } from "@/app/lib/useViewMode";
import { WEEKDAYS_DISPLAY } from "@/app/lib/weekdays";
import { useData } from "@/app/lib/DataProvider";
import { useTenant } from "@/app/lib/TenantProvider";
import DepartmentGate from "@/app/components/DepartmentGate";
import { useI18n } from "@/app/lib/i18n";

export default function ParkausweisePage() {
  const { t } = useI18n();
  const { mitarbeiterListe, positionenListe, settings, dataLoaded } = useData();
  const { isAdmin, isHauptordner } = useTenant();
  const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>("");
  const [languageFilter, setLanguageFilter] = useState<string>("");
  const [searchTermPosition, setSearchTermPosition] = useState<string>("");
  const [searchTermMitarbeiter, setSearchTermMitarbeiter] =
    useState<string>("");
  const [viewMode, setViewMode] = useViewMode("viewMode:parkausweise");
  const [dayFilter, setDayFilter] = useState<string | null>(null);

  const handleClearFilters = () => {
    setTeamFilterPositionen("");
    setLanguageFilter("");
    setSearchTermPosition("");
    setSearchTermMitarbeiter("");
    setDayFilter(null);
  };

  if (!dataLoaded) {
    return (
      <div className="flex justify-center items-center h-screen">
        <span className="loading loading-spinner loading-lg text-primary"></span>
        <p className="ml-2">{t("common.loading")}</p>
      </div>
    );
  }

  return (
    <DepartmentGate>
      <>
        <h1 className="sr-only">{t("nav.parkingPasses")}</h1>
        {settings?.active || isAdmin || isHauptordner ? (
          <div className="p-2 bg-base-200">
            <FilterPanel
              storageKey="filterPanel:parkausweise"
              onClearFilters={handleClearFilters}
              positionSearch={{
                value: searchTermPosition,
                onChange: setSearchTermPosition,
              }}
              mitarbeiterSearch={{
                value: searchTermMitarbeiter,
                onChange: setSearchTermMitarbeiter,
              }}
              team={{
                value: teamFilterPositionen,
                onChange: setTeamFilterPositionen,
                showUnassigned: true,
              }}
              language={{ value: languageFilter, onChange: setLanguageFilter }}
              day={{
                value: dayFilter ?? "",
                onChange: (v) => setDayFilter(v || null),
                days: (settings?.activeDays && settings.activeDays.length > 0
                  ? settings.activeDays
                  : [...WEEKDAYS_DISPLAY]) as string[],
              }}
            ></FilterPanel>
            <Parkausweise
              positionenListe={positionenListe}
              mitarbeiterListe={mitarbeiterListe}
              teamFilterPositionen={teamFilterPositionen}
              languageFilter={languageFilter}
              searchTermPosition={searchTermPosition}
              searchTermMitarbeiter={searchTermMitarbeiter}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              dayFilter={dayFilter}
            />
          </div>
        ) : (
          <div className="flex justify-center items-center h-screen">
            <div className="alert alert-warning shadow-lg max-w-lg m-8">
              <div className="text-center text-2xl p-8">
                <span>{t("common.planNotReleased")}</span>
              </div>
            </div>
          </div>
        )}
      </>
    </DepartmentGate>
  );
}
