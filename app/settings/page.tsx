'use client';

import React, { useState, useEffect } from "react";
import TeamsList from "@/app/settings/TeamsList";
import AppSettings from "@/app/settings/AppSettings";
import ImportCSVToFirebase from "@/app/components/ImportCSVToFirebase"; // Import der Import-Komponente
import MitarbeiterExport from "@/app/components/MitarbeiterExport"; // Import der Export-Komponente
import { collection, getDocs, writeBatch } from "firebase/firestore"; // Firebase-Importe für Löschen
import { db } from "@/app/lib/firebase";
import getMitarbeiter from "@/app/lib/getMitarbeiter"; // Um die Mitarbeiterliste für den Export zu holen
import getTeams from "@/app/lib/getTeams"; // Um die Teamliste für den Export zu holen
import { Mitarbeiter, Teams } from "@/app/lib/types";


export default function Settings() {
    const [mitarbeiterListe, setMitarbeiterListe] = useState<Mitarbeiter[]>([]);
    const [teamsListe, setTeamsListe] = useState<Teams[]>([]);
    const [loadingMitarbeiter, setLoadingMitarbeiter] = useState(true);
    const [deletingMitarbeiter, setDeletingMitarbeiter] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const [deleteSuccess, setDeleteSuccess] = useState(false);

    // Mitarbeiterliste für den Export laden
    useEffect(() => {
        const unsubscribe = getMitarbeiter((fetchedMitarbeiter) => {
            setMitarbeiterListe(fetchedMitarbeiter);
            setLoadingMitarbeiter(false);
        });
        return () => unsubscribe();
    }, []);

    // Teamliste für den Export laden
    useEffect(() => {
        getTeams((fetchedTeams) => {
            setTeamsListe(fetchedTeams);
        });
        return;
    }, []);

    const handleDeleteAllMitarbeiter = async () => {
        // Bestätigungsdialog (ersetze dies für ein echtes UI durch ein Modal)
        const confirmation = window.confirm(
            'Sind Sie sicher, dass Sie ALLE Mitarbeiter unwiderruflich löschen möchten?\n' +
            'Diese Aktion kann NICHT rückgängig gemacht werden!'
        );

        if (!confirmation) {
            return;
        }

        setDeletingMitarbeiter(true);
        setDeleteError(null);
        setDeleteSuccess(false);

        try {
            const mitarbeiterCollectionRef = collection(db, 'mitarbeiter');
            const querySnapshot = await getDocs(mitarbeiterCollectionRef);
            const batch = writeBatch(db);
            let deletedCount = 0;

            querySnapshot.docs.forEach((doc) => {
                batch.delete(doc.ref);
                deletedCount++;
            });

            await batch.commit();
            console.log(`Erfolgreich ${deletedCount} Mitarbeiter gelöscht.`);
            setDeleteSuccess(true);
            setMitarbeiterListe([]); // Leere die Liste nach dem Löschen
        } catch (error) {
            console.error('Fehler beim Löschen aller Mitarbeiter:', error);
            setDeleteError('Fehler beim Löschen der Mitarbeiter: ' + (error as Error).message);
        } finally {
            setDeletingMitarbeiter(false);
        }
    };

    return (
        <div className='p-4 bg-base-200'>
            <AppSettings/>
            <TeamsList/>

            <h1 className='text-2xl font-bold mb-4 mt-8'>Mitarbeiter-Verwaltung</h1>

            {/* Mitarbeiter importieren */}
            <ImportCSVToFirebase/>

            {/* Mitarbeiter exportieren */}
            <MitarbeiterExport mitarbeiterListe={mitarbeiterListe} teamsListe={teamsListe} />

            {/* Alle Mitarbeiter löschen */}
            <div className='card rounded-lg my-4 p-4 shadow-md bg-base-100'>
                <h2 className='text-xl font-bold mb-4'>Alle Mitarbeiter löschen</h2>
                <p className='text-sm text-gray-500 mb-4'>
                    WARNUNG: Diese Aktion löscht unwiderruflich alle Mitarbeiterdaten aus der Datenbank.
                    Stelle sicher, dass du ein Backup hast (z.B. durch den Export oben)!
                </p>
                <button
                    className='btn btn-error'
                    onClick={handleDeleteAllMitarbeiter}
                    disabled={deletingMitarbeiter || loadingMitarbeiter}
                >
                    {deletingMitarbeiter ? 'Lösche...' : 'Alle Mitarbeiter löschen'}
                </button>
                {deleteSuccess && <p className='text-green-500 mt-2'>Alle Mitarbeiter erfolgreich gelöscht!</p>}
                {deleteError && <p className='text-red-500 mt-2'>Fehler: {deleteError}</p>}
                {loadingMitarbeiter && <p className='text-gray-500 mt-2'>Lade Mitarbeiter für den Löschvorgang...</p>}
            </div>
        </div>
    );
}
