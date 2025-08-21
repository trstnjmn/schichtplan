'use client';

import React, { useCallback } from 'react';
import { Mitarbeiter, DayWithTimeSlots, Teams, TimeSlot } from '@/app/lib/types'; // TimeSlot importieren

interface MitarbeiterExportProps {
    mitarbeiterListe?: Mitarbeiter[]; // Optional machen
    teamsListe?: Teams[]; // Optional machen
}

const MitarbeiterExport: React.FC<MitarbeiterExportProps> = ({ mitarbeiterListe, teamsListe }) => {

    const downloadMitarbeiterTable = useCallback(() => {
        // Sicherstellen, dass die Listen definiert sind, sonst leeres Array verwenden
        const currentMitarbeiterListe = mitarbeiterListe || [];
        const currentTeamsListe = teamsListe || [];

        if (currentMitarbeiterListe.length === 0) {
            console.warn('Keine Mitarbeiterdaten zum Herunterladen.');
            return;
        }

        const headers = [
            "Vorname", "Nachname", "Team", "extraschicht", "funk", "raeumungsposition", "elder", "languages",
            "Montag_Slots", "Dienstag_Slots", "Mittwoch_Slots", "Donnerstag_Slots", "Freitag_Slots", "Samstag_Slots", "Sonntag_Slots", "details"
        ];

        const tsvRows: string[] = [headers.join('\t')]; // Header-Zeile

        currentMitarbeiterListe.forEach(mitarbeiter => {
            const [vorname = '', nachname = ''] = mitarbeiter.name.split(' ').filter(Boolean); // Name in Vor- und Nachname aufteilen

            // Team-ID in Team-Name umwandeln (sicherstellen, dass t und t.name definiert sind)
            const teamName = currentTeamsListe.find(t => t && t.teamId === mitarbeiter.team)?.name || '';

            // Schichten für jeden Wochentag vorbereiten
            const daySlots: { [key: string]: string } = {
                'Montag': '', 'Dienstag': '', 'Mittwoch': '', 'Donnerstag': '',
                'Freitag': '', 'Samstag': '', 'Sonntag': ''
            };

            mitarbeiter.verfuegbareSchichten.forEach((dayWithTimeSlots: DayWithTimeSlots) => {
                const day = dayWithTimeSlots.tag;
                if (daySlots.hasOwnProperty(day)) {
                    if (dayWithTimeSlots.ganztagig) {
                        daySlots[day] = 'ganztägig';
                    } else {
                        // Explizite Typisierung von 'ts' als TimeSlot
                        daySlots[day] = dayWithTimeSlots.timeSlots.map((ts: TimeSlot) => `${ts.von}-${ts.bis}`).join(';');
                    }
                }
            });

            const rowData = [
                vorname,
                nachname,
                teamName, // Team-Name
                mitarbeiter.extraschicht ? 'ja' : 'nein',
                mitarbeiter.funk ? 'ja' : 'nein',
                mitarbeiter.raeumungsposition ? 'ja' : 'nein',
                mitarbeiter.elder ? 'ja' : 'nein',
                mitarbeiter.languages.join(','), // Sprachen als kommaseparierter String
                daySlots['Montag'],
                daySlots['Dienstag'],
                daySlots['Mittwoch'],
                daySlots['Donnerstag'],
                daySlots['Freitag'],
                daySlots['Samstag'],
                daySlots['Sonntag'],
                mitarbeiter.details || ''
            ];
            tsvRows.push(rowData.join('\t'));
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
    }, [mitarbeiterListe, teamsListe]);

    // Sicherstellen, dass der disabled-Status korrekt ist
    const isDisabled = (mitarbeiterListe || []).length === 0;

    return (
        <div className='card rounded-lg my-4 p-4 shadow-md bg-base-100'>
            <h2 className='text-xl font-bold mb-4'>Mitarbeiter exportieren</h2>
            <p className='text-sm text-gray-500 mb-4'>Lade alle vorhandenen Mitarbeiter als TSV-Datei herunter. Die Datei kann später wieder importiert werden.</p>
            <button
                className='btn btn-neutral'
                onClick={downloadMitarbeiterTable}
                disabled={isDisabled}
            >
                Mitarbeiter exportieren
            </button>
        </div>
    );
};

export default MitarbeiterExport;
