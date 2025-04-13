'use client';

import React from 'react';
import { Position } from "@/app/lib/types";
import { MitarbeiterMitZuweisungen } from '@/app/lib/types';

interface RaeumungsPositionenTableProps {
    positionenListe: Position[];
    mitarbeiterListe: MitarbeiterMitZuweisungen[];
}

const RaeumungsPositionenTable: React.FC<RaeumungsPositionenTableProps> = ({ positionenListe, mitarbeiterListe }) => {
    const raeumungsPositionen = positionenListe
        .filter(position => position.raeumungsposition)
        .sort((a, b) => {
            const aString = `${a.position} (${a.schicht}, ${a.von}`;
            const bString = `${b.position} (${b.schicht}, ${b.von}`;
            return aString.localeCompare(bString);
        });

    return (
        <div className="w-full rounded-lg pb-2">
            <div className="overflow-x-auto">
                <table className="table">
                    <thead>
                    <tr className="border-0 bg-base-300/20 *:first:rounded-s-md *:last:rounded-e-md">
                        <th>Räumungsposition</th>
                        <th>Position</th>
                        <th>Räumungsordner</th>
                    </tr>
                    </thead>
                    <tbody>
                    {raeumungsPositionen.map(position => {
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
                                <td>{position.details}</td>
                                <td>{position.position} ({position.schicht}, {position.von}-{position.bis})</td>
                                {zugewiesenerMitarbeiter ? (
                                    <td><span className="badge badge-soft badge-success text-xs">{zugewiesenerMitarbeiterName}</span>
                                    </td>
                                ) : (
                                    <td><span className="badge badge-soft badge-error text-xs">Nicht zugewiesen</span></td>
                                )}

                            </tr>
                        );
                    })}
                    {raeumungsPositionen.length === 0 && (
                        <tr>
                            <td colSpan={2} className="text-center">Keine Räumungspositionen vorhanden.</td>
                        </tr>
                    )}
                    </tbody>
                </table>
            </div>

        </div>
    );
};

export default RaeumungsPositionenTable;