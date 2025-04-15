'use client';

import React from 'react';
import {Position, PositionenTableProps} from "@/app/lib/types";
import {TeamHeader} from "@/app/components/Icons";

const Parkausweise: React.FC<PositionenTableProps> = ({ positionenListe, mitarbeiterListe, teamFilterPositionen }) => {
    const gefiltertePositionenNachTeam = positionenListe.filter(position =>
        !teamFilterPositionen || position.team === teamFilterPositionen
    );



    const fruehPositionen = gefiltertePositionenNachTeam
        .filter(position => position.schicht?.toLowerCase().includes('früh'))
        .sort((a, b) => {
            const dayOrder = ['Freitag', 'Samstag', 'Sonntag'];
            const aDayMatch = a.schicht?.match(/(Freitag|Samstag|Sonntag)/i);
            const bDayMatch = b.schicht?.match(/(Freitag|Samstag|Sonntag)/i);

            const aDay = aDayMatch ? aDayMatch[0] : '';
            const bDay = bDayMatch ? bDayMatch[0] : '';

            const dayComparison = dayOrder.indexOf(aDay) - dayOrder.indexOf(bDay);
            if (dayComparison !== 0) {
                return dayComparison;
            }

            // Sekundäre Sortierung nach der ursprünglichen Logik (Position, Schicht, Von)
            const aString = `${a.position} (${a.schicht || ''}, ${a.von || ''}`;
            const bString = `${b.position} (${b.schicht || ''}, ${b.von || ''}`;
            return aString.localeCompare(bString);
        });

    return (
        <>
            <h3 className="text-base-content text-2xl my-4">Parkausweise:</h3>
            <div className="w-full rounded-lg pb-2">
                <div className="overflow-x-auto">
                    <table className="table">
                        <thead>
                        <tr className="border-0 bg-base-300/20 *:first:rounded-s-md *:last:rounded-e-md">
                            <th>Position</th>
                            <th>Ordner</th>
                            <th>Team</th>
                        </tr>
                        </thead>
                        <tbody>
                        {fruehPositionen.map(position => {
                            let zugewiesenerMitarbeiterName: string | null = null;
                            const zugewiesenerMitarbeiter = mitarbeiterListe.find(mitarbeiter => {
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
                            if (zugewiesenerMitarbeiter) {
                                zugewiesenerMitarbeiterName = zugewiesenerMitarbeiter.name;
                            }

                            return (
                                <tr key={position.positionsId}>
                                    <td>{position.position} ({position.schicht}, {position.von}-{position.bis})</td>
                                    {zugewiesenerMitarbeiter ? (
                                        <td><span
                                            className="badge badge-soft badge-success text-xs">{zugewiesenerMitarbeiterName}</span>
                                        </td>
                                    ) : (
                                        <td><span
                                            className="badge badge-soft badge-error text-xs">Nicht zugewiesen</span>
                                        </td>
                                    )}
                                    <td><TeamHeader  teamHeader={position.team}/></td>
                                </tr>
                            );
                        })}
                        {fruehPositionen.length === 0 && (
                            <tr>
                                <td colSpan={3} className="text-center">Keine Früh-Positionen für das ausgewählte Team
                                    vorhanden.
                                </td>
                            </tr>
                        )}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
};

export default Parkausweise;