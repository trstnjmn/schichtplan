'use client';

import React, {useEffect, useState} from 'react';
import {Position, PositionenTableProps} from "@/app/lib/types";
import {TeamHeader} from "@/app/components/Icons";
import {useRouter} from "next/navigation";
import {auth} from "@/app/lib/firebase";

const Parkausweise: React.FC<PositionenTableProps> = ({ positionenListe, mitarbeiterListe, teamFilterPositionen }) => {
    const [isAdmin, setIsAdmin] = useState(false);
    const [dayFilter, setDayFilter] = useState<string | null>(null); // 'Freitag', 'Samstag', 'Sonntag', or null for all

    const router = useRouter();

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((user) => {
            if (user) {
                setIsAdmin(true);
            } else {
                setIsAdmin(false);
            }
        });

        return () => unsubscribe();
    }, [router]);

    // Filtert Positionen basierend auf dem Team-Filter
    const gefiltertePositionenNachTeam = positionenListe.filter(position =>
        !teamFilterPositionen || position.team === teamFilterPositionen
    );

    // Filtert und sortiert die Früh-Positionen basierend auf Team und Tag
    const fruehPositionen = gefiltertePositionenNachTeam
        .filter(position => {
            // Filtert Positionen, deren 'von' Zeit vor 07:31 liegt
            if (position.von) {
                const [hours, minutes] = position.von.split(':').map(Number);
                return hours < 7 || (hours === 7 && minutes <= 30);
            }
            return false; // Wenn 'von' nicht definiert ist, wird es herausgefiltert
        })
        .filter(position => {
            if (!dayFilter) return true; // Wenn kein Tagesfilter ausgewählt ist, alle anzeigen
            return position.schicht?.toLowerCase().includes(dayFilter.toLowerCase());
        })
        .sort((a, b) => {
            const dayOrder = ['Freitag', 'Samstag', 'Sonntag'];
            const aDayMatch = a.schicht?.match(/(Freitag|Samstag|Sonntag)/i);
            const bDayMatch = b.schicht?.match(/(Samstag|Sonntag|Freitag)/i);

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

    const freitagFruehPositionenProTeam: { [team: string]: number } = {};
    fruehPositionen.forEach(position => {
        if (position.schicht?.toLowerCase().includes('freitag')) {
            freitagFruehPositionenProTeam[position.team] =
                (freitagFruehPositionenProTeam[position.team] || 0) + 1;
        }
    });

    /**
     * Finds the assigned employee name for a given position.
     * @param position The position object.
     * @returns The name of the assigned employee or "Nicht zugewiesen".
     */
    const getAssignedMitarbeiterName = (position: Position): string => {
        const zugewiesenerMitarbeiter = mitarbeiterListe.find(mitarbeiter => {
            const tage = ['Freitag', 'Samstag', 'Sonntag'];
            for (const tag of tage) {
                for (let i = 1; i <= (mitarbeiter.extraschicht ? 3 : 1); i++) {
                    const zuweisungsFeld = `${tag.toLowerCase()}Zuweisung${i}`;
                    const zuweisung = (mitarbeiter as never)[zuweisungsFeld] as Position | null;
                    if (zuweisung && zuweisung.positionsId === position.positionsId) {
                        return true;
                    }
                }
            }
            return false;
        });
        return zugewiesenerMitarbeiter ? zugewiesenerMitarbeiter.name : "Nicht zugewiesen";
    };

    /**
     * Downloads the current table data as CSV or TSV.
     * @param format The desired file format ('csv' or 'tsv').
     */
    const downloadTable = (format: 'csv' | 'tsv') => {
        if (fruehPositionen.length === 0) {
            return;
        }

        const delimiter = format === 'csv' ? ',' : '\t';
        const fileExtension = format === 'csv' ? 'csv' : 'tsv';
        const filename = `Parkausweise ${dayFilter ? dayFilter.toLowerCase() + '_' : ''}${new Date().toLocaleDateString('de-DE').replace(/\./g, '-')}.${fileExtension}`;
        const headers = ["Position", "Schicht", "Ordner", "Team", "Ausgegeben"];
        const dataRows = [
            headers.join(delimiter)
        ];

        fruehPositionen.forEach(position => {
            const zugewiesenerMitarbeiterName = getAssignedMitarbeiterName(position);

            const rowData = [
                position.position,
                position.schicht,
                zugewiesenerMitarbeiterName,
                position.team
            ];
            dataRows.push(rowData.join(delimiter));
        });

        const fileData = [...dataRows].join("\n");
        const blob = new Blob([fileData], { type: `text/${fileExtension};charset=utf-8;` });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.setAttribute("href", url);
        a.setAttribute("download", filename);
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    };

    return (
        <>
            {isAdmin && (
                <div className='card rounded-lg my-4'>
                    {Object.keys(freitagFruehPositionenProTeam).length > 0 && (
                        <div className='overflow-x-auto w-full rounded-lg'>
                            <table className='table-striped table'>
                                <thead>
                                <tr className='bg-base-300/20 card-title mb-2.5 rounded-lg'>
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
                                    <td>Hauptordner</td>
                                    <td>6</td>
                                </tr>
                                <tr>
                                    <td>Admin Team</td>
                                    <td>3</td>
                                </tr>
                                <tr className='font-bold'>
                                    <td>Gesamt</td>
                                    <td>
                                        {Object.values(freitagFruehPositionenProTeam).reduce((summe, anzahl) => summe + anzahl, 0) +
                                            3 /* Aufseher */ +
                                            3 /* Admin Team */ +
                                            6 /* Hauptordner */}
                                    </td>
                                </tr>
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* Day Filter Buttons */}
            <div className='flex flex-wrap gap-4 items-center mb-4'>
                <button
                    className={`btn ${dayFilter === null ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setDayFilter(null)}
                >
                    Alle Tage
                </button>
                <button
                    className={`btn ${dayFilter === 'Freitag' ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setDayFilter('Freitag')}
                >
                    Freitag
                </button>
                <button
                    className={`btn ${dayFilter === 'Samstag' ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setDayFilter('Samstag')}
                >
                    Samstag
                </button>
                <button
                    className={`btn ${dayFilter === 'Sonntag' ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setDayFilter('Sonntag')}
                >
                    Sonntag
                </button>
                {isAdmin && (
                    <button
                        className='btn btn-primary'
                        onClick={() => downloadTable('tsv')}>
                        Als Tabelle herunterladen
                    </button>
                )}
            </div>
            <div className='card rounded-lg my-4 border'>
                <div className='overflow-x-auto w-full rounded-lg'>
                    <table className='table-striped table'>
                        <thead>
                        <tr className='bg-base-300/20 card-title mb-2.5 rounded-lg'>
                            <th>Position</th>
                            <th className='hidden md:table-cell'>Ordner</th>
                            <th className='hidden md:table-cell'>Team</th>
                        </tr>
                        </thead>
                        <tbody>
                        {fruehPositionen.map(position => {
                            const zugewiesenerMitarbeiterName = getAssignedMitarbeiterName(position);

                            return (
                                <tr key={position.positionsId}>
                                    <td>
                                        {position.position} ({position.schicht}, {position.von}-{position.bis})
                                        <div className='md:hidden md:mb-1 flex flex-row gap-2 mt-2'>
                                            {zugewiesenerMitarbeiterName !== "Nicht zugewiesen" ? (
                                                <span
                                                    className='badge badge-outline badge-success'>{zugewiesenerMitarbeiterName}</span>
                                            ) : (
                                                <span
                                                    className='badge badge-outline badge-error'>Nicht zugewiesen</span>
                                            )}
                                            <TeamHeader  teamHeader={position.team}/>
                                        </div>
                                    </td>
                                    {zugewiesenerMitarbeiterName !== "Nicht zugewiesen" ? (
                                        <td className='hidden md:table-cell'><span
                                            className='badge badge-outline badge-success'>{zugewiesenerMitarbeiterName}</span>
                                        </td>
                                    ) : (
                                        <td className='hidden md:table-cell'><span
                                            className='badge badge-outline badge-error'>Nicht zugewiesen</span>
                                        </td>
                                    )}
                                    <td className='hidden md:table-cell'><TeamHeader  teamHeader={position.team}/></td>
                                </tr>
                            );
                        })}
                        {fruehPositionen.length === 0 && (
                            <tr>
                                <td colSpan={3} className='text-center'>Keine Früh-Positionen für das ausgewählte Team oder den ausgewählten Tag vorhanden.</td>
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