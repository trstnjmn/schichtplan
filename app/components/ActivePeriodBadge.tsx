"use client";

import React, { useMemo } from "react";
import { useData } from "@/app/lib/DataProvider";
import { useI18n, type Locale } from "@/app/lib/i18n";

/** Formatiert "YYYY-MM-DD" in das Datumsformat der gewählten Sprache. */
function formatDate(value: string, locale: Locale): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  // Lokales Date-Objekt, sonst verschiebt sich der Tag in anderen Zeitzonen.
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  );
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

/** Zeigt den aktiven Zeitraum aus den App-Einstellungen lesend an. */
export default function ActivePeriodBadge() {
  const { settings } = useData();
  const { t, locale } = useI18n();

  const activePeriodText = useMemo(() => {
    const from = settings?.startDate || "";
    const to = settings?.endDate || "";
    if (!from && !to) return t("settings.noActivePeriod");
    if (from && to) {
      return `${t("settings.from")} ${formatDate(from, locale)} – ${t(
        "settings.to",
      )} ${formatDate(to, locale)}`;
    }
    if (from) return `${t("settings.from")} ${formatDate(from, locale)}`;
    return `${t("settings.to")} ${formatDate(to, locale)}`;
  }, [settings?.startDate, settings?.endDate, t, locale]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-semibold hidden md:flex">
        {t("settings.activePeriod")}:
      </span>
      <span>{activePeriodText}</span>
    </div>
  );
}
