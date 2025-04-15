import React, { useState, useEffect } from 'react';
import { db } from '@/app/lib/firebase';
import { addDoc, collection } from 'firebase/firestore';
import getTeams from "@/app/lib/getTeams";
import { Teams } from "@/app/lib/types";
import { parse, } from "papaparse";

interface MitarbeiterCSVRow {
    Vorname?: string;
    Nachname?: string;
    extraschicht?: string;
    funk?: string;
    raeumungsposition?: string;
    'Freitag früh'?: string;
    'Freitag mittag'?: string;
    'Freitag spät'?: string;
    'Freitag open end'?: string;
    'Freitag dauer'?: string;
    'Samstag früh'?: string;
    'Samstag mittag'?: string;
    'Samstag spät'?: string;
    'Samstag open end'?: string;
    'Samstag dauer'?: string;
    'Sonntag früh'?: string;
    'Sonntag mittag'?: string;
    'Sonntag spät'?: string;
    'Sonntag open end'?: string;
    'Sonntag dauer'?: string;
    details?: string;
}

const ImportCSVToFirebase = () => {
    const [csvFile, setCsvFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState<boolean>(false);
    const [uploadSuccess, setUploadSuccess] = useState<boolean>(false);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [teams, setTeams] = useState<Teams[]>([]); // Zustand für die Teams

    useEffect(() => {
        getTeams((fetchedTeams) => {
            setTeams(fetchedTeams);
        });
    }, []); // Leere Abhängigkeitsliste, um nur beim Mounten aufgerufen zu werden

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files.length > 0) {
            setCsvFile(event.target.files[0]);
        }
    };

    const handleImport = async () => {
        if (!csvFile) {
            alert('Bitte wähle eine TSV-Datei aus.');
            return;
        }

        setUploading(true);
        setUploadSuccess(false);
        setUploadError(null);
        let teamIndex = 0; // Reset des Team-Index bei jedem Import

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
                    setUploadError('Fehler beim Lesen der TSV-Datei.');
                    setUploading(false);
                    return;
                }

                const data = result.data;

                if (teams.length === 0) {
                    alert('Es sind keine Teams in der Datenbank vorhanden. Bitte fügen Sie zuerst Teams hinzu.');
                    setUploading(false);
                    return;
                }

                const mitarbeiterCollection = collection(db, 'mitarbeiter');

                for (const row of data) {
                    const name = `${row.Vorname || ''} ${row.Nachname || ''}`.trim();
                    const verfuegbareSchichtenArray: string[] = [];

                    const schichtMapping: { [key: string]: string } = {
                        'Freitag früh': 'Freitag früh',
                        'Freitag mittag': 'Freitag mittag',
                        'Freitag spät': 'Freitag spät',
                        'Freitag open end': 'Freitag open end',
                        'Freitag dauer': 'Freitag dauer',
                        'Samstag früh': 'Samstag früh',
                        'Samstag mittag': 'Samstag mittag',
                        'Samstag spät': 'Samstag spät',
                        'Samstag open end': 'Samstag open end',
                        'Samstag dauer': 'Samstag dauer',
                        'Sonntag früh': 'Sonntag früh',
                        'Sonntag mittag': 'Sonntag mittag',
                        'Sonntag spät': 'Sonntag spät',
                        'Sonntag open end': 'Sonntag open end',
                        'Sonntag dauer': 'Sonntag dauer',
                    };

                    for (const key in schichtMapping) {
                        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                        // @ts-expect-error
                        if (row[key] && row[key].toLowerCase() === 'x') {
                            verfuegbareSchichtenArray.push(schichtMapping[key]);
                        }
                    }

                    // Weisen Sie immer ein Team zu
                    const assignedTeam = teams[teamIndex % teams.length]?.team || '';
                    teamIndex++;

                    await addDoc(mitarbeiterCollection, {
                        name: name,
                        extraschicht: row.extraschicht ? row.extraschicht.toLowerCase() === 'ja' : false,
                        funk: row.funk ? row.funk.toLowerCase() === 'ja' : false,
                        raeumungsposition: row.raeumungsposition ? row.raeumungsposition.toLowerCase() === 'ja' : false,
                        verfuegbareSchichten: verfuegbareSchichtenArray.join('; '),
                        details: row.details || '',
                        team: assignedTeam,
                    });
                }

                setUploading(false);
                setUploadSuccess(true);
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
        <div className="flex flex-row gap-4">
            <div className="max-w-sm">
                <input type="file" className="input" id="fileInputLabel" accept=".csv, .tsv" onChange={handleFileChange}/>
            </div>
            <button
                className="btn"
                onClick={handleImport} disabled={uploading || !csvFile || teams.length === 0}>
                {uploading ? 'Importiere...' : 'Importieren'}
            </button>

            {uploadSuccess && <p style={{color: 'green'}}>Daten erfolgreich importiert!</p>}
            {uploadError && <p style={{color: 'red'}}>Fehler beim Importieren: {uploadError}</p>}
        </div>
    );
};

export default ImportCSVToFirebase;