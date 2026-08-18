"use client";

import React, { useCallback } from "react";
import { Mitarbeiter, DayWithTimeSlots, TimeSlot } from "@/app/lib/types";
import { useI18n } from "@/app/lib/i18n";

interface MitarbeiterExportProps {
  mitarbeiterListe: Mitarbeiter[];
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

const MitarbeiterExport: React.FC<MitarbeiterExportProps> = ({
  mitarbeiterListe,
}) => {
  const { t } = useI18n();
  // teamsListe wird als Prop empfangen, aber nicht für den Teamnamen-Lookup verwendet

  const downloadMitarbeiterTable = useCallback(() => {
    if (mitarbeiterListe.length === 0) {
      console.warn("Keine Mitarbeiterdaten zum Herunterladen.");
      return;
    }

    const headers = [
      "Vorname",
      "Nachname",
      "Team",
      "extraschicht",
      "funk",
      "languages",
      "details",
      "Freitag_Slots",
      "Samstag_Slots",
      "Sonntag_Slots",
    ];

    const tsvRows: string[] = [headers.join("\t")];

    mitarbeiterListe.forEach((mitarbeiter) => {
      const teamNameForExport = mitarbeiter.team || "";

      const daySlots: { [key: string]: string } = {};
      weekdays.forEach((day) => (daySlots[day] = ""));

      mitarbeiter.verfuegbareSchichten?.forEach(
        (dayWithTimeSlots: DayWithTimeSlots) => {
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
              daySlots[day] = ""; // Explizit leer lassen, falls timeSlots leer ist
            }
          }
        },
      );

      const rowData = [
        wrapAndEscapeForTsv(mitarbeiter.name),
        "",
        wrapAndEscapeForTsv(teamNameForExport),
        mitarbeiter.extraschicht ? "ja" : "nein",
        mitarbeiter.funk ? "ja" : "nein",
        wrapAndEscapeForTsv(mitarbeiter.languages?.join(",") || ""),
        wrapAndEscapeForTsv(mitarbeiter.details),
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
    a.download = `mitarbeiter_export_${new Date().toISOString().slice(0, 10)}.tsv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [mitarbeiterListe]);

  return (
    <>
      <div className="card-header p-0">
        <h2 className="card-title">{t("settings.export.mitarbeiterTitle")}</h2>
      </div>
      <div className="card-body p-0">
        <div className="divider my-0"></div>
        <p>{t("settings.export.mitarbeiterDesc")}</p>
      </div>
      <div className="card-action flex-col flex gap-2">
        <button
          className="btn btn-primary"
          onClick={downloadMitarbeiterTable}
          disabled={mitarbeiterListe.length === 0}
        >
          {t("settings.export.mitarbeiterButton")}
        </button>
      </div>
    </>
  );
};

export default MitarbeiterExport;
