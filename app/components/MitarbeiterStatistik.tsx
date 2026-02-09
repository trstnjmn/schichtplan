'use client';

import React, { useMemo } from 'react';
import { Mitarbeiter, Position, AssignmentDetails } from "@/app/lib/types";
import {StatisticCard} from "@/app/components/StatisticCard";

const weekdaysDisplayOrder = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];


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

const MitarbeiterStatistik: React.FC<MitarbeiterStatistikProps> = ({ mitarbeiterListe, positionenListe }) => {

    // Alle abgeflachten Schichten mit Zuweisungsstatus
    const allFlattenedShifts = useMemo(() => {
        const shifts: FlattenedShift[] = [];
        positionenListe.forEach(pos => {
            pos.tags?.forEach(tag => {
                tag.timeSlots.forEach((timeSlot, index) => {
                    const timeSlotKey = `${tag.tag}-${index}`;
                    const assignmentDetails: AssignmentDetails | undefined = pos.assignments?.[timeSlotKey];
                    const isAssigned = !!assignmentDetails?.mitarbeiterId;

                    shifts.push({
                        positionsId: pos.positionsId || '',
                        positionName: pos.position,
                        day: tag.tag,
                        timeSlot,
                        timeSlotKey,
                        isAssigned,
                        assignedMitarbeiterId: assignmentDetails?.mitarbeiterId,
                        parkausweisAbgegeben: assignmentDetails?.parkausweisAbgegeben || false,
                        parkausweisErhalten: assignmentDetails?.parkausweisErhalten || false,
                        team: pos.team || 'Nicht zugewiesen',
                        language: pos.language || '',
                    });
                });
            });
        });
        return shifts;
    }, [positionenListe]);

    // Abgeleitete Listen für zugewiesene und unzugewiesene Schichten
    const assignedFlattenedShifts = useMemo(() => allFlattenedShifts.filter(shift => shift.isAssigned), [allFlattenedShifts]);
    const unassignedFlattenedShifts = useMemo(() => allFlattenedShifts.filter(shift => !shift.isAssigned), [allFlattenedShifts]);

    // Mitarbeiter-Statistiken
    const mitarbeiterStats = useMemo(() => {
        return mitarbeiterListe.reduce((acc, mitarbeiter) => {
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
            const teamName = mitarbeiter.team || 'Nicht zugewiesen';
            acc.mitarbeiterProTeam[teamName] = (acc.mitarbeiterProTeam[teamName] || 0) + 1;
            return acc;
        }, {
            totalMitarbeiter: 0,
            mitarbeiterMitExtraschicht: 0,
            mitarbeiterMitFunkMitarbeiter: 0,
            mitarbeiterMitRaeumungsposition: 0,
            mitarbeiterMitElder: 0,
            mitarbeiterProTeam: {} as { [key: string]: number }
        });
    }, [mitarbeiterListe]);

    // Positions-Statistiken
    const positionStats = useMemo(() => {
        return positionenListe.reduce((acc, position) => {
            acc.totalPositionen++;

            if (!acc.positionenNachName[position.position]) {
                acc.positionenNachName[position.position] = {
                    hasFunk: false,
                    hasRaeumungsposition: false,
                    hasElder: false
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
            const teamName = position.team || 'Nicht zugewiesen';
            acc.positionenProTeam[teamName] = (acc.positionenProTeam[teamName] || 0) + 1;
            return acc;
        }, {
            totalPositionen: 0,
            positionenNachName: {} as { [key: string]: { hasFunk: boolean, hasRaeumungsposition: boolean, hasElder: boolean } },
            positionenProTeam: {} as { [key: string]: number }
        });
    }, [positionenListe]);

    const anzahlEindeutigerFunkPositionen = Object.values(positionStats.positionenNachName).filter(p => p.hasFunk).length;
    const anzahlEindeutigerRaeumungspositionen = Object.values(positionStats.positionenNachName).filter(p => p.hasRaeumungsposition).length;
    const anzahlEindeutigerElderPositionen = Object.values(positionStats.positionenNachName).filter(p => p.hasElder).length;

    // Unzugewiesene Schichten pro Team
    const unzugewieseneSchichtenProTeam = useMemo(() => {
        return unassignedFlattenedShifts.reduce((acc, shift) => {
            const teamName = shift.team || 'Nicht zugewiesen';
            acc[teamName] = (acc[teamName] || 0) + 1;
            return acc;
        }, {} as { [key: string]: number });
    }, [unassignedFlattenedShifts]);

    // Alle Teams sammeln
    const allTeams = useMemo(() => new Set([
        ...Object.keys(mitarbeiterStats.mitarbeiterProTeam),
        ...Object.keys(positionStats.positionenProTeam)
    ]), [mitarbeiterStats.mitarbeiterProTeam, positionStats.positionenProTeam]);

    // Mitarbeiterbedarf pro Team
    const mitarbeiterBedarfProTeam = useMemo(() => {
        const bedarf: { [key: string]: number } = {};
        allTeams.forEach(team => {
            const anzahlSchichtenInTeam = allFlattenedShifts.filter(s => s.team === team).length;
            const mitarbeiterMitExtraschichtInTeam = mitarbeiterListe.filter(m => (m.team || 'Nicht zugewiesen') === team && m.extraschicht).length;
            const totalMitarbeiterInTeam = mitarbeiterStats.mitarbeiterProTeam[team] || 0;
            const mitarbeiterOhneExtraschichtInTeam = totalMitarbeiterInTeam - mitarbeiterMitExtraschichtInTeam;

            const shiftsCoveredByExisting = (mitarbeiterMitExtraschichtInTeam * 3.8) + (mitarbeiterOhneExtraschichtInTeam * 3);
            const netShiftsNeeded = anzahlSchichtenInTeam - shiftsCoveredByExisting;

            let additionalMitarbeiterNeeded = 0;
            if (netShiftsNeeded > 0) {
                additionalMitarbeiterNeeded = Math.ceil(netShiftsNeeded / 3);
            }

            bedarf[team] = additionalMitarbeiterNeeded;
        });
        return bedarf;
    }, [allTeams, allFlattenedShifts, mitarbeiterListe, mitarbeiterStats.mitarbeiterProTeam]);

    const totalMitarbeiterBedarf = useMemo(() => {
        return Object.values(mitarbeiterBedarfProTeam).reduce((summe, anzahl) => summe + anzahl, 0);
    }, [mitarbeiterBedarfProTeam]);

    // NEUE STATISTIK: Durchschnittliche Schichten pro zugewiesenem Ordner
    const uniqueAssignedMitarbeiterIds = useMemo(() => {
        const ids = new Set<string>();
        assignedFlattenedShifts.forEach(shift => {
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

    // NEUE STATISTIK: Unzugewiesene Ordner (Mitarbeiter, die keiner Schicht zugewiesen sind)
    const unassignedMitarbeiter = useMemo(() => {
        const assignedMitarbeiterIds = new Set(assignedFlattenedShifts.map(shift => shift.assignedMitarbeiterId).filter((id): id is string => !!id));
        return mitarbeiterListe.filter(mitarbeiter => mitarbeiter.mitarbeiterId && !assignedMitarbeiterIds.has(mitarbeiter.mitarbeiterId));
    }, [mitarbeiterListe, assignedFlattenedShifts]);

    // NEUE STATISTIK: Schichten pro Wochentag
    const shiftsPerWeekday = useMemo(() => {
        const total: { [key: string]: number } = {};
        const assigned: { [key: string]: number } = {};
        const unassigned: { [key: string]: number } = {};

        weekdaysDisplayOrder.forEach(day => {
            total[day] = 0;
            assigned[day] = 0;
            unassigned[day] = 0;
        });

        allFlattenedShifts.forEach(shift => {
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
            <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4'>
                {/* Bedarf und Team-Statistiken */}
                <StatisticCard
                    title={`Bedarf an Ordner: ${totalMitarbeiterBedarf}`}
                    value={Object.entries(mitarbeiterBedarfProTeam)
                            .filter(([, anzahl]) => anzahl > 0)
                            .sort(([teamA], [teamB]) => teamA.localeCompare(teamB))
                            .map(([team, anzahl]) => (
                                <div
                                    key={team}
                                    className="stat-value text-red-500"
                                >
                                    <strong>{team || 'Nicht zugewiesen'}:</strong> {anzahl}
                                </div>
                            ))}
                />
                <StatisticCard
                    title={`Anzahl Ordner: ${mitarbeiterStats.totalMitarbeiter}`}
                    value={Object.entries(mitarbeiterStats.mitarbeiterProTeam)
                        .sort(([teamA], [teamB]) => teamA.localeCompare(teamB))
                        .map(([team, anzahl]) => (
                            <div key={team} className="stat-value">
                                <strong>{team || 'Nicht zugewiesen'}:</strong> {anzahl}
                            </div>
                        ))}
                />
                <StatisticCard
                    title={`Offene Schichten: ${unassignedFlattenedShifts.length}`}
                    value={Object.entries(unzugewieseneSchichtenProTeam)
                            .sort(([teamA], [teamB]) => teamA.localeCompare(teamB))
                            .map(([team, anzahl]) => (
                                <div key={team} className="stat-value text-red-500">
                                    <strong>{team || 'Nicht zugewiesen'}:</strong> {anzahl}
                                </div>
                            ))}
                />
                <StatisticCard
                    title={`Anzahl Schichten: ${allFlattenedShifts.length}`}
                    value={Object.entries(positionStats.positionenProTeam)
                        .sort(([teamA], [teamB]) => teamA.localeCompare(teamB))
                        .map(([team, anzahl]) => (
                            <div key={team} className="stat-value">
                                <p><strong>{team || 'Nicht zugewiesen'}:</strong> {anzahl}</p>
                            </div>
                        ))}
                />
            </div>
            <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mt-4'>
                <StatisticCard 
                    title='Funk' 
                    value={
                        <div className="stat-value">
                            <p><strong>Positionen mit Funk: </strong>{anzahlEindeutigerFunkPositionen}</p>
                            <p><strong>Ordner mit Funk: </strong>{mitarbeiterStats.mitarbeiterMitFunkMitarbeiter}</p>
                        </div>
                    }
                />
                <StatisticCard 
                    title='Älteste' 
                    value={
                        <div className="stat-value">
                            <p><strong>Positionen für Alteste: </strong>{anzahlEindeutigerElderPositionen}</p>
                            <p><strong>Älteste: </strong>{mitarbeiterStats.mitarbeiterMitElder}</p>
                        </div>
                    }
                />
                <StatisticCard 
                    title='Räumung' 
                    value={
                        <div className="stat-value">
                            <p><strong>Räumungspositionen: </strong>{anzahlEindeutigerRaeumungspositionen}</p>
                            <p><strong>Räumungshelfer: </strong>{mitarbeiterStats.mitarbeiterMitRaeumungsposition}</p>
                        </div>
                    }
                />
                <StatisticCard 
                    title='Sonstiges' 
                    value={
                        <div className="stat-value">
                            <p><strong>Durchschn Schicht pro Ordner: </strong>{averageShiftsPerAssignedMitarbeiter.toFixed(2)}</p>
                            <p><strong>Ordner mit Extraschicht: </strong>{mitarbeiterStats.mitarbeiterMitExtraschicht}</p>
                        </div>
                    }
                />
            </div>

            <div className='card w-full shadow-xl bg-base-100 p-4 mt-4'>
                <div className='card-header p-0'>
                    <h5 className='card-title'>Schichten pro Wochentag</h5>
                </div>
                <div className='card-body p-0'>
                    <div className="divider my-0"></div>
                    <div className='overflow-x-auto w-full'>
                        <table className='table-striped table w-full'>
                            <thead>
                            <tr>
                                <th>Wochentag</th>
                                <th>Gesamt</th>
                                <th>Zugewiesen</th>
                                <th>Offen</th>
                            </tr>
                            </thead>
                            <tbody>
                            {weekdaysDisplayOrder.map(day => (
                                <tr key={day}>
                                    <td><strong>{day}</strong></td>
                                    <td>{shiftsPerWeekday.total[day]}</td>
                                    <td>{shiftsPerWeekday.assigned[day]}</td>
                                    <td className={shiftsPerWeekday.unassigned[day] > 0 ? 'text-red-500 font-bold' : ''}>
                                        {shiftsPerWeekday.unassigned[day]}
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </>
    );
};

export default MitarbeiterStatistik;
