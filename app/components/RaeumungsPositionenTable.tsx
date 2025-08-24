// app/components/RaeumungsPositionenTable.tsx
'use client';

import React, {useCallback, useMemo} from 'react';
import {Position, PositionenTableProps} from "@/app/lib/types";
import {TeamHeader} from "@/app/components/Icons";

const weekdaysOrder = [ 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag', 'Montag',];

interface ShiftInstance {
    positionDetails: Position;
    day: string;
    timeSlot: { von: string; bis: string };
    timeSlotKey: string;
}

const RaeumungsPositionenTable: React.FC<PositionenTableProps> = ({ positionenListe, mitarbeiterListe }) => {
    const raeumungsSchichten = useMemo(() => {
        const shifts: ShiftInstance[] = [];
        // Die Liste ist bereits vorgefiltert, daher müssen wir nur noch über die "tags" iterieren
        positionenListe.forEach(position => {
            position.tags?.forEach(tag => {
                tag.timeSlots.forEach((timeSlot, index) => {
                    shifts.push({
                        positionDetails: position,
                        day: tag.tag,
                        timeSlot: timeSlot,
                        timeSlotKey: `${tag.tag}-${index}`
                    });
                });
            });
        });

        shifts.sort((a, b) => {
            const positionComparison = a.positionDetails.position.localeCompare(b.positionDetails.position);
            if (positionComparison !== 0) {
                return positionComparison;
            }
            const dayComparison = weekdaysOrder.indexOf(a.day) - weekdaysOrder.indexOf(b.day);
            if (dayComparison !== 0) {
                return dayComparison;
            }
            return a.timeSlot.von.localeCompare(b.timeSlot.von);
        });

        return shifts;
    }, [positionenListe]);

    const getAssignedMitarbeiterName = useCallback((position: Position, timeSlotKey: string): string => {
        if (!position.assignments || !position.positionsId || !position.assignments[timeSlotKey]) {
            return "Nicht zugewiesen";
        }

        const assignmentDetails = position.assignments[timeSlotKey];

        if (assignmentDetails && typeof assignmentDetails === 'object' && 'mitarbeiterId' in assignmentDetails) {
            const assignedMitarbeiterId = assignmentDetails.mitarbeiterId;
            const mitarbeiter = mitarbeiterListe.find(m => m.mitarbeiterId === assignedMitarbeiterId);
            return mitarbeiter ? mitarbeiter.name : "Unbekannter Mitarbeiter";
        }

        if (assignmentDetails) {
            const mitarbeiter = mitarbeiterListe.find(m => m.mitarbeiterId === assignmentDetails);
            return mitarbeiter ? mitarbeiter.name : "Unbekannter Mitarbeiter (alt)";
        }

        return "Nicht zugewiesen";
    }, [mitarbeiterListe]);

    const downloadTable = (format: 'csv' | 'tsv') => {
        if (raeumungsSchichten.length === 0) {
            console.warn('Keine Daten zum Herunterladen (Räumungspositionen).');
            return;
        }

        const delimiter = format === 'csv' ? ',' : '\t';
        const fileExtension = format === 'csv' ? 'csv' : 'tsv';
        const filename = `raeumungs_positionen_${new Date().toLocaleDateString('de-DE').replace(/\./g, '-')}.${fileExtension}`;

        const now = new Date();
        const currentDate = `Download Datum: ${now.toLocaleDateString('de-DE')} ${now.toLocaleTimeString('de-DE')}`;

        const headers = ["Position", "Tag", "Von", "Bis", "Räumungshelfer", "Team"];
        const dataRows = [
            headers.join(delimiter)
        ];

        raeumungsSchichten.forEach(shift => {
            const zugewiesenerMitarbeiterName = getAssignedMitarbeiterName(shift.positionDetails, shift.timeSlotKey);

            const rowData = [
                shift.positionDetails.position,
                shift.day,
                shift.timeSlot.von,
                shift.timeSlot.bis,
                zugewiesenerMitarbeiterName,
                shift.positionDetails.team || ''
            ];
            dataRows.push(rowData.join(delimiter));
        });

        const fileData = [currentDate, ...dataRows].join("\n");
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
            <div className='flex flex-wrap gap-4 items-center'>
                <button
                    className='btn btn-primary'
                    onClick={() => downloadTable('tsv')}>
                    Als Tabelle herunterladen
                </button>
            </div>
            <div className='card rounded-lg my-4'>
                <div className='overflow-x-auto w-full rounded-lg'>
                    <table className='table-striped table'>
                        <thead>
                        <tr>
                            <th>Position</th>
                            <th>Räumungshelfer</th>
                            <th>Team</th>
                        </tr>
                        </thead>
                        <tbody>
                        {raeumungsSchichten.map(shift => {
                            const zugewiesenerMitarbeiterName = getAssignedMitarbeiterName(shift.positionDetails, shift.timeSlotKey);

                            return (
                                <tr key={shift.positionDetails.positionsId + shift.timeSlotKey}>
                                    <td><span className='font-bold'>{shift.positionDetails.position}</span> {shift.day} {shift.timeSlot.von} - {shift.timeSlot.bis}</td>
                                    {zugewiesenerMitarbeiterName !== "Nicht zugewiesen" ? (
                                        <td><span
                                            className='badge badge-outline badge-success'>{zugewiesenerMitarbeiterName}</span>
                                        </td>
                                    ) : (
                                        <td><span
                                            className='badge badge-outline badge-error'>Nicht zugewiesen</span>
                                        </td>
                                    )}
                                    <td><TeamHeader teamHeader={shift.positionDetails.team} /></td>
                                </tr>
                            );
                        })}
                        {raeumungsSchichten.length === 0 && (
                            <tr>
                                <td colSpan={6} className='text-center'>Keine Räumungspositionen vorhanden</td>
                            </tr>
                        )}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
};

export default RaeumungsPositionenTable;