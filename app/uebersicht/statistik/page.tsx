"use client";

import React, { useState } from "react";
import MitarbeiterStatistik from "@/app/components/MitarbeiterStatistik";
import FilterPanel from "@/app/components/FilterPanel";
import OnboardingHint from "@/app/components/OnboardingHint";
import { useData } from "@/app/lib/DataProvider";
import { useTenant } from "@/app/lib/TenantProvider";
import { useI18n } from "@/app/lib/i18n";
import { DEFAULT_OFFENE_SCHICHTEN_PRO_MITARBEITER } from "@/app/lib/defaultSettings";

export default function StatistikPage() {
  const { t } = useI18n();
  const { mitarbeiterListe, positionenListe, settings, dataLoaded } = useData();
  const { isAdmin } = useTenant();
  const [teamFilter, setTeamFilter] = useState<string>("");
  const [languageFilter, setLanguageFilter] = useState<string>("");

  const handleClearFilters = () => {
    setTeamFilter("");
    setLanguageFilter("");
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
    <>
      <h1 className="sr-only">{t("nav.statistics")}</h1>
      {settings?.active || isAdmin ? (
        <div className="p-4 bg-base-200">
          <FilterPanel
            storageKey="filterPanel:statistik"
            onClearFilters={handleClearFilters}
            team={{
              value: teamFilter,
              onChange: setTeamFilter,
              showUnassigned: true,
            }}
            language={{ value: languageFilter, onChange: setLanguageFilter }}
          />
          <OnboardingHint
            isAdmin={isAdmin}
            pageKey="uebersicht-statistik"
            title={t("onboarding.statistikTitle")}
            hints={[
              t("onboarding.statistikHint1"),
              t("onboarding.statistikHint2"),
              t("onboarding.statistikHint3"),
            ]}
          />
          <MitarbeiterStatistik
            mitarbeiterListe={mitarbeiterListe}
            positionenListe={positionenListe}
            teamFilter={teamFilter}
            languageFilter={languageFilter}
            offeneSchichtenProMitarbeiter={
              settings?.offeneSchichtenProMitarbeiter ??
              DEFAULT_OFFENE_SCHICHTEN_PRO_MITARBEITER
            }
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
