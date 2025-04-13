'use client';

import React from 'react';
import { MitarbeiterMitZuweisungen, Position } from "@/app/lib/types";

interface MitarbeiterStatistikProps {
    mitarbeiterListe: MitarbeiterMitZuweisungen[];
    positionenListe: Position[];
}

const MitarbeiterStatistik: React.FC<MitarbeiterStatistikProps> = ({ mitarbeiterListe, positionenListe }) => {
    // Mitarbeiter Statistiken
    const totalMitarbeiter = mitarbeiterListe.length;
    const mitarbeiterMitExtraschicht = mitarbeiterListe.filter(m => m.extraschicht).length;
    const mitarbeiterMitFunkMitarbeiter = mitarbeiterListe.filter(m => m.funk).length;
    const mitarbeiterMitRaeumungsposition = mitarbeiterListe.filter(m => m.raeumungsposition).length;
    const teamsMitarbeiter = [...new Set(mitarbeiterListe.map(m => m.team))];
    const anzahlTeamsMitarbeiter = teamsMitarbeiter.length;
    const mitarbeiterProTeam = mitarbeiterListe.reduce((acc, mitarbeiter) => {
        acc[mitarbeiter.team] = (acc[mitarbeiter.team] || 0) + 1;
        return acc;
    }, {} as { [key: string]: number });

    // Positionen Statistiken
    const totalPositionen = positionenListe.length;

    // Gruppiere Positionen nach Position Name
    const positionenNachName = positionenListe.reduce((acc, position) => {
        acc[position.position] = acc[position.position] || [];
        acc[position.position].push(position);
        return acc;
    }, {} as { [key: string]: Position[] });

    // Zähle eindeutige Positionen mit Funk
    let anzahlEindeutigerFunkPositionen = 0;
    for (const positionName in positionenNachName) {
        if (positionenNachName[positionName].some(p => p.funk)) {
            anzahlEindeutigerFunkPositionen++;
        }
    }

    // Zähle eindeutige Räumungspositionen
    let anzahlEindeutigerRaeumungspositionen = 0;
    for (const positionName in positionenNachName) {
        if (positionenNachName[positionName].some(p => p.raeumungsposition)) {
            anzahlEindeutigerRaeumungspositionen++;
        }
    }

    const teamsPositionen = [...new Set(positionenListe.map(p => p.team))];
    const anzahlTeamsPositionen = teamsPositionen.length;
    const positionenProTeam = positionenListe.reduce((acc, position) => {
        acc[position.team] = (acc[position.team] || 0) + 1;
        return acc;
    }, {} as { [key: string]: number });

    return (

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="stats mb-4 stats-vertical">
                <div className="stat place-items-center">
                    <div className="stat-title">Gesamte Mitarbeiter</div>
                    <div className="stat-value">{totalMitarbeiter}</div>
                </div>
                <div className="stat place-items-center">
                    <div className="stat-title">Mitarbeiter mit Extraschicht</div>
                    <div className="stat-value">{mitarbeiterMitExtraschicht}</div>
                </div>
                <div className="stat place-items-center">
                    <div className="stat-title">Mitarbeiter mit Funk</div>
                    <div className="stat-value">{mitarbeiterMitFunkMitarbeiter}</div>
                </div>
                <div className="stat place-items-center">
                    <div className="stat-title">Mitarbeiter mit Räumungsposition</div>
                    <div className="stat-value">{mitarbeiterMitRaeumungsposition}</div>
                </div>
                <div className="stat place-items-center">
                    <div className="stat-title">Anzahl der Teams (Mitarbeiter)</div>
                    <div className="stat-value">{anzahlTeamsMitarbeiter}</div>
                </div>
            </div>

            <div className="stats mb-4 stats-vertical">
                <div className="stat place-items-center">
                    <div className="stat-title">Gesamte Positionen</div>
                    <div className="stat-value">{totalPositionen}</div>
                </div>
                <div className="stat place-items-center">
                    <div className="stat-title">Räumungsposition</div>
                    <div className="stat-value">{anzahlEindeutigerRaeumungspositionen}</div>
                </div>
                <div className="stat place-items-center">
                    <div className="stat-title">FunkPositionen</div>
                    <div className="stat-value">{anzahlEindeutigerFunkPositionen}</div>
                </div>
                <div className="stat place-items-center">
                    <div className="stat-title">Anzahl der Teams (Positionen)</div>
                    <div className="stat-value">{anzahlTeamsPositionen}</div>
                </div>
            </div>

            <div className="stats  mb-4 stats-vertical">
                <div className="stat place-items-center">
                    <div className="stat-title">Mitarbeiter pro Team</div>
                    <div>
                        {Object.entries(mitarbeiterProTeam).map(([team, anzahl]) => (
                            <div key={team} className="stat-value">{team}: {anzahl}</div>
                        ))}
                    </div>
                </div>
                <div className="stat place-items-center">
                    <div className="stat-title">Positionen pro Team</div>
                    <div>
                        {Object.entries(positionenProTeam).map(([team, anzahl]) => (
                            <div key={team} className="stat-value">{team}: {anzahl}</div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MitarbeiterStatistik;