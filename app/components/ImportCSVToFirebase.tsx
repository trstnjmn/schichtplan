'use client';

import React, { useState, useEffect } from 'react';
import { db } from '@/app/lib/firebase';
import { addDoc, collection } from 'firebase/firestore';
import getTeams from "@/app/lib/getTeams";
import { Teams, DayWithTimeSlots } from "@/app/lib/types";
import { parse } from "papaparse";

interface MitarbeiterCSVRow {
    Vorname?: string;
    Nachname?: string;
    Team?: string;
    extraschicht?: string;
    funk?: string;
    raeumungsposition?: string;
    elder?: string;
    languages?: string;
    'Montag_Slots'?: string;
    'Dienstag_Slots'?: string;
    'Mittwoch_Slots'?: string;
    'Donnerstag_Slots'?: string;
    'Freitag_Slots'?: string;
    'Samstag_Slots'?: string;
    'Sonntag_Slots'?: string;
    details?: string;
}

const timeSlotTypeMapping: { [key: string]: { von: string; bis: string; ganztagig?: boolean } } = {
    'früh': { von: '07:00', bis: '12:00' },
    'mittag': { von: '12:00', bis: '17:00' },
    'spät': { von: '17:00', bis: '22:00' },
    'open end': { von: '22:00', bis: '00:00' },
    'dauer': { von: '00:00', bis: '23:59', ganztagig: true }, // Ganzer Tag
};

