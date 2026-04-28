'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Position, PositionenTableProps } from "@/app/lib/types";
import {TeamHeader} from "@/app/components/Icons";
import {auth} from "@/app/lib/firebase";
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/app/lib/firebase';

const weekdaysOrder = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

interface ShiftInstance {
    positionDetails: Position;
    day: string;
    timeSlot: { von: string; bis: string };
    timeSlotKey: string;
}

const Parkausweise: React.FC<PositionenTableProps> = ({ positionenListe, mitarbeiterListe, teamFilterPositionen }) => {
    const [isAdmin, setIsAdmin] = useState(false);
    const [dayFilter, setDayFilter] = useState<string | null>(null);

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((user) => {
            setIsAdmin(!!user);
        });
        return () => unsubscribe();
    }, []);

    const getMinutesOfDay = (timeString: string): number => {
        if (!timeString) return 9999; // Fallback für ungültige Daten
        const [hours, minutes] = timeString.split(':').map(val => parseInt(val, 10));
        return hours * 60 + minutes;
    };

    const LIMIT_MINUTES = 7 * 60 + 30; // 07:30 Uhr = 450 Minuten

    const gefiltertePositionenNachTeam = useMemo(() => {
        return positionenListe.filter(position =>
            !teamFilterPositionen || position.team === teamFilterPositionen
        );
    }, [positionenListe, teamFilterPositionen]);

    const getAssignedMitarbeiterName = useCallback((position: Position, timeSlotKey: string): string => {
        if (!position.assignments || !position.positionsId) return "Nicht zugewiesen";

        const assignedMitarbeiterId = position.assignments[timeSlotKey];
        if (assignedMitarbeiterId && typeof assignedMitarbeiterId === 'string' && assignedMitarbeiterId !== '') {
            const mitarbeiter = mitarbeiterListe.find(m => m.mitarbeiterId === assignedMitarbeiterId);
            return mitarbeiter ? mitarbeiter.name : "Unbekannter Mitarbeiter";
        }
        return "Nicht zugewiesen";
    }, [mitarbeiterListe]);

    const earlyMorningShifts = useMemo(() => {
        const shifts: ShiftInstance[] = [];

        gefiltertePositionenNachTeam.forEach(position => {
            position.tags?.forEach(tag => {
                tag.timeSlots.forEach((timeSlot, index) => {
                    const startMinutes = getMinutesOfDay(timeSlot.von.trim());

                    const isEarlyMorning = startMinutes <= LIMIT_MINUTES;
                    const dayFilterMatch = !dayFilter || tag.tag.toLowerCase() === dayFilter.toLowerCase();

                    if (isEarlyMorning && dayFilterMatch) {
                        shifts.push({
                            positionDetails: position,
                            day: tag.tag,
                            timeSlot: timeSlot,
                            timeSlotKey: `${tag.tag}-${index}`
                        });
                    }
                });
            });
        });

        return shifts.sort((a, b) => {
            const dayComparison = weekdaysOrder.indexOf(a.day) - weekdaysOrder.indexOf(b.day);
            if (dayComparison !== 0) return dayComparison;
            return getMinutesOfDay(a.timeSlot.von) - getMinutesOfDay(b.timeSlot.von);
        });
    }, [gefiltertePositionenNachTeam, LIMIT_MINUTES, dayFilter]);

    const freitagFruehPositionenProTeam = useMemo(() => {
        const counts: { [team: string]: Set<string> } = {};

        earlyMorningShifts.forEach(shift => {
            if (shift.day.toLowerCase() === 'freitag') {
                const teamName = shift.positionDetails.team;
                if (!counts[teamName]) {
                    counts[teamName] = new Set();
                }
                // Wir speichern die ID im Set, damit jede Position nur 1x gezählt wird
                if (shift.positionDetails.positionsId) {
                    counts[teamName].add(shift.positionDetails.positionsId);
                }
            }
        });

        // Wir wandeln das Set in die Anzahl um
        const finalCounts: { [team: string]: number } = {};
        for (const team in counts) {
            finalCounts[team] = counts[team].size;
        }
        return finalCounts;
    }, [earlyMorningShifts]);

    const handleParkausweisAbgegebenToggle = useCallback(async (positionId: string, isChecked: boolean) => {
        try {
            const positionDocRef = doc(db, 'position', positionId);
            await updateDoc(positionDocRef, {
                parkausweisAbgegeben: isChecked
            });
        } catch (error) {
            console.error('Fehler beim Aktualisieren des Parkschein "Abgegeben"-Status:', error);
            window.alert('Fehler beim Aktualisieren des Parkschein "Abgegeben"-Status.');
        }
    }, []);

    const handleParkausweisErhaltenToggle = useCallback(async (positionId: string, isChecked: boolean) => {
        try {
            const positionDocRef = doc(db, 'position', positionId);
            await updateDoc(positionDocRef, {
                parkausweisErhalten: isChecked
            });
        } catch (error) {
            console.error('Fehler beim Aktualisieren des Parkschein "Erhalten"-Status:', error);
            window.alert('Fehler beim Aktualisieren des Parkschein "Erhalten"-Status.');
        }
    }, []);

    const downloadTable = (format: 'csv' | 'tsv') => {
        if (earlyMorningShifts.length === 0) {
            return;
        }

        const delimiter = format === 'csv' ? ',' : '\t';
        const fileExtension = format === 'csv' ? 'csv' : 'tsv';
        const filename = `Parkausweise ${dayFilter ? dayFilter.toLowerCase() + '_' : ''}${new Date().toLocaleDateString('de-DE').replace(/\./g, '-')}.${fileExtension}`;
        const headers = ["Position", "Tag", "Von", "Bis", "Ordner", "Team", "Parkschein abgegeben", "Parkschein erhalten"];
        const dataRows = [
            headers.join(delimiter)
        ];

        earlyMorningShifts.forEach(shift => {
            const zugewiesenerMitarbeiterName = getAssignedMitarbeiterName(shift.positionDetails, shift.timeSlotKey);

            const rowData = [
                shift.positionDetails.position,
                shift.day,
                shift.timeSlot.von,
                shift.timeSlot.bis,
                zugewiesenerMitarbeiterName,
                shift.positionDetails.team,
                shift.positionDetails.parkausweisAbgegeben ? 'Ja' : 'Nein',
                shift.positionDetails.parkausweisErhalten ? 'Ja' : 'Nein'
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
            <div className='grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-4 mb-4'>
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
                        className='btn btn-primary col-span-2'
                        onClick={() => downloadTable('tsv')}>
                        Als Tabelle herunterladen
                    </button>
                )}
            </div>
            {isAdmin && (
                <div className='card w-full shadow-xl bg-base-100 p-4'>
                    {Object.keys(freitagFruehPositionenProTeam).length > 0 && (
                        <div className='overflow-x-auto w-full'>
                            <table className='table-striped table'>
                                <thead>
                                <tr>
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
                                <tr className='font-bold'>
                                    <td>Gesamt</td>
                                    <td>
                                        {Object.values(freitagFruehPositionenProTeam).reduce((summe, anzahl) => summe + anzahl, 0)}
                                    </td>
                                </tr>
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
            <div className='card w-full shadow-xl bg-base-100 p-4 mt-4'>
                <div className='overflow-x-auto w-full'>
                    <table className='table-striped table'>
                        <thead>
                        <tr>
                            <th>Position</th>
                            <th className='hidden md:table-cell'>Zeit</th>
                            <th className='hidden md:table-cell'>Ordner</th>
                            <th className='hidden md:table-cell'>Team</th>
                            {isAdmin && (
                                <th className='hidden md:table-cell'>Abgegeben</th>
                            )}
                            {isAdmin && (
                                <th className='hidden md:table-cell'>Erhalten</th>
                            )}
                        </tr>
                        </thead>
                        <tbody>
                        {earlyMorningShifts.map(shift => {
                            const zugewiesenerMitarbeiterName = getAssignedMitarbeiterName(shift.positionDetails, shift.timeSlotKey);

                            return (
                                <tr key={shift.positionDetails.positionsId + shift.timeSlotKey}>
                                    <td>
                                        {shift.positionDetails.position}
                                        <div className='md:hidden md:mb-1 flex flex-row gap-2 mt-2'>
                                            <span className='badge badge-outline'>{shift.day} {shift.timeSlot.von}-{shift.timeSlot.bis}</span>
                                            {zugewiesenerMitarbeiterName !== "Nicht zugewiesen" ? (
                                                <span
                                                    className='badge badge-outline badge-success'>{zugewiesenerMitarbeiterName}</span>
                                            ) : (
                                                <span
                                                    className='badge badge-outline badge-error'>Nicht zugewiesen</span>
                                            )}
                                            <TeamHeader  teamHeader={shift.positionDetails.team}/>
                                            <label className='md:hidden flex items-center gap-1'>
                                                <input
                                                    type='checkbox'
                                                    className='checkbox checkbox-primary'
                                                    checked={shift.positionDetails.parkausweisAbgegeben || false}
                                                    onChange={(e) => shift.positionDetails.positionsId && handleParkausweisAbgegebenToggle(shift.positionDetails.positionsId, e.target.checked)}
                                                    disabled={!isAdmin}
                                                />
                                                <span className='text-sm'>Abgegeben</span>
                                            </label>
                                            <label className='md:hidden flex items-center gap-1'>
                                                <input
                                                    type='checkbox'
                                                    className='checkbox checkbox-secondary'
                                                    checked={shift.positionDetails.parkausweisErhalten || false}
                                                    onChange={(e) => shift.positionDetails.positionsId && handleParkausweisErhaltenToggle(shift.positionDetails.positionsId, e.target.checked)}
                                                    disabled={!isAdmin}
                                                />
                                                <span className='text-sm'>Erhalten</span>
                                            </label>
                                        </div>
                                    </td>
                                    <td className='hidden md:table-cell'>{shift.day}: {shift.timeSlot.von} - {shift.timeSlot.bis}</td>
                                    {zugewiesenerMitarbeiterName !== "Nicht zugewiesen" ? (
                                        <td className='hidden md:table-cell'><span
                                            className='badge badge-outline badge-success'>{zugewiesenerMitarbeiterName}</span>
                                        </td>
                                    ) : (
                                        <td className='hidden md:table-cell'><span
                                            className='badge badge-outline badge-error'>Nicht zugewiesen</span>
                                        </td>
                                    )}
                                    <td className='hidden md:table-cell'><TeamHeader  teamHeader={shift.positionDetails.team}/></td>
                                    {isAdmin && (
                                        <td className='hidden md:table-cell'>
                                            <label className='flex items-center justify-center'>
                                                <input
                                                    type='checkbox'
                                                    className='checkbox checkbox-primary'
                                                    checked={shift.positionDetails.parkausweisAbgegeben || false}
                                                    onChange={(e) => shift.positionDetails.positionsId && handleParkausweisAbgegebenToggle(shift.positionDetails.positionsId, e.target.checked)}
                                                    disabled={!isAdmin} // Nur Admins können den Status ändern
                                                />
                                            </label>
                                        </td>
                                    )}
                                    {isAdmin && (
                                        <td className='hidden md:table-cell'>
                                            <label className='flex items-center justify-center'>
                                                <input
                                                    type='checkbox'
                                                    className='checkbox checkbox-secondary'
                                                    checked={shift.positionDetails.parkausweisErhalten || false}
                                                    onChange={(e) => shift.positionDetails.positionsId && handleParkausweisErhaltenToggle(shift.positionDetails.positionsId, e.target.checked)}
                                                    disabled={!isAdmin}
                                                />
                                            </label>
                                        </td>
                                    )}
                                </tr>
                            );
                        })}
                        {earlyMorningShifts.length === 0 && (
                            <tr>
                                <td colSpan={8} className='text-center'>Keine Früh-Positionen für das ausgewählte Team
                                    oder den ausgewählten Tag vorhanden.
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
