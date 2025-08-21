'use client';

import React, { useCallback } from 'react';
import { Mitarbeiter, DayWithTimeSlots, Teams, TimeSlot } from '@/app/lib/types';

interface MitarbeiterExportProps {
    mitarbeiterListe: Mitarbeiter[];
    // Die teamsListe wird hier nicht mehr direkt für den Lookup des Teamnamens benötigt,
    // kann aber im Interface bleiben, falls sie für andere Zwecke oder Debugging nützlich ist.
    teamsListe: Teams[];
}

const weekdays = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

// Hilfsfunktion zum Escapen und Wrappen von Strings für TSV
const wrapAndEscapeForTsv = (value: string | undefined): string => {
    if (value === undefined || value === null) {
        return '';
    }
    let strValue = String(value);
    // Prüfen, ob der Wert ein Tab, einen Zeilenumbruch oder ein Anführungszeichen enthält
    if (strValue.includes('\n') || strValue.includes('\t') || strValue.includes('"')) {
        // Interne Anführungszeichen verdoppeln
        strValue = strValue.replace(/"/g, '""');
        // Den gesamten String in Anführungszeichen setzen
        return `"${strValue}"`;
    }
    return strValue;
};

const MitarbeiterExport: React.FC<MitarbeiterExportProps> = ({ mitarbeiterListe, teamsListe }) => { // teamsListe wird als Prop empfangen, aber nicht für den Teamnamen-Lookup verwendet

    const downloadMitarbeiterTable = useCallback(() => {
        if (mitarbeiterListe.length === 0) {
            console.warn('Keine Mitarbeiterdaten zum Herunterladen.');
            return;
        }

        console.log("--- Start Mitarbeiter Export Debugging ---");
        console.log("Anzahl der Mitarbeiter in der Liste:", mitarbeiterListe.length);
        // console.log("Aktuelle Teams Liste (zum Debuggen, aber nicht für Lookup verwendet):", teamsListe);

        const headers = [
            "Vorname", "Nachname", "Team", "extraschicht", "funk", "raeumungsposition", "elder", "languages", "details",
            "Montag_Slots", "Dienstag_Slots", "Mittwoch_Slots", "Donnerstag_Slots", "Freitag_Slots", "Samstag_Slots", "Sonntag_Slots"
        ];

        const tsvRows: string[] = [headers.join('\t')]; // Header-Zeile

        mitarbeiterListe.forEach(mitarbeiter => {
            // KORREKTUR: Verwende mitarbeiter.team direkt als Team-Name für den Export
            // Da mitarbeiter.team bereits den Namen des Teams enthält, ist kein Lookup mehr nötig.
            const teamNameForExport = mitarbeiter.team || '';
            console.log(`Verarbeite Mitarbeiter: ${mitarbeiter.name}, Team im Mitarbeiter-Objekt: "${mitarbeiter.team}"`);
            console.log(`Team-Name für Export: "${teamNameForExport}"`);

            // Schichten für jeden Wochentag vorbereiten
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
                wrapAndEscapeForTsv(mitarbeiter.name.split(' ')[0] || ''), // Vorname
                wrapAndEscapeForTsv(mitarbeiter.name.split(' ')[1] || ''), // Nachname
                wrapAndEscapeForTsv(teamNameForExport), // HIER die KORREKTE Änderung: Direkte Verwendung des Team-Namens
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

    }, [mitarbeiterListe]); // teamsListe wurde hier entfernt, da sie nicht mehr für den Lookup verwendet wird

    return (
        <div className='card rounded-lg my-4 p-4 shadow-md bg-base-100'>
            <h2 className='text-xl font-bold mb-4'>Mitarbeiter exportieren</h2>
            <p className='text-sm text-gray-500 mb-4'>Lade alle vorhandenen Mitarbeiter als TSV-Datei herunter. Die Datei kann später wieder importiert werden.</p>
            <button
                className='btn btn-neutral'
                onClick={downloadMitarbeiterTable}
                disabled={mitarbeiterListe.length === 0}
            >
                Mitarbeiter exportieren
            </button>
        </div>
    );
};

export default MitarbeiterExport;
