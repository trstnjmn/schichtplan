'use client';

import React, { useState, useEffect } from 'react';
import { db } from '@/app/lib/firebase';
import { addDoc, collection } from 'firebase/firestore';
import getTeams from "@/app/lib/getTeams";
import { Teams, DayWithTimeSlots, TimeSlot } from "@/app/lib/types";
import { parse } from "papaparse";

interface PositionCSVRow {
    Position?: string;
    Team?: string;
    Funk?: string;
    Raeumungsposition?: string;
    Elder?: string;
    Language?: string;
    Details?: string;
    Wegweiser?: string;
    'Montag_Slots'?: string;
    'Dienstag_Slots'?: string;
    'Mittwoch_Slots'?: string;
    'Donnerstag_Slots'?: string;
    'Freitag_Slots'?: string;
    'Samstag_Slots'?: string;
    'Sonntag_Slots'?: string;
}

// Mapping von Schichttyp-Strings zu Zeit-Slots und ganztägig-Status (bleibt zur Definition von "ganztägig")
const timeSlotTypeMapping: { [key: string]: { von: string; bis: string; ganztagig?: boolean } } = {
    'früh': { von: '07:00', bis: '12:00' },
    'mittag': { von: '12:00', bis: '17:00' },
    'spät': { von: '17:00', bis: '22:00' },
    'open end': { von: '22:00', bis: '00:00' },
    'dauer': { von: '00:00', bis: '23:59', ganztagig: true },
};

const ImportPositionsCSVToFirebase = () => {
    const [csvFile, setCsvFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState<boolean>(false);
    const [uploadSuccess, setUploadSuccess] = useState<boolean>(false);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [teams, setTeams] = useState<Teams[]>([]);

    useEffect(() => {
        getTeams((fetchedTeams) => {
            setTeams(fetchedTeams);
        });
    }, []);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files.length > 0) {
            setCsvFile(event.target.files[0]);
            setUploadSuccess(false); // Reset messages on new file selection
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
                const result = parse<PositionCSVRow>(tsvData, {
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

                const data = result.data.filter(row => row.Position); // Filtert leere Zeilen

                if (data.length === 0) {
                    setUploadError('Die TSV-Datei enthält keine gültigen Positionsdaten oder die Header sind falsch.');
                    setUploading(false);
                    return;
                }

                if (teams.length === 0) {
                    setUploadError('Es sind keine Teams in der Datenbank vorhanden. Bitte füge zuerst Teams hinzu, um Positionen zuzuordnen.');
                    setUploading(false);
                    return;
                }

                const positionCollection = collection(db, 'position');
                let successfulUploads = 0;
                let failedUploads = 0;

                for (const row of data) {
                    const positionName = row.Position?.trim();
                    if (!positionName) {
                        console.warn('Zeile übersprungen: Positionsname fehlt.', row);
                        failedUploads++;
                        continue;
                    }

                    const positionTags: DayWithTimeSlots[] = [];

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
                        const slotsString = row[csvColName as keyof PositionCSVRow];

                        if (slotsString) {
                            const rawSlots = slotsString.split(';').map(s => s.trim()).filter(s => s);
                            const dayTimeSlots: TimeSlot[] = [];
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
                                        console.warn(`Ungültiges Zeitformat "${slot}" in Spalte "${csvColName}" für Position "${positionName}".`);
                                    }
                                }
                            });

                            if (dayTimeSlots.length > 0) {
                                positionTags.push({
                                    tag: canonicalDay,
                                    timeSlots: dayTimeSlots,
                                    ganztagig: isFullDay,
                                });
                            }
                        }
                    }

                    const teamFromCSV = row.Team ? row.Team.trim() : '';

                    try {
                        await addDoc(positionCollection, {
                            position: positionName,
                            tags: positionTags,
                            funk: row.Funk ? row.Funk.toLowerCase() === 'ja' : false,
                            raeumungsposition: row.Raeumungsposition ? row.Raeumungsposition.toLowerCase() === 'ja' : false,
                            elder: row.Elder ? row.Elder.toLowerCase() === 'ja' : false,
                            details: row.Details || '',
                            team: teamFromCSV,
                            wegweiser: row.Wegweiser || '',
                            language: row.Language || '',
                            assignments: {},
                        });
                        successfulUploads++;
                    } catch (docError) {
                        console.error(`Fehler beim Hinzufügen von Position ${positionName} zu Firebase:`, docError);
                        failedUploads++;
                    }
                }

                setUploading(false);
                if (successfulUploads > 0) {
                    setUploadSuccess(true);
                    setUploadError(failedUploads > 0 ? `${failedUploads} Upload(s) fehlgeschlagen.` : null);
                } else {
                    setUploadError('Keine Positionsdaten erfolgreich importiert.');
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

    return (
        <>
            <div className='card-header p-0'>
                <h5 className='card-title'>Positionen per TSV importieren</h5>
            </div>
            <div className='card-body p-0'>
                <div className='divider my-0'></div>
                <p>Importiere Positionen als TSV-Datei.</p>
                {!teams.length && !uploading &&
                    <p className='text-red-500'>Lade Teams...</p>
                }
                {teams.length === 0 && !uploading && !uploadError &&
                    <p className='text-red-500'>Keine Teams in der Datenbank gefunden. Bitte füge zuerst Teams
                        hinzu.</p>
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
                        className='input w-full'
                        id='fileInputLabel'
                        accept='.csv, .tsv'
                        onChange={handleFileChange}
                    />
                </div>
                    <button
                        className='btn btn-primary'
                        onClick={handleImport}
                        disabled={uploading || !csvFile || teams.length === 0}
                    >
                        <span className="icon-[tabler--upload] size-4 shrink-0"></span>
                        {uploading ? 'Importiere...' : 'Importieren'}
                    </button>
            </div>
        </>
    );
};

export default ImportPositionsCSVToFirebase;
