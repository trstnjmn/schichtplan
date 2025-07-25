'use client';

import React from 'react';
import { MitarbeiterMitZuweisungen, Position } from "@/app/lib/types";
import {StatisticCard} from "@/app/components/StatisticCard";

interface MitarbeiterStatistikProps {
    mitarbeiterListe: MitarbeiterMitZuweisungen[];
    positionenListe: Position[];
}

const MitarbeiterStatistik: React.FC<MitarbeiterStatistikProps> = ({ mitarbeiterListe, positionenListe }) => {

    // --- Mitarbeiter Statistiken ---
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
        if (mitarbeiter.elder) { // Add elder count
            acc.mitarbeiterMitElder++;
        }
        // Ensure team exists, handle potential null/undefined team
        const teamName = mitarbeiter.team || 'Nicht zugewiesen';
        acc.mitarbeiterProTeam[teamName] = (acc.mitarbeiterProTeam[teamName] || 0) + 1;
        return acc;
    }, {
        totalMitarbeiter: 0,
        mitarbeiterMitExtraschicht: 0,
        mitarbeiterMitFunkMitarbeiter: 0,
        mitarbeiterMitRaeumungsposition: 0,
        mitarbeiterMitElder: 0, // Initialize elder count
        mitarbeiterProTeam: {} as { [key: string]: number }
    });

    // --- Positionen Statistiken ---
    const positionStats = positionenListe.reduce((acc, position) => {
        acc.totalPositionen++;

        // Group positions by name to count unique funk/raeumungsposition/elder
        if (!acc.positionenNachName[position.position]) {
            acc.positionenNachName[position.position] = {
                hasFunk: false,
                hasRaeumungsposition: false,
                hasElder: false // Initialize hasElder
            };
        }
        if (position.funk) {
            acc.positionenNachName[position.position].hasFunk = true;
        }
        if (position.raeumungsposition) {
            acc.positionenNachName[position.position].hasRaeumungsposition = true;
        }
        if (position.elder) { // Track if position has elder requirement
            acc.positionenNachName[position.position].hasElder = true;
        }
        // Ensure team exists, handle potential null/undefined team
        const teamName = position.team || 'Nicht zugewiesen';
        acc.positionenProTeam[teamName] = (acc.positionenProTeam[teamName] || 0) + 1;
        return acc;
    }, {
        totalPositionen: 0,
        positionenNachName: {} as { [key: string]: { hasFunk: boolean, hasRaeumungsposition: boolean, hasElder: boolean } },
        positionenProTeam: {} as { [key: string]: number }
    });

    // Calculate unique funk, räumungsposition, and elder based on grouped data
    const anzahlEindeutigerFunkPositionen = Object.values(positionStats.positionenNachName).filter(p => p.hasFunk).length;
    const anzahlEindeutigerRaeumungspositionen = Object.values(positionStats.positionenNachName).filter(p => p.hasRaeumungsposition).length;
    const anzahlEindeutigerElderPositionen = Object.values(positionStats.positionenNachName).filter(p => p.hasElder).length; // Calculate unique elder positions

    // --- Calculate Unassigned Positions and by Team ---
    const unzugewiesenePositionen = positionenListe.filter(position => {
        return !mitarbeiterListe.some(mitarbeiter => {
            const tage = ['Freitag', 'Samstag', 'Sonntag'];
            for (const tag of tage) {
                // The original loop for assignments: up to 3 for extraschicht, 1 otherwise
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

    // --- Calculate Mitarbeiter Bedarf (Final Revised Logic) ---
    // Collect all unique team names from both mitarbeiterListe and positionenListe
    const allTeams = new Set([...Object.keys(mitarbeiterStats.mitarbeiterProTeam), ...Object.keys(positionStats.positionenProTeam)]);

    const mitarbeiterBedarfProTeam: { [key: string]: number } = {};
    let totalMitarbeiterBedarf = 0;

    allTeams.forEach(team => {
        // If there are no unassigned shifts for this team, then no need for additional staff
        if ((unzugewiesenePositionenProTeam[team] || 0) === 0) {
            mitarbeiterBedarfProTeam[team] = 0;
            // No need to add to totalMitarbeiterBedarf as it's 0
            return; // Skip further calculation for this team
        }

        const anzahlPositionenInTeam = positionStats.positionenProTeam[team] || 0;

        // Calculate shifts covered by existing staff in this team
        const mitarbeiterMitExtraschichtInTeam = mitarbeiterListe.filter(m => (m.team || 'Nicht zugewiesen') === team && m.extraschicht).length;
        // The total staff in this team (regular + extra-shift)
        const totalMitarbeiterInTeam = mitarbeiterStats.mitarbeiterProTeam[team] || 0;
        // Staff without extra shift = total staff - staff with extra shift
        const mitarbeiterOhneExtraschichtInTeam = totalMitarbeiterInTeam - mitarbeiterMitExtraschichtInTeam;

        const shiftsCoveredByExisting =
            (mitarbeiterMitExtraschichtInTeam * 3.5) +
            (mitarbeiterOhneExtraschichtInTeam * 3);

        const netShiftsNeeded = anzahlPositionenInTeam - shiftsCoveredByExisting;

        let additionalMitarbeiterNeeded = 0;
        if (netShiftsNeeded > 0) {
            // If shifts are needed, calculate how many 'regular' employees (3 shifts) are required
            additionalMitarbeiterNeeded = Math.ceil(netShiftsNeeded / 3);
        } else if (netShiftsNeeded < 0) {
            // If there's a surplus of shifts covered, calculate the equivalent 'regular' employees (3 shifts) surplus
            additionalMitarbeiterNeeded = Math.floor(netShiftsNeeded / 3); // This will be a negative number
        }

        mitarbeiterBedarfProTeam[team] = additionalMitarbeiterNeeded;
        totalMitarbeiterBedarf += additionalMitarbeiterNeeded;
    });

    return (
        <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 my-4">
                <StatisticCard title="Ordner Gesamt" value={mitarbeiterStats.totalMitarbeiter} />
                <StatisticCard title="Ordner mit Extraschicht" value={mitarbeiterStats.mitarbeiterMitExtraschicht} />
                <StatisticCard title="Ordner mit Funkschulung" value={mitarbeiterStats.mitarbeiterMitFunkMitarbeiter} />
                <StatisticCard title="Räumungsordner" value={mitarbeiterStats.mitarbeiterMitRaeumungsposition} />
                <StatisticCard title="Ältester Ordner" value={mitarbeiterStats.mitarbeiterMitElder} /> {/* New Elder Statistic */}
                <StatisticCard title="Schichten Gesamt" value={positionStats.totalPositionen} />
                <StatisticCard title="Räumungsposition Gesamt" value={anzahlEindeutigerRaeumungspositionen} />
                <StatisticCard title="Funkpositionen Gesamt" value={anzahlEindeutigerFunkPositionen} />
                <StatisticCard title="Ältester Positionen Gesamt" value={anzahlEindeutigerElderPositionen} /> {/* New Elder Position Statistic */}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
                <StatisticCard
                    title="Ordner pro Team"
                    value={
                        Object.entries(mitarbeiterStats.mitarbeiterProTeam).map(([team, anzahl]) => (
                            <div key={team} className="stat-value"><strong>{team || 'Nicht zugewiesen'}:</strong> {anzahl}</div>
                        ))
                    }
                />
                <StatisticCard
                    title="Schichten pro Team"
                    value={
                        Object.entries(positionStats.positionenProTeam).map(([team, anzahl]) => (
                            <div key={team} className="stat-value"><strong>{team || 'Nicht zugewiesen'}:</strong> {anzahl}</div>
                        ))
                    }
                />
                <StatisticCard
                    title="Nicht zugewiesene Schichten"
                    value={
                        <>
                            {Object.entries(unzugewiesenePositionenProTeam).map(([team, anzahl]) => (
                                <div key={team} className="stat-value text-red-500"><strong>{team || 'Nicht zugewiesen'}:</strong> {anzahl}</div>
                            ))}
                            <div className="stat-value text-red-500"><strong>Gesamt: </strong>{unzugewiesenePositionen.length}</div>
                        </>
                    }
                />
                <StatisticCard
                    title="Bedarf an Mitarbeitern"
                    value={
                        <>
                            {Object.entries(mitarbeiterBedarfProTeam).map(([team, anzahl]) => (
                                <div key={team} className={`stat-value ${anzahl > 0 ? 'text-red-500' : 'text-green-500'}`}>
                                    <strong>{team || 'Nicht zugewiesen'}:</strong> {anzahl > 0 ? `${anzahl}` : anzahl}
                                </div>
                            ))}
                            <div className="stat-value">
                                <span className={totalMitarbeiterBedarf > 0 ? 'text-red-500' : 'text-green-500'}>
                                    <strong>Gesamt: </strong>{totalMitarbeiterBedarf > 0 ? `${totalMitarbeiterBedarf}` : totalMitarbeiterBedarf}
                                </span>
                            </div>
                        </>
                    }
                />
            </div>
        </>
    );
};

export default MitarbeiterStatistik;
