'use client';

import React, { useCallback } from 'react';
import { Position, DayWithTimeSlots, Teams, TimeSlot } from '@/app/lib/types';

interface PositionExportProps {
    positionenListe?: Position[];
    teamsListe?: Teams[];
}

const weekdays = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

const wrapAndEscapeForTsv = (value: string | undefined): string => {
    if (value === undefined || value === null) {
        return '';
    }
    let strValue = String(value);
    if (strValue.includes('\n') || strValue.includes('\t') || strValue.includes('"')) {
        strValue = strValue.replace(/"/g, '""');
        return `"${strValue}"`;
    }
    return strValue;
};

const PositionExport: React.FC<PositionExportProps> = ({ positionenListe, teamsListe }) => {

    const downloadPositionsTable = useCallback(() => {
        const currentPositionenListe = positionenListe || [];
        const currentTeamsListe = teamsListe || [];

        if (currentPositionenListe.length === 0) {
            console.warn('Keine Positionsdaten zum Herunterladen.');
            return;
        }

        console.log("--- Start Position Export Debugging ---");
        console.log("Anzahl der Positionen in der Liste:", currentPositionenListe.length);
        console.log("Aktuelle Teams Liste (wird hier nicht für Namens-Lookup verwendet, nur zur Info):", currentTeamsListe);

        const headers = [
            "Position", "Team", "Funk", "Raeumungsposition", "Elder", "Language", "Details", "Wegweiser",
            "Montag_Slots", "Dienstag_Slots", "Mittwoch_Slots", "Donnerstag_Slots", "Freitag_Slots", "Samstag_Slots", "Sonntag_Slots"
        ];

        const tsvRows: string[] = [headers.join('\t')]; // Header-Zeile

        currentPositionenListe.forEach((position, index) => {
            console.log(`\n--- Verarbeite Position ${index + 1}: ${position.position} (ID: ${position.positionsId}) ---`);
            console.log("Raw Position Tags:", position.tags);
            // NEU: Verwende position.team direkt als Team-Name für den Export
            const teamNameForExport = position.team || '';
            console.log("Position.team (direkt für Export verwendet):", teamNameForExport);

            // Schichten für jeden Wochentag vorbereiten
            const daySlots: { [key: string]: string } = {};
            weekdays.forEach(day => daySlots[day] = '');

            position.tags?.forEach((dayWithTimeSlots: DayWithTimeSlots) => {
                const day = dayWithTimeSlots.tag;
                if (daySlots.hasOwnProperty(day)) {
                    if (dayWithTimeSlots.ganztagig) {
                        daySlots[day] = 'ganztägig';
                    } else if (dayWithTimeSlots.timeSlots && dayWithTimeSlots.timeSlots.length > 0) {
                        daySlots[day] = dayWithTimeSlots.timeSlots.map((ts: TimeSlot) => `${ts.von}-${ts.bis}`).join(';');
                    } else {
                        daySlots[day] = '';
                    }
                } else {
                    console.warn(`  Warnung: Tag "${day}" aus Position.tags ist kein bekannter Wochentag.`);
                }
            });

            const rowData = [
                wrapAndEscapeForTsv(position.position),
                wrapAndEscapeForTsv(teamNameForExport),
                position.funk ? 'ja' : 'nein',
                position.raeumungsposition ? 'ja' : 'nein',
                position.elder ? 'ja' : 'nein',
                wrapAndEscapeForTsv(position.language),
                wrapAndEscapeForTsv(position.details),
                wrapAndEscapeForTsv(position.wegweiser),
                wrapAndEscapeForTsv(daySlots['Montag']),
                wrapAndEscapeForTsv(daySlots['Dienstag']),
                wrapAndEscapeForTsv(daySlots['Mittwoch']),
                wrapAndEscapeForTsv(daySlots['Donnerstag']),
                wrapAndEscapeForTsv(daySlots['Freitag']),
                wrapAndEscapeForTsv(daySlots['Samstag']),
                wrapAndEscapeForTsv(daySlots['Sonntag']),
            ];
            tsvRows.push(rowData.join('\t'));
            console.log("Generierte TSV-Zeile für diese Position:", rowData.join('\t'));
        });

        const tsvContent = tsvRows.join('\n');
        const blob = new Blob([tsvContent], { type: 'text/tab-separated-values;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `positionen_export_${new Date().toISOString().slice(0, 10)}.tsv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        console.log("--- Ende Position Export Debugging ---");
    }, [positionenListe, teamsListe]);

    const isDisabled = (positionenListe || []).length === 0;

    return (
        <>
            <div className='card-header p-0'>
                <h5 className='card-title'>Positionen exportieren</h5>
            </div>
            <div className='card-body p-0'>
                <div className="divider my-0"></div>
                <p>Lade alle vorhandenen Positionen als TSV-Datei herunter. Die
                    Datei kann später wieder importiert werden. Details- und Wegweiser-Felder mit Absätzen werden
                    korrekt behandelt.</p>
            </div>
            <div className='card-action flex-col flex gap-2'>
                <button
                    className='btn btn-neutral'
                    onClick={downloadPositionsTable}
                    disabled={isDisabled}
                >
                    Positionen exportieren
                </button>
            </div>
        </>
    );
};

export default PositionExport;
