'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Position, PositionenTableProps, AssignmentDetails } from "@/app/lib/types";
import {TeamHeader} from "@/app/components/Icons";
import {useRouter} from "next/navigation";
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

    const gefiltertePositionenNachTeam = useMemo(() => {
        return positionenListe.filter(position =>
            !teamFilterPositionen || position.team === teamFilterPositionen
        );
    }, [positionenListe, teamFilterPositionen]);

    // NEU: Holt die gesamten Zuweisungsdetails für ein spezifisches Zeitfenster
    const getAssignmentDetails = useCallback((position: Position, timeSlotKey: string): AssignmentDetails | undefined => {
        if (!position.assignments || !position.positionsId) return undefined;
        const assignment = position.assignments[timeSlotKey];
        // Überprüfen, ob es sich um das neue Objekt-Format handelt
        if (assignment && typeof assignment === 'object' && 'mitarbeiterId' in assignment) {
            return assignment;
        }
        return undefined;
    }, []);

    const getAssignedMitarbeiterName = useCallback((position: Position, timeSlotKey: string): string => {
        const assignmentDetails = getAssignmentDetails(position, timeSlotKey);
        if (assignmentDetails && assignmentDetails.mitarbeiterId) {
            const mitarbeiter = mitarbeiterListe.find(m => m.mitarbeiterId === assignmentDetails.mitarbeiterId);
            return mitarbeiter ? mitarbeiter.name : "Unbekannter Mitarbeiter";
        }
        return "Nicht zugewiesen";
    }, [mitarbeiterListe, getAssignmentDetails]);


    const earlyMorningShifts = useMemo(() => {
        const shifts: ShiftInstance[] = [];
        gefiltertePositionenNachTeam.forEach(position => {
            position.tags?.forEach(tag => {
                tag.timeSlots.forEach((timeSlot, index) => {
                    const [hours, minutes] = timeSlot.von.split(':').map(Number);
                    const isEarlyMorning = hours < 7 || (hours === 7 && minutes <= 30);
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

        shifts.sort((a, b) => {
            const dayComparison = weekdaysOrder.indexOf(a.day) - weekdaysOrder.indexOf(b.day);
            if (dayComparison !== 0) {
                return dayComparison;
            }
            return a.timeSlot.von.localeCompare(b.timeSlot.von);
        });

        return shifts;
    }, [gefiltertePositionenNachTeam, dayFilter]);

    const freitagFruehPositionenProTeam = useMemo(() => {
        const counts: { [team: string]: number } = {};
        earlyMorningShifts.forEach(shift => {
            if (shift.day.toLowerCase() === 'freitag') {
                const teamName = shift.positionDetails.team;
                counts[teamName] = (counts[teamName] || 0) + 1;
            }
        });
        return counts;
    }, [earlyMorningShifts]);

    /**
     * NEU: Allgemeine Funktion zum Umschalten des Parkschein-Status pro Zeitfenster und Mitarbeiter
     * @param positionId Die ID der Position.
     * @param timeSlotKey Der Schlüssel des Zeitfensters (z.B. "Freitag-0").
     * @param field Das Feld im AssignmentDetails-Objekt ('parkausweisAbgegeben' oder 'parkausweisErhalten').
     * @param isChecked Der neue Status (true/false).
     */
    const updateParkscheinStatusForAssignment = useCallback(async (
        positionId: string,
        timeSlotKey: string,
        field: 'parkausweisAbgegeben' | 'parkausweisErhalten',
        isChecked: boolean
    ) => {
        try {
            const positionDocRef = doc(db, 'position', positionId);
            // Den aktuellen Zustand der Position aus der Liste holen
            const currentPosition = positionenListe.find(p => p.positionsId === positionId);

            if (!currentPosition || !currentPosition.assignments) {
                console.warn(`Position ${positionId} oder ihre Zuweisungen nicht gefunden.`);
                return;
            }

            const currentAssignmentDetails = currentPosition.assignments[timeSlotKey];

            if (currentAssignmentDetails && typeof currentAssignmentDetails === 'object' && 'mitarbeiterId' in currentAssignmentDetails) {
                // Erstelle ein aktualisiertes AssignmentDetails-Objekt
                const updatedAssignmentDetails: AssignmentDetails = {
                    ...currentAssignmentDetails,
                    [field]: isChecked
                };

                // Erstelle ein neues assignments-Objekt, um den spezifischen Eintrag zu aktualisieren
                const newAssignments = {
                    ...currentPosition.assignments,
                    [timeSlotKey]: updatedAssignmentDetails
                };

                // Update nur das assignments-Feld im Firestore-Dokument
                await updateDoc(positionDocRef, {
                    assignments: newAssignments
                });
                console.log(`Parkscheinstatus '${field}' für Position ${positionId}, Zeitfenster ${timeSlotKey} aktualisiert auf ${isChecked}.`);
            } else {
                console.warn(`Zuweisungsdetails für ${timeSlotKey} in Position ${positionId} nicht im erwarteten Objektformat oder nicht vorhanden.`);
            }
        } catch (error) {
            console.error(`Fehler beim Aktualisieren des Parkschein-Status '${field}' für ${positionId}, ${timeSlotKey}:`, error);
            window.alert(`Fehler beim Aktualisieren des Parkschein-Status.`);
        }
    }, [positionenListe]); // positionenListe als Abhängigkeit, da wir davon lesen

    /**
     * Downloads the current table data as CSV or TSV.
     * @param format The desired file format ('csv' or 'tsv').
     */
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
            const assignmentDetails = getAssignmentDetails(shift.positionDetails, shift.timeSlotKey);

            // Nur exportieren, wenn ein Mitarbeiter zugewiesen ist
            if (zugewiesenerMitarbeiterName !== "Nicht zugewiesen") {
                const rowData = [
                    shift.positionDetails.position,
                    shift.day,
                    shift.timeSlot.von,
                    shift.timeSlot.bis,
                    zugewiesenerMitarbeiterName,
                    shift.positionDetails.team,
                    assignmentDetails?.parkausweisAbgegeben ? 'Ja' : 'Nein', // Status für "Abgegeben" aus AssignmentDetails
                    assignmentDetails?.parkausweisErhalten ? 'Ja' : 'Nein'  // Status für "Erhalten" aus AssignmentDetails
                ];
                dataRows.push(rowData.join(delimiter));
            }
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
                            <th className='hidden md:table-cell'>Tag</th>
                            <th className='hidden md:table-cell'>Von</th>
                            <th className='hidden md:table-cell'>Bis</th>
                            <th className='hidden md:table-cell'>Ordner</th>
                            <th className='hidden md:table-cell'>Team</th>
                            <th className='hidden md:table-cell'>Parkschein abgegeben</th>
                            <th className='hidden md:table-cell'>Parkschein erhalten</th>
                        </tr>
                        </thead>
                        <tbody>
                        {earlyMorningShifts.map(shift => {
                            const zugewiesenerMitarbeiterName = getAssignedMitarbeiterName(shift.positionDetails, shift.timeSlotKey);
                            const assignmentDetails = getAssignmentDetails(shift.positionDetails, shift.timeSlotKey);

                            // Nur rendern, wenn ein Mitarbeiter für dieses Zeitfenster zugewiesen ist
                            if (zugewiesenerMitarbeiterName === "Nicht zugewiesen") {
                                return null; // Diese Zeile überspringen, wenn kein Mitarbeiter zugewiesen ist
                            }

                            return (
                                <tr key={shift.positionDetails.positionsId + shift.timeSlotKey}>
                                    <td>
                                        {shift.positionDetails.position}
                                        <div className='md:hidden md:mb-1 flex flex-row gap-2 mt-2'>
                                            <span className='badge badge-outline'>{shift.day} {shift.timeSlot.von}-{shift.timeSlot.bis}</span>
                                            <span className='badge badge-outline badge-success'>{zugewiesenerMitarbeiterName}</span>
                                            <TeamHeader  teamHeader={shift.positionDetails.team}/>
                                            {/* Mobile Checkbox für 'Abgegeben' */}
                                            <label className='md:hidden flex items-center gap-1'>
                                                <input
                                                    type='checkbox'
                                                    className='checkbox checkbox-primary'
                                                    checked={assignmentDetails?.parkausweisAbgegeben || false}
                                                    onChange={(e) => shift.positionDetails.positionsId && updateParkscheinStatusForAssignment(shift.positionDetails.positionsId, shift.timeSlotKey, 'parkausweisAbgegeben', e.target.checked)}
                                                    disabled={!isAdmin}
                                                />
                                                <span className='text-sm'>Abgegeben</span>
                                            </label>
                                            {/* Mobile Checkbox für 'Erhalten' */}
                                            <label className='md:hidden flex items-center gap-1'>
                                                <input
                                                    type='checkbox'
                                                    className='checkbox checkbox-secondary'
                                                    checked={assignmentDetails?.parkausweisErhalten || false}
                                                    onChange={(e) => shift.positionDetails.positionsId && updateParkscheinStatusForAssignment(shift.positionDetails.positionsId, shift.timeSlotKey, 'parkausweisErhalten', e.target.checked)}
                                                    disabled={!isAdmin}
                                                />
                                                <span className='text-sm'>Erhalten</span>
                                            </label>
                                        </div>
                                    </td>
                                    <td className='hidden md:table-cell'>{shift.day}</td>
                                    <td className='hidden md:table-cell'>{shift.timeSlot.von}</td>
                                    <td className='hidden md:table-cell'>{shift.timeSlot.bis}</td>
                                    <td className='hidden md:table-cell'><span
                                        className='badge badge-outline badge-success'>{zugewiesenerMitarbeiterName}</span>
                                    </td>
                                    <td className='hidden md:table-cell'><TeamHeader  teamHeader={shift.positionDetails.team}/></td>
                                    {/* Desktop Checkbox für Parkschein abgegeben */}
                                    <td className='hidden md:table-cell'>
                                        <label className='flex items-center justify-center'>
                                            <input
                                                type='checkbox'
                                                className='checkbox checkbox-primary'
                                                checked={assignmentDetails?.parkausweisAbgegeben || false}
                                                onChange={(e) => shift.positionDetails.positionsId && updateParkscheinStatusForAssignment(shift.positionDetails.positionsId, shift.timeSlotKey, 'parkausweisAbgegeben', e.target.checked)}
                                                disabled={!isAdmin}
                                            />
                                        </label>
                                    </td>
                                    {/* Desktop Checkbox für Parkschein erhalten */}
                                    <td className='hidden md:table-cell'>
                                        <label className='flex items-center justify-center'>
                                            <input
                                                type='checkbox'
                                                className='checkbox checkbox-secondary'
                                                checked={assignmentDetails?.parkausweisErhalten || false}
                                                onChange={(e) => shift.positionDetails.positionsId && updateParkscheinStatusForAssignment(shift.positionDetails.positionsId, shift.timeSlotKey, 'parkausweisErhalten', e.target.checked)}
                                                disabled={!isAdmin}
                                            />
                                        </label>
                                    </td>
                                </tr>
                            );
                        })}
                        {earlyMorningShifts.filter(shift => getAssignedMitarbeiterName(shift.positionDetails, shift.timeSlotKey) !== "Nicht zugewiesen").length === 0 && (
                            <tr>
                                <td colSpan={8} className='text-center'>Keine zugewiesenen Früh-Positionen für das ausgewählte Team oder den ausgewählten Tag vorhanden.</td>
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
