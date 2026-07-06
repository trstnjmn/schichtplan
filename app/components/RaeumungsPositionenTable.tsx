// app/components/RaeumungsPositionenTable.tsx
"use client";

import React, { useCallback, useMemo } from "react";
import { Position, PositionenTableProps } from "@/app/lib/types";

import { WEEKDAYS_DATE_MAPPING as weekdaysOrder } from "@/app/lib/weekdays";

interface ShiftInstance {
  positionDetails: Position;
  day: string;
  timeSlot: { von: string; bis: string };
  timeSlotKey: string;
}

const RaeumungsPositionenTable: React.FC<PositionenTableProps> = ({
  positionenListe,
  mitarbeiterListe,
}) => {
  const raeumungsSchichten = useMemo(() => {
    const shifts: ShiftInstance[] = [];
    positionenListe.forEach((position) => {
      position.tags?.forEach((tag) => {
        tag.timeSlots.forEach((timeSlot, index) => {
          shifts.push({
            positionDetails: position,
            day: tag.tag,
            timeSlot: timeSlot,
            timeSlotKey: `${tag.tag}-${index}`,
          });
        });
      });
    });

    shifts.sort((a, b) => {
      const positionComparison = a.positionDetails.position.localeCompare(
        b.positionDetails.position,
      );
      if (positionComparison !== 0) {
        return positionComparison;
      }
      const dayComparison =
        weekdaysOrder.indexOf(a.day) - weekdaysOrder.indexOf(b.day);
      if (dayComparison !== 0) {
        return dayComparison;
      }
      return a.timeSlot.von.localeCompare(b.timeSlot.von);
    });

    return shifts;
  }, [positionenListe]);

  const getAssignedMitarbeiterName = useCallback(
    (position: Position, timeSlotKey: string): string => {
      if (
        !position.assignments ||
        !position.positionsId ||
        !position.assignments[timeSlotKey]
      ) {
        return "Nicht zugewiesen";
      }

      const assignmentDetails = position.assignments[timeSlotKey];

      if (
        assignmentDetails &&
        typeof assignmentDetails === "object" &&
        "mitarbeiterId" in assignmentDetails
      ) {
        const assignedMitarbeiterId = assignmentDetails.mitarbeiterId;
        const mitarbeiter = mitarbeiterListe.find(
          (m) => m.mitarbeiterId === assignedMitarbeiterId,
        );
        return mitarbeiter ? mitarbeiter.name : "Unbekannter Mitarbeiter";
      }

      if (assignmentDetails) {
        const mitarbeiter = mitarbeiterListe.find(
          (m) => m.mitarbeiterId === assignmentDetails,
        );
        return mitarbeiter ? mitarbeiter.name : "Unbekannter Mitarbeiter (alt)";
      }

      return "Nicht zugewiesen";
    },
    [mitarbeiterListe],
  );

  const downloadTable = (format: "csv" | "tsv") => {
    if (raeumungsSchichten.length === 0) {
      console.warn("Keine Daten zum Herunterladen (Räumungspositionen).");
      return;
    }

    const delimiter = format === "csv" ? "," : "\t";
    const fileExtension = format === "csv" ? "csv" : "tsv";
    const filename = `raeumungs_positionen_${new Date().toLocaleDateString("de-DE").replace(/\./g, "-")}.${fileExtension}`;

    const now = new Date();
    const currentDate = `Download Datum: ${now.toLocaleDateString("de-DE")} ${now.toLocaleTimeString("de-DE")}`;

    const headers = ["Position", "Tag", "Von", "Bis", "Räumungshelfer", "Team"];
    const dataRows = [headers.join(delimiter)];

    raeumungsSchichten.forEach((shift) => {
      const zugewiesenerMitarbeiterName = getAssignedMitarbeiterName(
        shift.positionDetails,
        shift.timeSlotKey,
      );

      const rowData = [
        shift.positionDetails.position,
        shift.day,
        shift.timeSlot.von,
        shift.timeSlot.bis,
        zugewiesenerMitarbeiterName,
        shift.positionDetails.team || "",
      ];
      dataRows.push(rowData.join(delimiter));
    });

    const fileData = [currentDate, ...dataRows].join("\n");
    const blob = new Blob([fileData], {
      type: `text/${fileExtension};charset=utf-8;`,
    });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.setAttribute("href", url);
    a.setAttribute("download", filename);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-6 gap-4 mb-4">
        <button
          className="btn btn-primary w-full col-span-2 md:col-span-1"
          onClick={() => downloadTable("tsv")}
        >
          Als Tabelle herunterladen
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4 mt-4">
        {raeumungsSchichten.map((shift) => {
          const zugewiesenerMitarbeiterName = getAssignedMitarbeiterName(
            shift.positionDetails,
            shift.timeSlotKey,
          );

          return (
            <div
              key={shift.positionDetails.positionsId + shift.timeSlotKey}
              className="card bg-base-100 shadow-xl"
            >
              <div className="card-body">
                <h3 className="card-title text-base">
                  {shift.positionDetails.position}
                  <span className="font-normal ml-2">
                    {shift.positionDetails.team} /{" "}
                    {shift.positionDetails.language}
                  </span>
                </h3>
                <div>
                  <span className="font-bold">{shift.day}</span>{" "}
                  {shift.timeSlot.von} - {shift.timeSlot.bis}
                </div>
                <div className="flex flex-wrap gap-2 items-center">
                  {zugewiesenerMitarbeiterName !== "Nicht zugewiesen" ? (
                    <span className="badge badge-outline badge-success">
                      {zugewiesenerMitarbeiterName}
                    </span>
                  ) : (
                    <span className="badge badge-outline badge-error">
                      Nicht zugewiesen
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {raeumungsSchichten.length === 0 && (
          <div className="col-span-full text-center py-8">
            Keine Räumungspositionen vorhanden
          </div>
        )}
      </div>
    </>
  );
};

export default RaeumungsPositionenTable;
