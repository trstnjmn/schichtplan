"use client";

import React, { useMemo } from "react";
import { Mitarbeiter, Position, AssignmentDetails } from "@/app/lib/types";
import { StatisticCard } from "@/app/components/StatisticCard";
import { useI18n } from "@/app/lib/i18n";

import { WEEKDAYS_DISPLAY as weekdaysDisplayOrder } from "@/app/lib/weekdays";
import { NO_LANGUAGE, UNASSIGNED_TEAM } from "@/app/lib/filterValues";
import { DEFAULT_OFFENE_SCHICHTEN_PRO_MITARBEITER } from "@/app/lib/defaultSettings";

interface MitarbeiterStatistikProps {
  mitarbeiterListe: Mitarbeiter[];
  positionenListe: Position[];
  teamFilter: string;
  languageFilter: string;
  offeneSchichtenProMitarbeiter?: number;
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

function normalizeTeam(team?: string | null): string {
  const value = (team ?? "").trim();
  return value || UNASSIGNED_TEAM;
}

function normalizeLanguage(language?: string | null): string {
  const value = (language ?? "").trim();
  return value || NO_LANGUAGE;
}

function employeeLanguages(mitarbeiter: Mitarbeiter): string[] {
  const languages = (mitarbeiter.languages ?? [])
    .map((language) => normalizeLanguage(language))
    .filter((language) => language !== NO_LANGUAGE);
  return languages.length > 0 ? languages : [NO_LANGUAGE];
}

const MitarbeiterStatistik: React.FC<MitarbeiterStatistikProps> = ({
  mitarbeiterListe,
  positionenListe,
  teamFilter,
  languageFilter,
  offeneSchichtenProMitarbeiter = DEFAULT_OFFENE_SCHICHTEN_PRO_MITARBEITER,
}) => {
  const { t } = useI18n();

  const bedarfProMitarbeiter = Math.max(
    1,
    Math.round(offeneSchichtenProMitarbeiter) ||
      DEFAULT_OFFENE_SCHICHTEN_PRO_MITARBEITER,
  );

  const teamLabel = (team: string) =>
    team === UNASSIGNED_TEAM ? t("statistik.notAssigned") : team;

  const filteredPositionen = useMemo(() => {
    return positionenListe.filter((pos) => {
      const team = normalizeTeam(pos.team);
      const language = normalizeLanguage(pos.language);
      if (teamFilter && team !== teamFilter) return false;
      if (languageFilter && language !== languageFilter) return false;
      return true;
    });
  }, [positionenListe, teamFilter, languageFilter]);

  const filteredMitarbeiter = useMemo(() => {
    return mitarbeiterListe.filter((m) => {
      const team = normalizeTeam(m.team);
      const languages = employeeLanguages(m);
      if (teamFilter && team !== teamFilter) return false;
      if (languageFilter && !languages.includes(languageFilter)) return false;
      return true;
    });
  }, [mitarbeiterListe, teamFilter, languageFilter]);

  const allFlattenedShifts = useMemo(() => {
    const shifts: FlattenedShift[] = [];
    filteredPositionen.forEach((pos) => {
      pos.tags?.forEach((tag) => {
        tag.timeSlots?.forEach((timeSlot, index) => {
          const timeSlotKey = `${tag.tag}-${index}`;
          const assignmentDetails: AssignmentDetails | undefined =
            pos.assignments?.[timeSlotKey];
          const isAssigned = Boolean(assignmentDetails?.mitarbeiterId);

          shifts.push({
            positionsId: pos.positionsId || "",
            positionName: pos.position || pos.positionsId || "",
            day: tag.tag,
            timeSlot,
            timeSlotKey,
            isAssigned,
            assignedMitarbeiterId: assignmentDetails?.mitarbeiterId,
            parkausweisAbgegeben:
              assignmentDetails?.parkausweisAbgegeben || false,
            parkausweisErhalten:
              assignmentDetails?.parkausweisErhalten || false,
            team: normalizeTeam(pos.team),
            language: normalizeLanguage(pos.language),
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
        const teamName = normalizeTeam(mitarbeiter.team);
        acc.mitarbeiterProTeam[teamName] =
          (acc.mitarbeiterProTeam[teamName] || 0) + 1;
        return acc;
      },
      {
        totalMitarbeiter: 0,
        mitarbeiterMitExtraschicht: 0,
        mitarbeiterMitFunkMitarbeiter: 0,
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
          };
        }
        if (position.funk) {
          acc.positionenNachName[position.position].hasFunk = true;
        }
        const teamName = normalizeTeam(position.team);
        acc.positionenProTeam[teamName] =
          (acc.positionenProTeam[teamName] || 0) + 1;
        return acc;
      },
      {
        totalPositionen: 0,
        positionenNachName: {} as {
          [key: string]: {
            hasFunk: boolean;
          };
        },
        positionenProTeam: {} as { [key: string]: number },
      },
    );
  }, [filteredPositionen]);

  const anzahlEindeutigerFunkPositionen = Object.values(
    positionStats.positionenNachName,
  ).filter((p) => p.hasFunk).length;

  const schichtenProTeam = useMemo(() => {
    const result: { [team: string]: { total: number; offen: number } } = {};
    allFlattenedShifts.forEach((shift) => {
      const teamName = shift.team;
      if (!result[teamName]) {
        result[teamName] = { total: 0, offen: 0 };
      }
      result[teamName].total++;
      if (!shift.isAssigned) {
        result[teamName].offen++;
      }
    });
    return result;
  }, [allFlattenedShifts]);

  const allFilterTeams = useMemo(
    () =>
      new Set([
        ...Object.keys(mitarbeiterStats.mitarbeiterProTeam),
        ...Object.keys(positionStats.positionenProTeam),
      ]),
    [mitarbeiterStats.mitarbeiterProTeam, positionStats.positionenProTeam],
  );

  const offeneSchichtenProTeam = useMemo(() => {
    const offene: { [team: string]: number } = {};
    allFilterTeams.forEach((team) => {
      offene[team] = 0;
    });
    unassignedFlattenedShifts.forEach((shift) => {
      if (allFilterTeams.has(shift.team)) {
        offene[shift.team] = (offene[shift.team] || 0) + 1;
      }
    });
    return offene;
  }, [allFilterTeams, unassignedFlattenedShifts]);

  const mitarbeiterBedarfProTeam = useMemo(() => {
    const bedarf: { [key: string]: number } = {};
    Object.entries(offeneSchichtenProTeam).forEach(([team, anzahl]) => {
      bedarf[team] = Math.ceil(anzahl / bedarfProMitarbeiter);
    });
    return bedarf;
  }, [offeneSchichtenProTeam, bedarfProMitarbeiter]);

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
    const average =
      assignedFlattenedShifts.length / uniqueAssignedMitarbeiterIds.size;
    return Math.round(average * 100) / 100;
  }, [assignedFlattenedShifts.length, uniqueAssignedMitarbeiterIds.size]);

  const mitarbeiterNamen = useMemo(() => {
    const namen = new Map<string, string>();
    mitarbeiterListe.forEach((mitarbeiter) => {
      if (mitarbeiter.mitarbeiterId) {
        namen.set(mitarbeiter.mitarbeiterId, mitarbeiter.name);
      }
    });
    return namen;
  }, [mitarbeiterListe]);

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
        // Auch bei aktivem Team-/Sprachfilter den Namen aus der vollständigen
        // Liste auflösen: Zugewiesene können einem anderen Team angehören.
        result.push({
          name: mitarbeiterNamen.get(mitarbeiterId) || mitarbeiterId,
          tage: doppelteTage,
        });
      }
    });
    return result.sort((a, b) => a.name.localeCompare(b.name));
  }, [assignedFlattenedShifts, mitarbeiterNamen]);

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
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Bedarf und Team-Statistiken */}
        <StatisticCard
          title={t("statistik.demand", { count: totalMitarbeiterBedarf })}
          info={t("statistik.demandInfo", { per: bedarfProMitarbeiter })}
          value={Object.entries(mitarbeiterBedarfProTeam)
            .filter(([, anzahl]) => anzahl > 0)
            .sort(([teamA], [teamB]) => teamA.localeCompare(teamB))
            .map(([team, anzahl]) => (
              <div key={team} className="stat-value text-error">
                <strong>{teamLabel(team)}:</strong> {anzahl}
              </div>
            ))}
        />
        <StatisticCard
          title={t("statistik.employeeCount", {
            count: mitarbeiterStats.totalMitarbeiter,
          })}
          value={Object.entries(mitarbeiterStats.mitarbeiterProTeam)
            .sort(([teamA], [teamB]) => teamA.localeCompare(teamB))
            .map(([team, anzahl]) => (
              <div key={team} className="stat-value">
                <strong>{teamLabel(team)}:</strong> {anzahl}
              </div>
            ))}
        />
        <StatisticCard
          title={t("statistik.positionCount", {
            count: positionStats.totalPositionen,
          })}
          value={Object.entries(positionStats.positionenProTeam)
            .sort(([teamA], [teamB]) => teamA.localeCompare(teamB))
            .map(([team, anzahl]) => (
              <div key={team} className="stat-value">
                <strong>{teamLabel(team)}:</strong> {anzahl}
              </div>
            ))}
        />
        <StatisticCard
          title={t("statistik.shiftsTotal", {
            total: allFlattenedShifts.length,
            open: unassignedFlattenedShifts.length,
          })}
          value={Object.entries(schichtenProTeam)
            .sort(([teamA], [teamB]) => teamA.localeCompare(teamB))
            .map(([team, { total, offen }]) => (
              <div key={team} className="stat-value">
                <strong>{teamLabel(team)}:</strong> {total}{" "}
                <span className={offen > 0 ? "text-error" : ""}>
                  ({offen} {t("statistik.open")})
                </span>
              </div>
            ))}
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mt-4">
        <StatisticCard
          title={t("statistik.funk")}
          value={
            <div className="stat-value">
              <p>
                <strong>{t("statistik.positionsFunk")} </strong>
                {anzahlEindeutigerFunkPositionen}
              </p>
              <p>
                <strong>{t("statistik.employeesFunk")} </strong>
                {mitarbeiterStats.mitarbeiterMitFunkMitarbeiter}
              </p>
            </div>
          }
        />
        <StatisticCard
          title={t("statistik.misc")}
          value={
            <div className="stat-value">
              <p>
                <strong>{t("statistik.avgShiftsPerEmployee")} </strong>
                {averageShiftsPerAssignedMitarbeiter.toFixed(2)}
              </p>
              <p>
                <strong>{t("statistik.employeesExtraShift")} </strong>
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
              {t("statistik.doubleShifts")}
              {mitarbeiterMitMehrerenSchichtenProTag.length > 0 && (
                <span className="badge badge-warning ml-2">
                  {mitarbeiterMitMehrerenSchichtenProTag.length}
                </span>
              )}
            </h2>
            <span className="transition-transform group-open:rotate-90 text-base-content/70 text-xl select-none">
              ›
            </span>
          </summary>
          <div className="card-body p-0">
            <div className="divider my-0"></div>
            {mitarbeiterMitMehrerenSchichtenProTag.length === 0 ? (
              <p role="status" className="text-success stat-value mt-2">
                {t("statistik.noDoubleShifts")}
              </p>
            ) : (
              <div className="table-x-scroll w-full">
                <table className="table-striped table w-full">
                  <thead>
                    <tr>
                      <th scope="col">{t("statistik.employee")}</th>
                      <th scope="col">{t("statistik.day")}</th>
                      <th scope="col">{t("statistik.shifts")}</th>
                      <th scope="col">{t("statistik.position")}</th>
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
            <h2 className="card-title">{t("statistik.shiftsPerWeekday")}</h2>
          </div>
          <div className="card-body p-0">
            <div className="divider my-0"></div>
            <div className="table-x-scroll w-full">
              <table className="table-striped table w-full">
                <thead>
                  <tr>
                    <th scope="col">{t("statistik.weekday")}</th>
                    <th scope="col">{t("statistik.total")}</th>
                    <th scope="col">{t("statistik.assigned")}</th>
                    <th scope="col">{t("statistik.open")}</th>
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
                            ? "text-error font-bold"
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
