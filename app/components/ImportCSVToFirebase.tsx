import React, { useState, useEffect } from 'react';
import { db } from '@/app/lib/firebase';
import { parse } from 'papaparse';
import { addDoc, collection } from 'firebase/firestore';
import getTeams from "@/app/lib/getTeams";
import { Teams } from "@/app/lib/types";

const ImportCSVToFirebase = () => {
    const [csvFile, setCsvFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [uploadSuccess, setUploadSuccess] = useState(false);
    const [uploadError, setUploadError] = useState(null);
    const [teams, setTeams] = useState<Teams[]>([]); // Zustand für die Teams

    useEffect(() => {
        getTeams((fetchedTeams) => {
            setTeams(fetchedTeams);
        });
    }, []); // Leere Abhängigkeitsliste, um nur beim Mounten aufgerufen zu werden

    const handleFileChange = (event) => {
        setCsvFile(event.target.files[0]);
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
                const tsvData = e.target.result;
                const { data, error } = parse(tsvData, {
                    header: true,
                    skipEmptyLines: true,
                    delimiter: '\t',
                });

                if (error) {
                    console.error('Fehler beim Parsen der TSV-Datei:', error);
                    setUploadError('Fehler beim Lesen der TSV-Datei.');
                    setUploading(false);
                    return;
                }

                if (teams.length === 0) {
                    alert('Es sind keine Teams in der Datenbank vorhanden. Bitte fügen Sie zuerst Teams hinzu.');
                    setUploading(false);
                    return;
                }

                const mitarbeiterCollection = collection(db, 'mitarbeiter');

                for (const row of data) {
                    const name = `${row['Vorname'] || ''} ${row['Nachname'] || ''}`.trim();
                    const verfuegbareSchichtenArray = [];

                    const schichtMapping = {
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
                        if (row[key] && row[key].toLowerCase() === 'x') {
                            verfuegbareSchichtenArray.push(schichtMapping[key]);
                        }
                    }

                    // Weisen Sie immer ein Team zu
                    const assignedTeam = teams[teamIndex % teams.length]?.team || '';
                    teamIndex++;

                    await addDoc(mitarbeiterCollection, {
                        name: name,
                        extraschicht: row['extraschicht'] ? row['extraschicht'].toLowerCase() === 'ja' : false,
                        funk: row['funk'] ? row['funk'].toLowerCase() === 'ja' : false,
                        raeumungsposition: row['raeumungsposition'] ? row['raeumungsposition'].toLowerCase() === 'ja' : false,
                        verfuegbareSchichten: verfuegbareSchichtenArray.join('; '),
                        details: row['details'] || '',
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
        } catch (error) {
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