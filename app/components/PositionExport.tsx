"use client";

import React, { useCallback } from "react";
import { Position, DayWithTimeSlots, TimeSlot } from "@/app/lib/types";
import { useI18n } from "@/app/lib/i18n";

interface PositionExportProps {
  positionenListe?: Position[];
}

import { WEEKDAYS_DISPLAY as weekdays } from "@/app/lib/weekdays";

const wrapAndEscapeForTsv = (value: string | undefined): string => {
  if (value === undefined || value === null) {
    return "";
  }
  let strValue = String(value);
  if (
    strValue.includes("\n") ||
    strValue.includes("\t") ||
    strValue.includes('"')
  ) {
    strValue = strValue.replace(/"/g, '""');
    return `"${strValue}"`;
  }
  return strValue;
};

const PositionExport: React.FC<PositionExportProps> = ({ positionenListe }) => {
  const { t } = useI18n();
  const downloadPositionsTable = useCallback(() => {
    const currentPositionenListe = positionenListe || [];

    if (currentPositionenListe.length === 0) {
      console.warn("Keine Positionsdaten zum Herunterladen.");
      return;
    }

    const headers = [
      "Position",
      "Team",
      "Funk",
      "Language",
      "Details",
      "Wegweiser",
      "Freitag_Slots",
      "Samstag_Slots",
      "Sonntag_Slots",
    ];

    const tsvRows: string[] = [headers.join("\t")]; // Header-Zeile

    currentPositionenListe.forEach((position) => {
      const daySlots: { [key: string]: string } = {};
      weekdays.forEach((day) => (daySlots[day] = ""));

      position.tags?.forEach((dayWithTimeSlots: DayWithTimeSlots) => {
        const day = dayWithTimeSlots.tag;
        if (daySlots.hasOwnProperty(day)) {
          if (dayWithTimeSlots.ganztagig) {
            daySlots[day] = "ganztägig";
          } else if (
            dayWithTimeSlots.timeSlots &&
            dayWithTimeSlots.timeSlots.length > 0
          ) {
            daySlots[day] = dayWithTimeSlots.timeSlots
              .map((ts: TimeSlot) => `${ts.von}-${ts.bis}`)
              .join(";");
          } else {
            daySlots[day] = "";
          }
        } else {
          console.warn(
            `  Warnung: Tag "${day}" aus Position.tags ist kein bekannter Wochentag.`,
          );
        }
      });

      const rowData = [
        wrapAndEscapeForTsv(position.position),
        wrapAndEscapeForTsv(position.team),
        position.funk ? "ja" : "nein",
        wrapAndEscapeForTsv(position.language),
        wrapAndEscapeForTsv(position.details),
        wrapAndEscapeForTsv(position.wegweiser),
        ...weekdays.map((day) => wrapAndEscapeForTsv(daySlots[day])),
      ];
      tsvRows.push(rowData.join("\t"));
    });

    const tsvContent = tsvRows.join("\n");
    const blob = new Blob([tsvContent], {
      type: "text/tab-separated-values;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `positionen_export_${new Date().toISOString().slice(0, 10)}.tsv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [positionenListe]);

  const isDisabled = (positionenListe || []).length === 0;

  return (
    <>
      <div className="card-header p-0">
        <h2 className="card-title">{t("settings.export.positionenTitle")}</h2>
      </div>
      <div className="card-body p-0">
        <div className="divider my-0"></div>
        <p>{t("settings.export.positionenDesc")}</p>
      </div>
      <div className="card-action flex-col flex gap-2">
        <button
          className="btn btn-primary"
          onClick={downloadPositionsTable}
          disabled={isDisabled}
        >
          {t("settings.export.positionenButton")}
        </button>
      </div>
    </>
  );
};

export default PositionExport;
