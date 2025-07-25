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
        acc.mitarbeiterProTeam[mitarbeiter.team] = (acc.mitarbeiterProTeam[mitarbeiter.team] || 0) + 1;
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

        acc.positionenProTeam[position.team] = (acc.positionenProTeam[position.team] || 0) + 1;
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
                for (let i = 1; i <= (mitarbeiter.extraschicht ? 3 : 1); i++) {
                    const zuweisungsFeld = `${tag.toLowerCase()}Zuweisung${i}`;
                    const zuweisung = mitarbeiter[zuweisungsFeld] as Position | null;
                    if (zuweisung && zuweisung.positionsId === position.positionsId) {
                        return true;
                    }
                }
            }
            return false;
        });
    });

    const unzugewiesenePositionenProTeam = unzugewiesenePositionen.reduce((acc, position) => {
        acc[position.team] = (acc[position.team] || 0) + 1;
        return acc;
    }, {} as { [key: string]: number });

    // --- Calculate Mitarbeiter Bedarf ---
    const mitarbeiterBedarfProTeam = Object.entries(unzugewiesenePositionenProTeam).reduce((acc, [team, anzahl]) => {
        acc[team] = Math.ceil(anzahl / 3);
        return acc;
    }, {} as { [key: string]: number });

    const totalMitarbeiterBedarf = Math.ceil(unzugewiesenePositionen.length / 3);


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
                            <div className="stat-value text-red-500"><strong>Gesamt:</strong>{unzugewiesenePositionen.length}</div>
                        </>
                    }
                />
                <StatisticCard
                    title="Bedarf an Mitarbeitern"
                    value={
                        <>
                            {Object.entries(mitarbeiterBedarfProTeam).map(([team, anzahl]) => (
                                <div key={team} className="stat-value text-red-500"><strong>{team || 'Nicht zugewiesen'}:</strong> {anzahl}</div>
                            ))}
                            <div className="stat-value text-red-500"><strong>Gesamt:</strong>{totalMitarbeiterBedarf}</div>
                        </>
                    }
                />
            </div>
        </>
    );
};

export default MitarbeiterStatistik;
