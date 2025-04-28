'use client';

import React, {useEffect, useState} from 'react';
import {Position, PositionenTableProps} from "@/app/lib/types";
import {TeamHeader} from "@/app/components/Icons";
import {useRouter} from "next/navigation";
import {auth} from "@/app/lib/firebase";

const Parkausweise: React.FC<PositionenTableProps> = ({ positionenListe, mitarbeiterListe, teamFilterPositionen }) => {
    const [isAdmin, setIsAdmin] = useState(false);

    const router = useRouter();

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((user) => {
            if (user) {
                setIsAdmin(true);
            } else {
                setIsAdmin(false);
            }
        });

        // Cleanup-Funktion, um den Listener zu entfernen, wenn die Komponente unmounted wird
        return () => unsubscribe();
    }, [router]);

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

            const aString = `${a.position} (${a.schicht || ''}, ${a.von || ''})`;
            const bString = `${b.position} (${b.schicht || ''}, ${b.von || ''})`;
            return aString.localeCompare(bString);
        });

    // Berechnung der Früh-Positionen pro Team am Freitag
    const freitagFruehPositionenProTeam: { [team: string]: number } = {};
    fruehPositionen.forEach(position => {
        if (position.schicht?.toLowerCase().includes('freitag')) {
            freitagFruehPositionenProTeam[position.team] =
                (freitagFruehPositionenProTeam[position.team] || 0) + 1;
        }
    });

    return (
        <div>
            {isAdmin && (
                <div>
                    {Object.keys(freitagFruehPositionenProTeam).length > 0 && (
                    <div className="w-full rounded-lg mt-4 pb-2">
                        <h4 className="text-base-content text-lg mb-2">Anzahl der Parkausweise:</h4>
                        <div className="overflow-x-auto">
                            <table className="table">
                                <thead>
                                <tr className="border-0 bg-base-300/20 *:first:rounded-s-md *:last:rounded-e-md">
                                    <th>Team</th>
                                    <th>Anzahl</th>
                                </tr>
                                </thead>
                                <tbody>
                                {Object.entries(freitagFruehPositionenProTeam).map(([team, anzahl]) => (
                                    <tr key={team}>
                                        <td><TeamHeader teamHeader={team} /></td>
                                        <td>{anzahl}</td>
                                    </tr>
                                ))}
                                <tr>
                                    <td>Aufseher</td>
                                    <td>3</td>
                                </tr>
                                <tr>
                                    <td>Admin Team</td>
                                    <td>3</td>
                                </tr>
                                {Object.keys(freitagFruehPositionenProTeam).map(team => (
                                    <tr key={`hauptordner-${team}`}>
                                        <td>Hauptordner ({team})</td>
                                        <td>2</td>
                                    </tr>
                                ))}
                                <tr className="font-bold">
                                    <td>Gesamt</td>
                                    <td>
                                        {Object.values(freitagFruehPositionenProTeam).reduce((summe, anzahl) => summe + anzahl, 0) +
                                            3 /* Aufseher */ +
                                            3 /* Admin Team */ +
                                            Object.keys(freitagFruehPositionenProTeam).length * 2 /* Hauptordner */}
                                    </td>
                                </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                    )}

                </div>
            )}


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
                                <td colSpan={3} className="text-center">Keine Früh-Positionen für das ausgewählte Team vorhanden.</td>
                            </tr>
                        )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default Parkausweise;