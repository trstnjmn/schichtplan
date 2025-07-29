'use client';

import React from 'react';
import { MitarbeiterMitZuweisungen, Position } from "@/app/lib/types";
import {StatisticCard} from "@/app/components/StatisticCard";

interface MitarbeiterStatistikProps {
    mitarbeiterListe: MitarbeiterMitZuweisungen[];
    positionenListe: Position[];
}

const MitarbeiterStatistik: React.FC<MitarbeiterStatistikProps> = ({ mitarbeiterListe, positionenListe }) => {
    const mitarbeiterStats = mitarbeiterListe.reduce((acc, mitarbeiter) => {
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

    const positionStats = positionenListe.reduce((acc, position) => {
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

    const anzahlEindeutigerFunkPositionen = Object.values(positionStats.positionenNachName).filter(p => p.hasFunk).length;
    const anzahlEindeutigerRaeumungspositionen = Object.values(positionStats.positionenNachName).filter(p => p.hasRaeumungsposition).length;

    const unzugewiesenePositionen = positionenListe.filter(position => {
        return !mitarbeiterListe.some(mitarbeiter => {
            const tage = ['Freitag', 'Samstag', 'Sonntag'];
            for (const tag of tage) {
                for (let i = 1; i <= (mitarbeiter.extraschicht ? 3 : 1); i++) {
                    const zuweisungsFeld = `${tag.toLowerCase()}Zuweisung${i}`;
                    const zuweisung = mitarbeiter[zuweisungsFeld as keyof MitarbeiterMitZuweisungen] as Position | null; // Type assertion
                    if (zuweisung && zuweisung.positionsId === position.positionsId) {
                        return true;
                    }
                }
            }
            return false;
        });
    });

    const unzugewiesenePositionenProTeam = unzugewiesenePositionen.reduce((acc, position) => {
        const teamName = position.team || 'Nicht zugewiesen';
        acc[teamName] = (acc[teamName] || 0) + 1;
        return acc;
    }, {} as { [key: string]: number });

    const allTeams = new Set([...Object.keys(mitarbeiterStats.mitarbeiterProTeam), ...Object.keys(positionStats.positionenProTeam)]);

    const mitarbeiterBedarfProTeam: { [key: string]: number } = {};
    let totalMitarbeiterBedarf = 0;

    allTeams.forEach(team => {
        if ((unzugewiesenePositionenProTeam[team] || 0) === 0) {
            mitarbeiterBedarfProTeam[team] = 0;
            return;
        }

        const anzahlPositionenInTeam = positionStats.positionenProTeam[team] || 0;
        const mitarbeiterMitExtraschichtInTeam = mitarbeiterListe.filter(m => (m.team || 'Nicht zugewiesen') === team && m.extraschicht).length;
        const totalMitarbeiterInTeam = mitarbeiterStats.mitarbeiterProTeam[team] || 0;
        const mitarbeiterOhneExtraschichtInTeam = totalMitarbeiterInTeam - mitarbeiterMitExtraschichtInTeam;
        const shiftsCoveredByExisting = (mitarbeiterMitExtraschichtInTeam * 3.8) + (mitarbeiterOhneExtraschichtInTeam * 3);
        const netShiftsNeeded = anzahlPositionenInTeam - shiftsCoveredByExisting;
        let additionalMitarbeiterNeeded = 0;
        if (netShiftsNeeded > 0) {
            additionalMitarbeiterNeeded = Math.ceil(netShiftsNeeded / 3);
        } else if (netShiftsNeeded < 0) {
            additionalMitarbeiterNeeded = Math.floor(netShiftsNeeded / 3);
        }
        mitarbeiterBedarfProTeam[team] = additionalMitarbeiterNeeded;
        totalMitarbeiterBedarf += additionalMitarbeiterNeeded;
    });

    return (
        <>
            <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4'>
                <StatisticCard
                    title="Bedarf an Ordner"
                    value={
                        <>
                            {Object.entries(mitarbeiterBedarfProTeam)
                                .sort(([teamA], [teamB]) => teamA.localeCompare(teamB))
                                .map(([team, anzahl]) => (
                                    <div
                                        key={team}
                                        className={`stat-value ${anzahl > 0 ? 'text-red-500' : 'text-green-500'}`}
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
                    title="Offene Schichten"
                    value={
                        <>
                            {Object.entries(unzugewiesenePositionenProTeam)
                                .sort(([teamA], [teamB]) => teamA.localeCompare(teamB))
                                .map(([team, anzahl]) => (
                                    <div key={team} className="stat-value text-red-500">
                                        <strong>{team || 'Nicht zugewiesen'}:</strong> {anzahl}
                                    </div>
                                ))}
                            <div className="stat-value text-red-500">
                                <strong>Gesamt: </strong>
                                {unzugewiesenePositionen.length}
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
                <StatisticCard title='Schichten Gesamt' value={positionStats.totalPositionen}/>
                <StatisticCard title='Ordner Gesamt' value={mitarbeiterStats.totalMitarbeiter}/>
                <StatisticCard title='Ordner mit Extraschicht' value={mitarbeiterStats.mitarbeiterMitExtraschicht}/>
                <StatisticCard title='Ordner mit Funkschulung' value={mitarbeiterStats.mitarbeiterMitFunkMitarbeiter}/>
                <StatisticCard title='Ordner als Räumungshelfer' value={mitarbeiterStats.mitarbeiterMitRaeumungsposition}/>
                <StatisticCard title='Räumungsposition Gesamt' value={anzahlEindeutigerRaeumungspositionen}/>
                <StatisticCard title='Funkpositionen Gesamt' value={anzahlEindeutigerFunkPositionen}/>
            </div>
        </>
    );
};

export default MitarbeiterStatistik;
