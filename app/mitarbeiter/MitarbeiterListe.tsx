"use client";

// app/components/MitarbeiterListe.tsx
import React, { useMemo } from "react";
import {
  ExtraSchichtIcon,
  FunkIcon,
  RaeumungspositionIcon,
  ElderIcon,
  EditIcon,
  TrashIcon,
} from "@/app/components/Icons";
import { Mitarbeiter, DayWithTimeSlots, TimeSlot } from "@/app/lib/types";
import { useData } from "@/app/lib/DataProvider";
import SortableTh from "@/app/components/SortableTh";
import { useSortable, compareText } from "@/app/lib/useSortable";

interface MitarbeiterListeProps {
  mitarbeiter: Mitarbeiter[];
  handleEdit: (mitarbeiterItem: Mitarbeiter) => void;
  handleDelete: (mitarbeiterItem: Mitarbeiter) => Promise<void>;
  viewMode: "grid" | "list";
}

import { WEEKDAYS_DISPLAY as weekdays } from "@/app/lib/weekdays";

const normalizeVerfuegbareSchichten = (
  data: DayWithTimeSlots[] | string | undefined,
): DayWithTimeSlots[] => {
  if (Array.isArray(data)) {
    return data;
  }
  if (typeof data === "string") {
    const schichtStrings = data
      .split(";")
      .map((s) => s.trim())
      .filter((s) => s);
    const groupedSchichten: { [key: string]: string[] } = {};
    schichtStrings.forEach((schicht) => {
      const [tag, ...zeitTeile] = schicht.split(" ");
      if (tag && zeitTeile.length > 0) {
        if (!groupedSchichten[tag]) {
          groupedSchichten[tag] = [];
        }
        groupedSchichten[tag].push(zeitTeile.join(" "));
      }
    });

    const newFormat: DayWithTimeSlots[] = [];
    for (const tag in groupedSchichten) {
      const timeSlots: TimeSlot[] = groupedSchichten[tag].map((zeitString) => {
        const [von, bis] = zeitString.split("-");
        return { von, bis };
      });
      newFormat.push({ tag, timeSlots });
    }
    return newFormat;
  }
  return [];
};