const ImportCSVToFirebase = () => {
    const [csvFile, setCsvFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState<boolean>(false);
    const [uploadSuccess, setUploadSuccess] = useState<boolean>(false);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [teams, setTeams] = useState<Teams[]>([]);

    useEffect(() => {
       getTeams((fetchedTeams) => {
            setTeams(fetchedTeams);
        });
        return;
    }, []);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files.length > 0) {
            setCsvFile(event.target.files[0]);
            setUploadSuccess(false);
            setUploadError(null);
        }
    };

    const handleImport = async () => {
        if (!csvFile) {
            setUploadError('Bitte wähle eine TSV-Datei aus.');
            return;
        }

        setUploading(true);
        setUploadSuccess(false);
        setUploadError(null);

        try {
            const reader = new FileReader();

            reader.onload = async (e) => {
                if (!e.target?.result) {
                    console.error('Fehler beim Lesen der Datei: Kein Ergebnis erhalten.');
                    setUploadError('Fehler beim Lesen der Datei.');
                    setUploading(false);
                    return;
                }
                const tsvData = e.target.result as string;
                const result = parse<MitarbeiterCSVRow>(tsvData, {
                    header: true,
                    skipEmptyLines: true,
                    delimiter: '\t',
                });

                if (result.errors && result.errors.length > 0) {
                    console.error('Fehler beim Parsen der TSV-Datei:', result.errors);
                    const errorMessages = result.errors.map(err => `${err.message} (Reihe: ${err.row || 'N/A'})`).join('; ');
                    setUploadError(`Fehler beim Lesen der TSV-Datei: ${errorMessages}. Prüfe das Format und die Spaltennamen.`);
                    setUploading(false);
                    return;
                }

                const data = result.data.filter(row => row.Vorname || row.Nachname);

                if (data.length === 0) {
                    setUploadError('Die TSV-Datei enthält keine gültigen Mitarbeiterdaten oder die Header sind falsch.');
                    setUploading(false);
                    return;
                }

                if (teams.length === 0) {
                    console.warn('Keine Teams in der Datenbank vorhanden. Mitarbeiter werden mit dem Teamnamen aus der TSV-Datei importiert, aber es gibt keine entsprechenden Team-Dokumente in Firebase.');
                }

                const mitarbeiterCollection = collection(db, 'mitarbeiter');
                let successfulUploads = 0;
                let failedUploads = 0;

                for (const row of data) {
                    const name = `${row.Vorname || ''} ${row.Nachname || ''}`.trim();
                    if (!name) {
                        console.warn('Zeile übersprungen: Vorname und Nachname fehlen.', row);
                        failedUploads++;
                        continue;
                    }

                    const verfuegbareSchichten: DayWithTimeSlots[] = [];

                    const daySlotColumns = {
                        'Montag_Slots': 'Montag',
                        'Dienstag_Slots': 'Dienstag',
                        'Mittwoch_Slots': 'Mittwoch',
                        'Donnerstag_Slots': 'Donnerstag',
                        'Freitag_Slots': 'Freitag',
                        'Samstag_Slots': 'Samstag',
                        'Sonntag_Slots': 'Sonntag',
                    };

                    for (const csvColName in daySlotColumns) {
                        const canonicalDay = daySlotColumns[csvColName as keyof typeof daySlotColumns];
                        const slotsString = row[csvColName as keyof MitarbeiterCSVRow];

                        if (slotsString) {
                            const rawSlots = slotsString.split(';').map(s => s.trim()).filter(s => s);
                            const dayTimeSlots: { von: string; bis: string }[] = [];
                            let isFullDay = false;

                            rawSlots.forEach(slot => {
                                if (slot.toLowerCase() === 'ganztägig') {
                                    isFullDay = true;
                                    dayTimeSlots.push({ von: timeSlotTypeMapping.dauer.von, bis: timeSlotTypeMapping.dauer.bis });
                                } else {
                                    const timeParts = slot.split('-');
                                    if (timeParts.length === 2) {
                                        dayTimeSlots.push({ von: timeParts[0].trim(), bis: timeParts[1].trim() });
                                    } else {
                                        console.warn(`Ungültiges Zeitformat "${slot}" in Spalte "${csvColName}" für Mitarbeiter "${name}".`);
                                    }
                                }
                            });

                            if (dayTimeSlots.length > 0) {
                                verfuegbareSchichten.push({
                                    tag: canonicalDay,
                                    timeSlots: dayTimeSlots,
                                    ganztagig: isFullDay,
                                });
                            }
                        }
                    }

                    const mitarbeiterTeamName = row.Team ? row.Team.trim() : '';
                    const languages = row.languages ? row.languages.split(',').map(lang => lang.trim()).filter(lang => lang) : [];

                    try {
                        await addDoc(mitarbeiterCollection, {
                            name: name,
                            extraschicht: row.extraschicht ? row.extraschicht.toLowerCase() === 'ja' : false,
                            funk: row.funk ? row.funk.toLowerCase() === 'ja' : false,
                            raeumungsposition: row.raeumungsposition ? row.raeumungsposition.toLowerCase() === 'ja' : false,
                            elder: row.elder ? row.elder.toLowerCase() === 'ja' : false,
                            verfuegbareSchichten: verfuegbareSchichten,
                            details: row.details || '',
                            team: mitarbeiterTeamName,
                            languages: languages,
                        });
                        successfulUploads++;
                    } catch (docError) {
                        console.error(`Fehler beim Hinzufügen von Mitarbeiter ${name} zu Firebase:`, docError);
                        failedUploads++;
                    }
                }

                setUploading(false);
                if (successfulUploads > 0) {
                    setUploadSuccess(true);
                    setUploadError(failedUploads > 0 ? `${failedUploads} Upload(s) fehlgeschlagen.` : null);
                } else {
                    setUploadError('Keine Mitarbeiterdaten erfolgreich importiert.');
                }
            };

            reader.onerror = () => {
                console.error('Fehler beim Lesen der Datei.');
                setUploadError('Fehler beim Lesen der Datei.');
                setUploading(false);
            };

            reader.readAsText(csvFile);
        } catch (error: unknown) {
            console.error('Fehler beim Importieren in Firebase:', error);
            setUploadError('Fehler beim Importieren der Daten.');
            setUploading(false);
        }
    };

    const downloadSampleTsv = () => {
        const headers = [
            "Vorname", "Nachname", "Team", "extraschicht", "funk", "raeumungsposition", "elder", "languages",
            "Montag_Slots", "Dienstag_Slots", "Mittwoch_Slots", "Donnerstag_Slots", "Freitag_Slots", "Samstag_Slots", "Sonntag_Slots", "details"
        ];

        const sampleData = [
            ["Anna", "Muster", "Team A", "ja", "nein", "ja", "nein", "Deutsch,Englisch", "08:00-12:00", "", "09:00-13:00", "", "ganztägig", "", "", "Ist sehr zuverlässig"],
            ["Max", "Mustermann", "Team B", "nein", "ja", "nein", "nein", "Deutsch", "07:00-11:00", "", "ganztägig", "", "10:00-14:00", "", "", "Hat eine gute Ausdauer"],
            ["Lena", "Schmidt", "Team A", "nein", "nein", "ja", "nein", "Deutsch,Spanisch", "", "13:00-17:00", "", "", "", "18:00-22:00", "", "Benötigt längere Pausen"],
            ["Tim", "Meier", "Team C", "ja", "ja", "ja", "ja", "Deutsch,Englisch,Französisch", "ganztägig", "ganztägig", "ganztägig", "ganztägig", "ganztägig", "ganztägig", "ganztägig", "Kann alle Schichten abdecken"]
        ];

        const tsvContent = [
            headers.join('\t'),
            ...sampleData.map(row => row.join('\t'))
        ].join('\n');

        const blob = new Blob([tsvContent], { type: 'text/tab-separated-values;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'mitarbeiter_beispiel.tsv';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <>
            <div className='card-header p-0'>
                <h5 className='card-title'>Mitarbeiter per TSV importieren</h5>
            </div>
            <div className='card-body p-0'>
                <div className="divider my-0"></div>
                <p>
                    Bitte wähle eine TSV-Datei aus. Die Datei sollte Spalten
                    wie &quot;Vorname&quot;, &quot;Nachname&quot;, &quot;Team&quot;, &quot;extraschicht&quot;, &quot;funk&quot;, &quot;raeumungsposition&quot;, &quot;elder&quot;, &quot;languages&quot;, &quot;details&quot; und
                    spezifische Schichtspalten wie &quot;Montag_Slots&quot;, &quot;Dienstag_Slots&quot;, etc. enthalten.
                    Die Slots-Spalten sollten Zeitbereiche
                    wie &quot;07:00-12:00;14:00-18:00&quot; oder &quot;ganztägig&quot; enthalten.
                    Verwende &quot;ja&quot;/&quot;nein&quot; für Ja/Nein-Felder.
                </p>
                {teams.length === 0 && !uploading && !uploadSuccess &&
                    <p className='text-orange-500 mt-2'>
                        Hinweis: Es wurden keine Teams in der Datenbank gefunden.
                        Mitarbeiter werden mit dem Teamnamen aus der TSV-Datei importiert, aber es gibt keine entsprechenden
                        Team-Dokumente in Firebase.
                    </p>
                }
                {uploadSuccess &&
                    <p className='text-green-500'>Daten erfolgreich importiert!</p>
                }
                {uploadError &&
                    <p className='text-red-500'>Fehler beim Importieren: {uploadError}</p>
                }
            </div>
            <div className='card-action flex-col flex gap-2'>
                <div>
                    <input
                        type='file'
                        className='input'
                        id='fileInputLabel'
                        accept='.csv, .tsv'
                        onChange={handleFileChange}
                    />
                </div>
                <button
                    className='btn btn-primary'
                    onClick={handleImport}
                    disabled={uploading || !csvFile}
                >
                    {uploading ? 'Importiere...' : 'Importieren'}
                </button>
                <button
                    className='btn btn-secondary'
                    onClick={downloadSampleTsv}
                >
                    Beispiel-TSV herunterladen
                </button>
            </div>
        </>
    );
};

export default ImportCSVToFirebase;
