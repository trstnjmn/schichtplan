'use client';

import React, { useCallback } from 'react';
import { Mitarbeiter, DayWithTimeSlots, Teams, TimeSlot } from '@/app/lib/types';

interface MitarbeiterExportProps {
    mitarbeiterListe: Mitarbeiter[];
    teamsListe: Teams[];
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

const MitarbeiterExport: React.FC<MitarbeiterExportProps> = ({ mitarbeiterListe }) => { // teamsListe wird als Prop empfangen, aber nicht für den Teamnamen-Lookup verwendet

    const downloadMitarbeiterTable = useCallback(() => {
        if (mitarbeiterListe.length === 0) {
            console.warn('Keine Mitarbeiterdaten zum Herunterladen.');
            return;
        }

        console.log("--- Start Mitarbeiter Export Debugging ---");
        console.log("Anzahl der Mitarbeiter in der Liste:", mitarbeiterListe.length);

        const headers = [
            "Vorname", "Nachname", "Team", "extraschicht", "funk", "raeumungsposition", "elder", "languages", "details",
            "Montag_Slots", "Dienstag_Slots", "Mittwoch_Slots", "Donnerstag_Slots", "Freitag_Slots", "Samstag_Slots", "Sonntag_Slots"
        ];

        const tsvRows: string[] = [headers.join('\t')];

        mitarbeiterListe.forEach(mitarbeiter => {
            const teamNameForExport = mitarbeiter.team || '';
            console.log(`Verarbeite Mitarbeiter: ${mitarbeiter.name}, Team im Mitarbeiter-Objekt: "${mitarbeiter.team}"`);
            console.log(`Team-Name für Export: "${teamNameForExport}"`);

            const daySlots: { [key: string]: string } = {};
            weekdays.forEach(day => daySlots[day] = ''); // Alle Tage initialisieren

            mitarbeiter.verfuegbareSchichten?.forEach((dayWithTimeSlots: DayWithTimeSlots) => {
                const day = dayWithTimeSlots.tag;
                if (daySlots.hasOwnProperty(day)) {
                    if (dayWithTimeSlots.ganztagig) {
                        daySlots[day] = 'ganztägig';
                    } else if (dayWithTimeSlots.timeSlots && dayWithTimeSlots.timeSlots.length > 0) {
                        daySlots[day] = dayWithTimeSlots.timeSlots.map((ts: TimeSlot) => `${ts.von}-${ts.bis}`).join(';');
                    } else {
                        daySlots[day] = ''; // Explizit leer lassen, falls timeSlots leer ist
                    }
                }
            });

            const rowData = [
                wrapAndEscapeForTsv(mitarbeiter.name.split(' ')[0] || ''),
                wrapAndEscapeForTsv(mitarbeiter.name.split(' ')[1] || ''),
                wrapAndEscapeForTsv(teamNameForExport),
                mitarbeiter.extraschicht ? 'ja' : 'nein',
                mitarbeiter.funk ? 'ja' : 'nein',
                mitarbeiter.raeumungsposition ? 'ja' : 'nein',
                mitarbeiter.elder ? 'ja' : 'nein',
                wrapAndEscapeForTsv(mitarbeiter.languages?.join(',') || ''),
                wrapAndEscapeForTsv(mitarbeiter.details),
                wrapAndEscapeForTsv(daySlots['Montag']),
                wrapAndEscapeForTsv(daySlots['Dienstag']),
                wrapAndEscapeForTsv(daySlots['Mittwoch']),
                wrapAndEscapeForTsv(daySlots['Donnerstag']),
                wrapAndEscapeForTsv(daySlots['Freitag']),
                wrapAndEscapeForTsv(daySlots['Samstag']),
                wrapAndEscapeForTsv(daySlots['Sonntag']),
            ];
            tsvRows.push(rowData.join('\t'));
            console.log("Generierte TSV-Zeile für diesen Mitarbeiter:", rowData.join('\t'));
        });

        const tsvContent = tsvRows.join('\n');
        const blob = new Blob([tsvContent], { type: 'text/tab-separated-values;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `mitarbeiter_export_${new Date().toISOString().slice(0, 10)}.tsv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        console.log("--- Ende Mitarbeiter Export Debugging ---");

    }, [mitarbeiterListe]);

    return (
        <>
            <div className='card-header p-0'>
                <h5 className='card-title'>Mitarbeiter exportieren</h5>
            </div>
            <div className='card-body p-0'>
                <div className="divider my-0"></div>
                <p className='text-sm text-gray-500 mb-4'>
                    Lade alle vorhandenen Mitarbeiter als TSV-Datei herunter. Die
                    Datei kann später wieder importiert werden.
                </p>
            </div>
            <div className='card-action flex-col flex gap-2'>
                <button
                    className='btn btn-neutral'
                    onClick={downloadMitarbeiterTable}
                    disabled={mitarbeiterListe.length === 0}
                >
                    Mitarbeiter exportieren
                </button>
            </div>
        </>
    );
};

export default MitarbeiterExport;
