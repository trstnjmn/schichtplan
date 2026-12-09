"use client";

import React, { useEffect, useMemo, useState } from "react";
import FilterPanel from "@/app/components/FilterPanel";
import PositionenGruppe from "@/app/components/PositionenGruppe";
import ViewToggle from "@/app/components/ViewToggle";
import OnboardingHint from "@/app/components/OnboardingHint";
import { useViewMode } from "@/app/lib/useViewMode";
import { useData } from "@/app/lib/DataProvider";
import { useTenant } from "@/app/lib/TenantProvider";
import { useI18n } from "@/app/lib/i18n";

export default function SchichtenPage() {
  const { t } = useI18n();
  const { mitarbeiterListe, positionenListe, teams, settings, dataLoaded } =
    useData();
  const { isAdmin } = useTenant();
  const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>("");
  const [searchTermPositionen, setSearchTermPositionen] = useState<string>("");
  const [showUnassignedOnly, setShowUnassignedOnly] = useState(false);
  const [filterFunkPositionen, setFilterFunkPositionen] = useState(false);
  const [filterSitzplatzPositionen, setFilterSitzplatzPositionen] =
    useState(false);
  const [languageFilter, setLanguageFilter] = useState("");
  const [showActiveOnly, setShowActiveOnly] = useState(false);
  const [viewMode, setViewMode] = useViewMode("viewMode:schichten");
  const [dayFilter, setDayFilter] = useState<string>("");
  const [timeFilter, setTimeFilter] = useState<string>("");
  const [filterFavorit, setFilterFavorit] = useState(false);
  const [favoriteMitarbeiterId, setFavoriteMitarbeiterId] = useState<string>(
    () => {
      if (typeof window !== "undefined") {
        const stored = localStorage.getItem("favoriteMitarbeiterIds");
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed) && parsed.length > 0) return parsed[0];
          } catch {
            // ignore
          }
        }
      }
      return "";
    },
  );

  useEffect(() => {
    const saved = localStorage.getItem("schichtenFilterFavorit");
    if (saved === "true") setFilterFavorit(true);
  }, []);

  useEffect(() => {
    if (isAdmin) setFavoriteMitarbeiterId("");
  }, [isAdmin]);

  const handleClearFilters = () => {
    setSearchTermPositionen("");
    setTeamFilterPositionen("");
    setLanguageFilter("");
    setShowUnassignedOnly(false);
    setFilterFunkPositionen(false);
    setFilterSitzplatzPositionen(false);
    setShowActiveOnly(false);
    setFilterFavorit(false);
    localStorage.removeItem("schichtenFilterFavorit");
    setDayFilter("");
    setTimeFilter("");
  };

  useEffect(() => {
    if (dataLoaded) {
      const savedTeamFilter = localStorage.getItem("selectedTeam");
      if (savedTeamFilter) {
        setTeamFilterPositionen(savedTeamFilter);
      }
    }
  }, [dataLoaded]);

  useEffect(() => {
    const savedLanguageFilter = localStorage.getItem("selectedLanguage");
    if (savedLanguageFilter) {
      setLanguageFilter(savedLanguageFilter);
    }
  }, []);

  const handleShowUnassignedOnlyChange = (checked: boolean) => {
    setShowUnassignedOnly(checked);
  };

  const handleShowActiveOnlyChange = (checked: boolean) => {
    setShowActiveOnly(checked);
    setShowUnassignedOnly(false);
  };

  const filterFavoritPositions = useMemo(() => {
    if (!filterFavorit || !favoriteMitarbeiterId) return undefined;
    const set = new Set<string>();
    positionenListe.forEach((pos) => {
      if (!pos.assignments) return;
      Object.values(pos.assignments).forEach((a) => {
        if (
          a &&
          typeof a === "object" &&
          "mitarbeiterId" in a &&
          a.mitarbeiterId === favoriteMitarbeiterId
        ) {
          if (pos.positionsId) set.add(pos.positionsId);
        }
      });
    });
    return set;
  }, [filterFavorit, favoriteMitarbeiterId, positionenListe]);

  if (!dataLoaded) {
    return (
      <div className="flex justify-center items-center h-screen">
        <span className="loading loading-spinner loading-lg text-primary"></span>
        <p className="ml-2">{t("common.loading")}</p>
      </div>
    );
  }

  return (
    <>
      <h1 className="sr-only">{t("overview.shifts")}</h1>
      {settings?.active || isAdmin ? (
        <div className="p-4 bg-base-200">
          <h2 className="text-2xl font-bold mb-2">{t("overview.shifts")}</h2>
          <OnboardingHint
            isAdmin={isAdmin}
            pageKey="uebersicht-schichten"
            title={t("onboarding.schichtenTitle")}
            hints={[
              t("onboarding.schichtenHint1"),
              t("onboarding.schichtenHint2"),
              t("onboarding.schichtenHint3"),
              t("onboarding.schichtenHint4"),
              t("onboarding.schichtenHint5"),
            ]}
          />
          <FilterPanel
            storageKey="filterPanel:uebersicht-schichten"
            onClearFilters={handleClearFilters}
            search={{
              value: searchTermPositionen,
              onChange: setSearchTermPositionen,
              placeholder: t("common.search"),
            }}
            team={{
              value: teamFilterPositionen,
              onChange: setTeamFilterPositionen,
              showUnassigned: true,
            }}
            language={{
              value: languageFilter,
              onChange: setLanguageFilter,
              showUnassigned: true,
            }}
            day={{
              value: dayFilter,
              onChange: setDayFilter,
              days: settings?.activeDays || [],
            }}
            time={{ value: timeFilter, onChange: setTimeFilter }}
            checkboxes={[
              {
                label: t("filter.openShifts"),
                checked: showUnassignedOnly,
                onChange: handleShowUnassignedOnlyChange,
                checkboxClassName: "checkbox-error",
              },
              {
                label: t("filter.currentShifts"),
                checked: showActiveOnly,
                onChange: handleShowActiveOnlyChange,
                checkboxClassName: "checkbox-success",
              },
              {
                label: t("filter.funkPositions"),
                checked: filterFunkPositionen,
                onChange: setFilterFunkPositionen,
                checkboxClassName: "checkbox-success",
              },
              {
                label: t("filter.longShift"),
                checked: filterSitzplatzPositionen,
                onChange: setFilterSitzplatzPositionen,
                checkboxClassName: "checkbox-secondary",
              },
            ]}
          >
            <div className="flex items-center gap-2">
              {favoriteMitarbeiterId && (
                <button
                  className={`btn btn-sm ${filterFavorit ? "btn-accent" : "btn-outline"}`}
                  onClick={() =>
                    setFilterFavorit((prev) => {
                      const next = !prev;
                      localStorage.setItem(
                        "schichtenFilterFavorit",
                        String(next),
                      );
                      return next;
                    })
                  }
                >
                  {filterFavorit
                    ? t("overview.allShifts")
                    : t("overview.myShifts")}
                </button>
              )}
              <ViewToggle viewMode={viewMode} onChange={setViewMode} />
            </div>
          </FilterPanel>

          {teams.length > 0 && (
            <div className="flex flex-wrap gap-3 py-2">
              {teams.map((t) => (
                <button
                  key={t.team}
                  aria-pressed={teamFilterPositionen === t.team}
                  className={`flex items-center gap-1 cursor-pointer bg-transparent border-none ${
                    teamFilterPositionen === t.team
                      ? "opacity-100 font-bold"
                      : "opacity-70 hover:opacity-100"
                  }`}
                  onClick={() =>
                    setTeamFilterPositionen((prev) =>
                      prev === t.team ? "" : t.team,
                    )
                  }
                >
                  <span
                    className={`w-3 h-3 rounded-full inline-block ${
                      teamFilterPositionen === t.team
                        ? "ring-2 ring-offset-1 ring-base-content/50"
                        : ""
                    }`}
                    style={{ backgroundColor: t.color || "#000000" }}
                  ></span>
                  {t.team}
                </button>
              ))}
              <button
                aria-pressed={showUnassignedOnly}
                className={`flex items-center gap-1 cursor-pointer bg-transparent border-none ${
                  showUnassignedOnly
                    ? "opacity-100 font-bold"
                    : "opacity-70 hover:opacity-100"
                }`}
                onClick={() =>
                  handleShowUnassignedOnlyChange(!showUnassignedOnly)
                }
              >
                <span className="w-3 h-3 rounded-full inline-block border border-dashed border-error bg-error/10"></span>
                {t("common.open")}
              </button>
            </div>
          )}

          <PositionenGruppe
            type={showUnassignedOnly ? "unassigned" : "all"}
            mitarbeiterListe={mitarbeiterListe}
            positionenListe={positionenListe}
            teamFilterPositionen={teamFilterPositionen}
            searchTerm={searchTermPositionen}
            filterFunk={filterFunkPositionen}
            filterSitzplatz={filterSitzplatzPositionen}
            languageFilter={languageFilter}
            showActiveOnly={showActiveOnly}
            viewMode={viewMode}
            dayFilter={dayFilter}
            timeFilter={timeFilter}
            activeDays={settings?.activeDays}
            filterFavoritPositions={filterFavoritPositions}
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
  );
}
