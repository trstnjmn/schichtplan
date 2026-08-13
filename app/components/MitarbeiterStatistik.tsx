"use client";

import React, { useMemo, useState } from "react";
import { Mitarbeiter, Position, AssignmentDetails } from "@/app/lib/types";
import { StatisticCard } from "@/app/components/StatisticCard";
import TeamFilter from "@/app/components/TeamFilter";
import LanguageFilter from "@/app/components/LanguageFilter";
import ClearFilterButton from "@/app/components/ClearFilterButton";

import { WEEKDAYS_DISPLAY as weekdaysDisplayOrder } from "@/app/lib/weekdays";

interface MitarbeiterStatistikProps {
  mitarbeiterListe: Mitarbeiter[];
  positionenListe: Position[];
}

interface FlattenedShift {
  positionsId: string;
  positionName: string;
  day: string;
  timeSlot: { von: string; bis: string };
  timeSlotKey: string;
  isAssigned: boolean;
  assignedMitarbeiterId?: string;
  parkausweisAbgegeben?: boolean;
  parkausweisErhalten?: boolean;
  team: string;
  language: string;
}

const MitarbeiterStatistik: React.FC<MitarbeiterStatistikProps> = ({
  mitarbeiterListe,
  positionenListe,
}) => {
  const [teamFilter, setTeamFilter] = useState<string>("");
  const [sprachFilter, setSprachFilter] = useState<string>("");

  const filteredPositionen = useMemo(() => {
    return positionenListe.filter((pos) => {
      if (teamFilter && pos.team !== teamFilter) return false;
      if (sprachFilter && pos.language !== sprachFilter) return false;
      return true;
    });
  }, [positionenListe, teamFilter, sprachFilter]);

  const filteredMitarbeiter = useMemo(() => {
    return mitarbeiterListe.filter((m) => {
      if (teamFilter && m.team !== teamFilter) return false;
      if (sprachFilter && !(m.languages || []).includes(sprachFilter))
        return false;
      return true;
    });
  }, [mitarbeiterListe, teamFilter, sprachFilter]);

  const allFlattenedShifts = useMemo(() => {
    const shifts: FlattenedShift[] = [];
    filteredPositionen.forEach((pos) => {
      pos.tags?.forEach((tag) => {
        tag.timeSlots.forEach((timeSlot, index) => {
          const timeSlotKey = `${tag.tag}-${index}`;
          const assignmentDetails: AssignmentDetails | undefined =
            pos.assignments?.[timeSlotKey];
          const isAssigned = !!assignmentDetails?.mitarbeiterId;

          shifts.push({
            positionsId: pos.positionsId || "",
            positionName: pos.position,
            day: tag.tag,
            timeSlot,
            timeSlotKey,
            isAssigned,
            assignedMitarbeiterId: assignmentDetails?.mitarbeiterId,
            parkausweisAbgegeben:
              assignmentDetails?.parkausweisAbgegeben || false,
            parkausweisErhalten:
              assignmentDetails?.parkausweisErhalten || false,
            team: pos.team || "Nicht zugewiesen",
            language: pos.language || "",
          });
        });
      });
    });
    return shifts;
  }, [filteredPositionen]);

  const assignedFlattenedShifts = useMemo(
    () => allFlattenedShifts.filter((shift) => shift.isAssigned),
    [allFlattenedShifts],
  );
  const unassignedFlattenedShifts = useMemo(
    () => allFlattenedShifts.filter((shift) => !shift.isAssigned),
    [allFlattenedShifts],
  );

  const mitarbeiterStats = useMemo(() => {
    return filteredMitarbeiter.reduce(
      (acc, mitarbeiter) => {
        acc.totalMitarbeiter++;
        if (mitarbeiter.extraschicht) {
          acc.mitarbeiterMitExtraschicht++;
        }
        if (mitarbeiter.funk) {
          acc.mitarbeiterMitFunkMitarbeiter++;
        }
        if (mitarbeiter.raeumungsposition) {
          acc.mitarbeiterMitRaeumungsposition++;
        }
        if (mitarbeiter.elder) {
          acc.mitarbeiterMitElder++;
        }
        const teamName =
          mitarbeiter.team.trim() !== "Nicht zugewiesen"
            ? mitarbeiter.team
            : "Nicht zugewiesen";
        acc.mitarbeiterProTeam[teamName] =
          (acc.mitarbeiterProTeam[teamName] || 0) + 1;
        return acc;
      },
      {
        totalMitarbeiter: 0,
        mitarbeiterMitExtraschicht: 0,
        mitarbeiterMitFunkMitarbeiter: 0,
        mitarbeiterMitRaeumungsposition: 0,
        mitarbeiterMitElder: 0,
        mitarbeiterProTeam: {} as { [key: string]: number },
      },
    );
  }, [filteredMitarbeiter]);

  const positionStats = useMemo(() => {
    return filteredPositionen.reduce(
      (acc, position) => {
        acc.totalPositionen++;

        if (!acc.positionenNachName[position.position]) {
          acc.positionenNachName[position.position] = {
            hasFunk: false,
            hasRaeumungsposition: false,
            hasElder: false,
          };
        }
        if (position.funk) {
          acc.positionenNachName[position.position].hasFunk = true;
        }
        if (position.raeumungsposition) {
          acc.positionenNachName[position.position].hasRaeumungsposition = true;
        }
        if (position.elder) {
          acc.positionenNachName[position.position].hasElder = true;
        }
        const teamName = position.team || "Nicht zugewiesen";
        acc.positionenProTeam[teamName] =
          (acc.positionenProTeam[teamName] || 0) + 1;
        return acc;
      },
      {
        totalPositionen: 0,
        positionenNachName: {} as {
          [key: string]: {
            hasFunk: boolean;
            hasRaeumungsposition: boolean;
            hasElder: boolean;
          };
        },
        positionenProTeam: {} as { [key: string]: number },
      },
    );
  }, [filteredPositionen]);

  const anzahlEindeutigerFunkPositionen = Object.values(
    positionStats.positionenNachName,
  ).filter((p) => p.hasFunk).length;
  const anzahlEindeutigerRaeumungspositionen = Object.values(
    positionStats.positionenNachName,
  ).filter((p) => p.hasRaeumungsposition).length;
  const anzahlEindeutigerElderPositionen = Object.values(
    positionStats.positionenNachName,
  ).filter((p) => p.hasElder).length;

  const schichtenProTeam = useMemo(() => {
    const result: { [team: string]: { total: number; offen: number } } = {};
    allFlattenedShifts.forEach((shift) => {
      const teamName = shift.team || "Nicht zugewiesen";
      if (!result[teamName]) {
        result[teamName] = { total: 0, offen: 0 };
      }
      result[teamName].total++;
    });
    unassignedFlattenedShifts.forEach((shift) => {
      const teamName = shift.team || "Nicht zugewiesen";
      if (!result[teamName]) {
        result[teamName] = { total: 0, offen: 0 };
      }
      result[teamName].offen++;
    });
    return result;
  }, [allFlattenedShifts, unassignedFlattenedShifts]);

  const allFilterTeams = useMemo(
    () =>
      new Set([
        ...Object.keys(mitarbeiterStats.mitarbeiterProTeam),
        ...Object.keys(positionStats.positionenProTeam),
      ]),
    [mitarbeiterStats.mitarbeiterProTeam, positionStats.positionenProTeam],
  );

  const mitarbeiterBedarfProTeam = useMemo(() => {
    const bedarf: { [key: string]: number } = {};
    allFilterTeams.forEach((team) => {
      const offeneSchichtenInTeam = unassignedFlattenedShifts.filter(
        (s) => s.team === team,
      ).length;
      bedarf[team] = Math.ceil(offeneSchichtenInTeam / 3);
    });
    return bedarf;
  }, [allFilterTeams, unassignedFlattenedShifts]);

  const totalMitarbeiterBedarf = useMemo(() => {
    return Object.values(mitarbeiterBedarfProTeam).reduce(
      (summe, anzahl) => summe + anzahl,
      0,
    );
  }, [mitarbeiterBedarfProTeam]);

  const uniqueAssignedMitarbeiterIds = useMemo(() => {
    const ids = new Set<string>();
    assignedFlattenedShifts.forEach((shift) => {
      if (shift.assignedMitarbeiterId) {
        ids.add(shift.assignedMitarbeiterId);
      }
    });
    return ids;
  }, [assignedFlattenedShifts]);

  const averageShiftsPerAssignedMitarbeiter = useMemo(() => {
    if (uniqueAssignedMitarbeiterIds.size === 0) return 0;
    return assignedFlattenedShifts.length / uniqueAssignedMitarbeiterIds.size;
  }, [assignedFlattenedShifts.length, uniqueAssignedMitarbeiterIds.size]);

  const mitarbeiterMitMehrerenSchichtenProTag = useMemo(() => {
    const schichtenProTag: {
      [mitarbeiterId: string]: {
        [tag: string]: { anzahl: number; positionen: Set<string> };
      };
    } = {};
    assignedFlattenedShifts.forEach((shift) => {
      if (!shift.assignedMitarbeiterId) return;
      if (!schichtenProTag[shift.assignedMitarbeiterId]) {
        schichtenProTag[shift.assignedMitarbeiterId] = {};
      }
      const tag = shift.day;
      if (!schichtenProTag[shift.assignedMitarbeiterId][tag]) {
        schichtenProTag[shift.assignedMitarbeiterId][tag] = {
          anzahl: 0,
          positionen: new Set(),
        };
      }
      schichtenProTag[shift.assignedMitarbeiterId][tag].anzahl++;
      if (shift.positionName) {
        schichtenProTag[shift.assignedMitarbeiterId][tag].positionen.add(
          shift.positionName,
        );
      }
    });

    const result: {
      name: string;
      tage: { tag: string; anzahl: number; positionen: string[] }[];
    }[] = [];
    Object.entries(schichtenProTag).forEach(([mitarbeiterId, tage]) => {
      const doppelteTage = Object.entries(tage)
        .filter(([, info]) => info.anzahl > 1)
        .map(([tag, info]) => ({
          tag,
          anzahl: info.anzahl,
          positionen: Array.from(info.positionen),
        }));
      if (doppelteTage.length > 0) {
        const mitarbeiter = filteredMitarbeiter.find(
          (m) => m.mitarbeiterId === mitarbeiterId,
        );
        result.push({
          name: mitarbeiter?.name || mitarbeiterId,
          tage: doppelteTage,
        });
      }
    });
    return result.sort((a, b) => a.name.localeCompare(b.name));
  }, [assignedFlattenedShifts, filteredMitarbeiter]);

  const shiftsPerWeekday = useMemo(() => {
    const total: { [key: string]: number } = {};
    const assigned: { [key: string]: number } = {};
    const unassigned: { [key: string]: number } = {};

    weekdaysDisplayOrder.forEach((day) => {
      total[day] = 0;
      assigned[day] = 0;
      unassigned[day] = 0;
    });

    allFlattenedShifts.forEach((shift) => {
      total[shift.day] = (total[shift.day] || 0) + 1;
      if (shift.isAssigned) {
        assigned[shift.day] = (assigned[shift.day] || 0) + 1;
      } else {
        unassigned[shift.day] = (unassigned[shift.day] || 0) + 1;
      }
    });

    return { total, assigned, unassigned };
  }, [allFlattenedShifts]);

  return (
    <>
      <div className="flex flex-wrap gap-2 mb-4 items-center">
        <div className="col-span-2 md:col-span-1 flex flex-row gap-2">
          <ClearFilterButton
            onClick={() => {
              setTeamFilter("");
              setSprachFilter("");
            }}
          />
          <TeamFilter
            filterValue={teamFilter}
            onChange={setTeamFilter}
            showUnassigned
          />
        </div>

        <LanguageFilter filterValue={sprachFilter} onChange={setSprachFilter} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Bedarf und Team-Statistiken */}
        <StatisticCard
          title={`Bedarf an Ordner: ${totalMitarbeiterBedarf}`}
          value={Object.entries(mitarbeiterBedarfProTeam)
            .filter(([, anzahl]) => anzahl > 0)
            .sort(([teamA], [teamB]) => teamA.localeCompare(teamB))
            .map(([team, anzahl]) => (
              <div key={team} className="stat-value text-red-500">
                <strong>{team || "Nicht zugewiesen"}:</strong> {anzahl}
              </div>
            ))}
        />
        <StatisticCard
          title={`Anzahl Ordner: ${mitarbeiterStats.totalMitarbeiter}`}
          value={Object.entries(mitarbeiterStats.mitarbeiterProTeam)
            .sort(([teamA], [teamB]) => teamA.localeCompare(teamB))
            .map(([team, anzahl]) => (
              <div key={team} className="stat-value">
                <strong>{team || "Nicht zugewiesen"}:</strong> {anzahl}
              </div>
            ))}
        />
        <StatisticCard
          title={`Anzahl Positionen: ${positionStats.totalPositionen}`}
          value={Object.entries(positionStats.positionenProTeam)
            .sort(([teamA], [teamB]) => teamA.localeCompare(teamB))
            .map(([team, anzahl]) => (
              <div key={team} className="stat-value">
                <strong>{team || "Nicht zugewiesen"}:</strong> {anzahl}
              </div>
            ))}
        />
        <StatisticCard
          title={`Schichten: ${allFlattenedShifts.length} (${unassignedFlattenedShifts.length} offen)`}
          value={Object.entries(schichtenProTeam)
            .sort(([teamA], [teamB]) => teamA.localeCompare(teamB))
            .map(([team, { total, offen }]) => (
              <div key={team} className="stat-value">
                <strong>{team}:</strong> {total}{" "}
                <span className={offen > 0 ? "text-red-500" : ""}>
                  ({offen} offen)
                </span>
              </div>
            ))}
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mt-4">
        <StatisticCard
          title="Funk"
          value={
            <div className="stat-value">
              <p>
                <strong>Positionen mit Funk: </strong>
                {anzahlEindeutigerFunkPositionen}
              </p>
              <p>
                <strong>Ordner mit Funk: </strong>
                {mitarbeiterStats.mitarbeiterMitFunkMitarbeiter}
              </p>
            </div>
          }
        />
        <StatisticCard
          title="Älteste"
          value={
            <div className="stat-value">
              <p>
                <strong>Positionen für Alteste: </strong>
                {anzahlEindeutigerElderPositionen}
              </p>
              <p>
                <strong>Älteste: </strong>
                {mitarbeiterStats.mitarbeiterMitElder}
              </p>
            </div>
          }
        />
        <StatisticCard
          title="Räumung"
          value={
            <div className="stat-value">
              <p>
                <strong>Räumungspositionen: </strong>
                {anzahlEindeutigerRaeumungspositionen}
              </p>
              <p>
                <strong>Räumungshelfer: </strong>
                {mitarbeiterStats.mitarbeiterMitRaeumungsposition}
              </p>
            </div>
          }
        />
        <StatisticCard
          title="Sonstiges"
          value={
            <div className="stat-value">
              <p>
                <strong>Durchschn Schicht pro Ordner: </strong>
                {averageShiftsPerAssignedMitarbeiter.toFixed(2)}
              </p>
              <p>
                <strong>Ordner mit Extraschicht: </strong>
                {mitarbeiterStats.mitarbeiterMitExtraschicht}
              </p>
            </div>
          }
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        <details className="card bg-base-100 shadow-xl p-4 group">
          <summary className="card-header p-0 cursor-pointer list-none flex items-center justify-between marker:hidden [&::-webkit-details-marker]:hidden">
            <h2 className="card-title flex justify-center">
              Doppelschichten
              {mitarbeiterMitMehrerenSchichtenProTag.length > 0 && (
                <span className="badge badge-warning ml-2">
                  {mitarbeiterMitMehrerenSchichtenProTag.length}
                </span>
              )}
            </h2>
            <span className="transition-transform group-open:rotate-90 text-base-content/50 text-xl select-none">
              ›
            </span>
          </summary>
          <div className="card-body p-0">
            <div className="divider my-0"></div>
            {mitarbeiterMitMehrerenSchichtenProTag.length === 0 ? (
              <p className="text-green-500 stat-value mt-2">
                Keine Mitarbeiter mit Doppelschichten
              </p>
            ) : (
              <div className="overflow-x-auto w-full">
                <table className="table-striped table w-full">
                  <thead>
                    <tr>
                      <th>Mitarbeiter</th>
                      <th>Tag</th>
                      <th>Schichten</th>
                      <th>Position</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mitarbeiterMitMehrerenSchichtenProTag.map((eintrag, idx) =>
                      eintrag.tage.map((tagInfo, tidx) => (
                        <tr
                          key={`${idx}-${tidx}`}
                          className={tagInfo.anzahl > 2 ? "bg-error/10" : ""}
                        >
                          {tidx === 0 && (
                            <td rowSpan={eintrag.tage.length}>
                              <strong>{eintrag.name}</strong>
                            </td>
                          )}
                          <td>{tagInfo.tag}</td>
                          <td
                            className={
                              tagInfo.anzahl > 2
                                ? "text-error font-bold"
                                : "text-warning font-bold"
                            }
                          >
                            {tagInfo.anzahl}
                          </td>
                          <td>{tagInfo.positionen.join(", ")}</td>
                        </tr>
                      )),
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </details>

        <div className="card bg-base-100 shadow-xl p-4">
          <div className="card-header p-0">
            <h2 className="card-title">Schichten pro Wochentag</h2>
          </div>
          <div className="card-body p-0">
            <div className="divider my-0"></div>
            <div className="overflow-x-auto w-full">
              <table className="table-striped table w-full">
                <thead>
                  <tr>
                    <th>Wochentag</th>
                    <th>Gesamt</th>
                    <th>Zugewiesen</th>
                    <th>Offen</th>
                  </tr>
                </thead>
                <tbody>
                  {weekdaysDisplayOrder.map((day) => (
                    <tr key={day}>
                      <td>
                        <strong>{day}</strong>
                      </td>
                      <td>{shiftsPerWeekday.total[day]}</td>
                      <td>{shiftsPerWeekday.assigned[day]}</td>
                      <td
                        className={
                          shiftsPerWeekday.unassigned[day] > 0
                            ? "text-red-500 font-bold"
                            : ""
                        }
                      >
                        {shiftsPerWeekday.unassigned[day]}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default MitarbeiterStatistik;
