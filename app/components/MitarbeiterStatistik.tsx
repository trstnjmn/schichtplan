'use client';

import React, { useMemo } from 'react';
import { Mitarbeiter, Position, AssignmentDetails } from "@/app/lib/types";
import {StatisticCard} from "@/app/components/StatisticCard";

// Helferfunktion, um den Wochentagsnamen aus einem Date-Objekt zu erhalten (Montag-Sonntag)
const getDayName = (date: Date): string => {
    const weekdaysOrdered = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
    return weekdaysOrdered[date.getDay()];
};

const weekdaysDisplayOrder = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];


interface MitarbeiterStatistikProps {
    mitarbeiterListe: Mitarbeiter[];
    positionenListe: Position[];
}

// Definiere ein Interface für eine abgeflachte Schicht-Instanz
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

    // NEUE STATISTIK: Zuweisungsquote
    const assignmentRate = useMemo(() => {
        if (allFlattenedShifts.length === 0) return 0;
        return (assignedFlattenedShifts.length / allFlattenedShifts.length) * 100;
    }, [assignedFlattenedShifts.length, allFlattenedShifts.length]);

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

    // NEUE STATISTIK: Gesamtkapazität der Mitarbeiter (theoretisch abdeckbare Schichten)
    const totalMitarbeiterCapacity = useMemo(() => {
        return mitarbeiterListe.reduce((sum, mitarbeiter) => {
            let employeeCapacity = 0;
            mitarbeiter.verfuegbareSchichten?.forEach(day => {
                if (day.ganztagig) {
                    employeeCapacity += 1; // Zählt einen ganztägigen Slot als 1 Schicht
                } else {
                    employeeCapacity += (day.timeSlots?.length || 0);
                }
            });
            return sum + employeeCapacity;
        }, 0);
    }, [mitarbeiterListe]);

    return (
        <>
            <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4'>
                {/* Allgemeine Schicht- und Ordnerübersicht */}
                <StatisticCard title='Schichten Gesamt' value={allFlattenedShifts.length}/>
                <StatisticCard title='Zugewiesene Schichten' value={assignedFlattenedShifts.length}/>
                <StatisticCard title='Offene Schichten Gesamt' value={unassignedFlattenedShifts.length}/>
                <StatisticCard
                    title='Zuweisungsquote'
                    value={<span className={assignmentRate < 100 ? 'text-red-500' : 'text-green-500'}>{assignmentRate.toFixed(1)}%</span>}
                />

                <StatisticCard title='Ordner Gesamt' value={mitarbeiterStats.totalMitarbeiter}/>
                <StatisticCard title='Ordner ohne Zuweisung' value={unassignedMitarbeiter.length}/>
                <StatisticCard
                    title='Durchschn. Schichten/Ordner'
                    value={averageShiftsPerAssignedMitarbeiter.toFixed(2)}
                />
                <StatisticCard
                    title='Theoretische Ordner-Kapazität'
                    value={`${totalMitarbeiterCapacity} Schichten`}
                />

                {/* Parkschein-Statistiken */}
                <StatisticCard
                    title='Parkschein abgegeben (Gesamt)'
                    value={
                        assignedFlattenedShifts.filter(shift => shift.parkausweisAbgegeben).length
                    }
                />
                <StatisticCard
                    title='Parkschein nicht abgegeben'
                    value={
                        assignedFlattenedShifts.filter(shift => !shift.parkausweisAbgegeben).length
                    }
                />
                <StatisticCard
                    title='Parkschein erhalten (Gesamt)'
                    value={
                        assignedFlattenedShifts.filter(shift => shift.parkausweisErhalten).length
                    }
                />
                <StatisticCard
                    title='Parkschein nicht erhalten'
                    value={
                        assignedFlattenedShifts.filter(shift => !shift.parkausweisErhalten).length
                    }
                />
            </div>

            <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mt-4'>
                {/* Bedarf und Team-Statistiken */}
                <StatisticCard
                    title="Bedarf an Ordner"
                    value={
                        <>
                            {Object.entries(mitarbeiterBedarfProTeam)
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
                            <div className="stat-value">
                                <span className={totalMitarbeiterBedarf > 0 ? 'text-red-500' : 'text-green-500'}>
                                    <strong>Gesamt: </strong>
                                    {totalMitarbeiterBedarf}
                                </span>
                            </div>
                        </>
                    }
                />
                <StatisticCard
                    title="Offene Schichten pro Team"
                    value={
                        <>
                            {Object.entries(unzugewieseneSchichtenProTeam)
                                .sort(([teamA], [teamB]) => teamA.localeCompare(teamB))
                                .map(([team, anzahl]) => (
                                    <div key={team} className="stat-value text-red-500">
                                        <strong>{team || 'Nicht zugewiesen'}:</strong> {anzahl}
                                    </div>
                                ))}
                            <div className="stat-value text-red-500">
                                <strong>Gesamt: </strong>
                                {unassignedFlattenedShifts.length}
                            </div>
                        </>
                    }
                />
                <StatisticCard
                    title="Ordner pro Team"
                    value={Object.entries(mitarbeiterStats.mitarbeiterProTeam)
                        .sort(([teamA], [teamB]) => teamA.localeCompare(teamB))
                        .map(([team, anzahl]) => (
                            <div key={team} className="stat-value">
                                <strong>{team || 'Nicht zugewiesen'}:</strong> {anzahl}
                            </div>
                        ))}
                />
                <StatisticCard
                    title="Schichten pro Team"
                    value={Object.entries(positionStats.positionenProTeam)
                        .sort(([teamA], [teamB]) => teamA.localeCompare(teamB))
                        .map(([team, anzahl]) => (
                            <div key={team} className="stat-value">
                                <strong>{team || 'Nicht zugewiesen'}:</strong> {anzahl}
                            </div>
                        ))}
                />
            </div>

            <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mt-4'>
                {/* Spezialisierte Positionen */}
                <StatisticCard title='Ordner mit Extraschicht' value={mitarbeiterStats.mitarbeiterMitExtraschicht}/>
                <StatisticCard title='Ordner mit Funkschulung' value={mitarbeiterStats.mitarbeiterMitFunkMitarbeiter}/>
                <StatisticCard title='Ordner als Räumungshelfer' value={mitarbeiterStats.mitarbeiterMitRaeumungsposition}/>
                <StatisticCard title='Ordner als Älteste' value={mitarbeiterStats.mitarbeiterMitElder}/>
                <StatisticCard title='Positionen mit Räumungs-Tag' value={anzahlEindeutigerRaeumungspositionen}/>
                <StatisticCard title='Positionen mit Funk-Tag' value={anzahlEindeutigerFunkPositionen}/>
                <StatisticCard title='Positionen mit Elder-Tag' value={anzahlEindeutigerElderPositionen}/>
            </div>

            {/* NEUE STATISTIK: Schichten pro Wochentag Detailansicht */}
            <div className='card rounded-lg my-4 border'>
                <div className='card-title p-2 bg-base-300/10 rounded-t-lg'>Schichten pro Wochentag</div>
                <div className='card-body p-4'>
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