const MitarbeiterListe: React.FC<MitarbeiterListeProps> = ({
  mitarbeiter,
  handleEdit,
  handleDelete,
  viewMode,
}) => {
  const { teams } = useData();
  const { sortKey, sortDirection, toggleSort, getSorted } = useSortable();

  const getMitarbeiterTeamColor = (teamName: string): string => {
    return teams.find((t) => t.team === teamName)?.color || "#000000";
  };

  const sortedMitarbeiter = useMemo(() => {
    if (!sortKey) return mitarbeiter;
    return getSorted(mitarbeiter, (a, b) => {
      switch (sortKey) {
        case "name":
          return compareText(a.name, b.name);
        case "team":
          return compareText(a.team, b.team);
        case "languages":
          return compareText(a.languages.join(", "), b.languages.join(", "));
        case "details":
          return compareText(a.details, b.details);
        default:
          return 0;
      }
    });
  }, [mitarbeiter, sortKey, getSorted]);

  return (
    <>
      {viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
          {mitarbeiter.map((mitarbeiterItem) => {
            const normalizedSchichten = normalizeVerfuegbareSchichten(
              mitarbeiterItem.verfuegbareSchichten,
            );
            return (
              <div
                key={mitarbeiterItem.mitarbeiterId}
                className="card bg-base-100 shadow-xl p-4"
              >
                <div className="card-header flex items-center justify-between gap-2 p-0">
                  <h2 className="card-title">{mitarbeiterItem.name}</h2>
                  <div className="flex items-center gap-2">
                    <button
                      className="btn btn-text p-0"
                      aria-label="Mitarbeiter bearbeiten"
                      title="Mitarbeiter bearbeiten"
                      onClick={() => handleEdit(mitarbeiterItem)}
                    >
                      <EditIcon />
                    </button>
                    <button
                      className="btn btn-text text-error p-0"
                      aria-label="Mitarbeiter Löschen"
                      title="Löschen"
                      onClick={() => handleDelete(mitarbeiterItem)}
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </div>
                <div className="card-body p-0 font-base">
                  <div
                    className="w-full h-1 rounded-lg mb-2"
                    style={{
                      backgroundColor: getMitarbeiterTeamColor(
                        mitarbeiterItem.team,
                      ),
                    }}
                  ></div>
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-row justify-between gap-2">
                      <div className="flex flex-row">
                        <span className="font-bold mr-2">Team: </span>{" "}
                        {mitarbeiterItem.team}
                      </div>
                      <div className="flex flex-row gap-1">
                        {mitarbeiterItem.extraschicht && <ExtraSchichtIcon />}
                        {mitarbeiterItem.funk && <FunkIcon />}
                        {mitarbeiterItem.raeumungsposition && (
                          <RaeumungspositionIcon />
                        )}
                        {mitarbeiterItem.elder && <ElderIcon />}
                      </div>
                    </div>
                    <div>
                      <span className="font-bold mr-2">Sprachen:</span>
                      {mitarbeiterItem.languages.map((language, index) => (
                        <span key={index} className="mr-2">
                          {language}
                        </span>
                      )) || <span>-</span>}
                    </div>
                    <div>
                      <span className="font-bold mr-2">Info:</span>
                      {mitarbeiterItem.details || "-"}{" "}
                    </div>
                  </div>

                  <p className="font-bold">Verfügbare Zeiten:</p>
                  {normalizedSchichten
                    .sort(
                      (a, b) =>
                        weekdays.indexOf(a.tag) - weekdays.indexOf(b.tag),
                    )
                    .map((dayWithTimeSlots) => (
                      <div
                        key={dayWithTimeSlots.tag}
                        className="flex flex-wrap bg-base-200 items-center"
                      >
                        <span className="font-semibold mr-2">
                          {dayWithTimeSlots.tag}:
                        </span>
                        {dayWithTimeSlots.timeSlots.map((timeSlot, index) => (
                          <span key={index}>
                            {timeSlot.von} - {timeSlot.bis}
                            {index < dayWithTimeSlots.timeSlots.length - 1 &&
                              ", "}
                          </span>
                        ))}
                      </div>
                    ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto mb-4">
          <table className="table table-striped table-zebra">
            <thead>
              <tr>
                <SortableTh
                  label="Name"
                  sortKey="name"
                  currentSortKey={sortKey}
                  sortDirection={sortDirection}
                  onSort={toggleSort}
                />
                <SortableTh
                  label="Team"
                  sortKey="team"
                  currentSortKey={sortKey}
                  sortDirection={sortDirection}
                  onSort={toggleSort}
                />
                <SortableTh
                  label="Sprachen"
                  sortKey="languages"
                  currentSortKey={sortKey}
                  sortDirection={sortDirection}
                  onSort={toggleSort}
                />
                <SortableTh
                  label="Info"
                  sortKey="details"
                  currentSortKey={sortKey}
                  sortDirection={sortDirection}
                  onSort={toggleSort}
                />
                <th>Verfügbare Zeiten</th>
                <th>Eigenschaften</th>
                <th>Aktionen</th>
              </tr>
            </thead>
            <tbody>
              {sortedMitarbeiter.map((mitarbeiterItem) => {
                const normalizedSchichten = normalizeVerfuegbareSchichten(
                  mitarbeiterItem.verfuegbareSchichten,
                );
                return (
                  <tr key={mitarbeiterItem.mitarbeiterId}>
                    <td>
                      <div className="flex flex-col gap-1">
                        <span className="font-bold">
                          {mitarbeiterItem.name}
                        </span>
                      </div>
                    </td>
                    <td>
                      {mitarbeiterItem.team}
                      <div
                        className="w-full h-1 rounded-lg"
                        style={{
                          backgroundColor: getMitarbeiterTeamColor(
                            mitarbeiterItem.team,
                          ),
                        }}
                      ></div>
                    </td>
                    <td>{mitarbeiterItem.languages.join(", ") || "-"}</td>
                    <td>{mitarbeiterItem.details || "-"}</td>
                    <td>
                      {normalizedSchichten.length > 0
                        ? normalizedSchichten
                            .sort(
                              (a, b) =>
                                weekdays.indexOf(a.tag) -
                                weekdays.indexOf(b.tag),
                            )
                            .map((dayWithTimeSlots) => (
                              <div key={dayWithTimeSlots.tag}>
                                <span className="font-semibold">
                                  {dayWithTimeSlots.tag}:
                                </span>{" "}
                                {dayWithTimeSlots.timeSlots.map(
                                  (timeSlot, index) => (
                                    <span key={index}>
                                      {timeSlot.von} - {timeSlot.bis}
                                      {index <
                                        dayWithTimeSlots.timeSlots.length - 1 &&
                                        ", "}
                                    </span>
                                  ),
                                )}
                              </div>
                            ))
                        : "-"}
                    </td>
                    <td>
                      <div className="flex flex-row gap-1">
                        {mitarbeiterItem.extraschicht && <ExtraSchichtIcon />}
                        {mitarbeiterItem.funk && <FunkIcon />}
                        {mitarbeiterItem.raeumungsposition && (
                          <RaeumungspositionIcon />
                        )}
                        {mitarbeiterItem.elder && <ElderIcon />}
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <button
                          className="btn btn-text p-0"
                          aria-label="Mitarbeiter bearbeiten"
                          title="Mitarbeiter bearbeiten"
                          onClick={() => handleEdit(mitarbeiterItem)}
                        >
                          <EditIcon />
                        </button>
                        <button
                          className="btn btn-text text-error p-0"
                          aria-label="Mitarbeiter Löschen"
                          title="Löschen"
                          onClick={() => handleDelete(mitarbeiterItem)}
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};

export default MitarbeiterListe;
