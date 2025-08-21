'use client';

import React, { useState, useEffect } from "react";
import TeamsList from "@/app/settings/TeamsList";
import AppSettings from "@/app/settings/AppSettings";
import ImportCSVToFirebase from "@/app/components/ImportCSVToFirebase"; // Import der Import-Komponente
import MitarbeiterExport from "@/app/components/MitarbeiterExport"; // Import der Export-Komponente
import { collection, getDocs, writeBatch, doc } from "firebase/firestore"; // Firebase-Importe für Löschen (doc hinzugefügt)
import { db } from '@/app/lib/firebase';
import getMitarbeiter from "@/app/lib/getMitarbeiter"; // Um die Mitarbeiterliste für den Export zu holen
import getTeams from "@/app/lib/getTeams"; // Um die Teamliste für den Export zu holen
import getPositions from "@/app/lib/getPositions"; // Um die Positionenliste für Zuweisungen zu holen
import { Mitarbeiter, Teams, Position } from "@/app/lib/types";


export default function Settings() {
    const [mitarbeiterListe, setMitarbeiterListe] = useState<Mitarbeiter[]>([]);
    const [teamsListe, setTeamsListe] = useState<Teams[]>([]);
    const [positionenListe, setPositionenListe] = useState<Position[]>([]); // Hinzugefügt für Zuweisungsverwaltung
    const [loadingMitarbeiter, setLoadingMitarbeiter] = useState(true);
    const [loadingTeams, setLoadingTeams] = useState(true);
    const [loadingPositions, setLoadingPositions] = useState(true); // Hinzugefügt für Zuweisungsverwaltung
    const [deletingMitarbeiter, setDeletingMitarbeiter] = useState(false);
    const [deleteMitarbeiterError, setDeleteMitarbeiterError] = useState<string | null>(null);
    const [deleteMitarbeiterSuccess, setDeleteMitarbeiterSuccess] = useState(false);

    // NEU: States für das Löschen von Zuweisungen
    const [deletingAssignments, setDeletingAssignments] = useState(false);
    const [deleteAssignmentsError, setDeleteAssignmentsError] = useState<string | null>(null);
    const [deleteAssignmentsSuccess, setDeleteAssignmentsSuccess] = useState(false);


    // Mitarbeiterliste für den Export laden
    useEffect(() => {
        getMitarbeiter((fetchedMitarbeiter) => {
            setMitarbeiterListe(fetchedMitarbeiter);
            setLoadingMitarbeiter(false);
        });
        return;
    }, []);

    // Teamliste für den Export laden
    useEffect(() => {
        getTeams((fetchedTeams) => {
            setTeamsListe(fetchedTeams);
            setLoadingTeams(false);
        });
        return;
    }, []);

    // NEU: Positionenliste für Zuweisungsverwaltung laden
    useEffect(() => {
        const unsubscribe = getPositions((fetchedPositions) => {
            setPositionenListe(fetchedPositions);
            setLoadingPositions(false);
        });
        return () => unsubscribe();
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
        setDeleteMitarbeiterError(null);
        setDeleteMitarbeiterSuccess(false);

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
            setDeleteMitarbeiterSuccess(true);
            setMitarbeiterListe([]); // Leere die Liste nach dem Löschen
        } catch (error) {
            console.error('Fehler beim Löschen aller Mitarbeiter:', error);
            setDeleteMitarbeiterError('Fehler beim Löschen der Mitarbeiter: ' + (error as Error).message);
        } finally {
            setDeletingMitarbeiter(false);
        }
    };

    // NEU: Funktion zum Löschen aller Zuweisungen
    const handleDeleteAllAssignments = async () => {
        const confirmation = window.confirm(
            'Sind Sie sicher, dass Sie ALLE Zuweisungen unwiderruflich löschen möchten?\n' +
            'Dies entfernt nur die Zuweisungen, nicht die Positionen oder Mitarbeiter selbst.'
        );

        if (!confirmation) {
            return;
        }

        setDeletingAssignments(true);
        setDeleteAssignmentsError(null);
        setDeleteAssignmentsSuccess(false);

        try {
            const positionsCollectionRef = collection(db, 'position');
            const querySnapshot = await getDocs(positionsCollectionRef);
            const batch = writeBatch(db);
            let updatedCount = 0;

            querySnapshot.docs.forEach((docSnapshot) => {
                const positionRef = doc(db, 'position', docSnapshot.id);
                // Setzt das 'assignments'-Feld auf ein leeres Objekt, um alle Zuweisungen zu entfernen
                batch.update(positionRef, { assignments: {} });
                updatedCount++;
            });

            await batch.commit();
            console.log(`Erfolgreich Zuweisungen für ${updatedCount} Positionen gelöscht.`);
            setDeleteAssignmentsSuccess(true);
            // Optional: Lokalen Zustand der Positionen aktualisieren, um leere Zuweisungen anzuzeigen
            setPositionenListe(prev => prev.map(p => ({ ...p, assignments: {} })));
        } catch (error) {
            console.error('Fehler beim Löschen aller Zuweisungen:', error);
            setDeleteAssignmentsError('Fehler beim Löschen der Zuweisungen: ' + (error as Error).message);
        } finally {
            setDeletingAssignments(false);
        }
    };

    return (
        <div className='p-4 bg-base-200'>
            <AppSettings/>
            <TeamsList/>

            <h1 className='text-2xl font-bold mb-4 mt-8'>Mitarbeiter- und Zuweisungsverwaltung</h1>

            {/* Mitarbeiter importieren */}
            <ImportCSVToFirebase/>

            {/* Mitarbeiter exportieren */}
            <MitarbeiterExport mitarbeiterListe={mitarbeiterListe} teamsListe={teamsListe} />

            {/* Alle Zuweisungen löschen */}
            <div className='card rounded-lg my-4 p-4 shadow-md bg-base-100'>
                <h2 className='text-xl font-bold mb-4'>Alle Zuweisungen löschen</h2>
                <p className='text-sm text-gray-500 mb-4'>
                    WARNUNG: Diese Aktion löscht unwiderruflich alle Mitarbeiter-Zuweisungen zu Positionen.
                    Die Positionen und Mitarbeiter selbst bleiben erhalten.
                </p>
                <button
                    className='btn btn-warning'
                    onClick={handleDeleteAllAssignments}
                    disabled={deletingAssignments || loadingPositions}
                >
                    {deletingAssignments ? 'Lösche Zuweisungen...' : 'Alle Zuweisungen löschen'}
                </button>
                {deleteAssignmentsSuccess && <p className='text-green-500 mt-2'>Alle Zuweisungen erfolgreich gelöscht!</p>}
                {deleteAssignmentsError && <p className='text-red-500 mt-2'>Fehler: {deleteAssignmentsError}</p>}
                {loadingPositions && <p className='text-gray-500 mt-2'>Lade Positionen für den Löschvorgang...</p>}
            </div>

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
                    {deletingMitarbeiter ? 'Lösche Mitarbeiter...' : 'Alle Mitarbeiter löschen'}
                </button>
                {deleteMitarbeiterSuccess && <p className='text-green-500 mt-2'>Alle Mitarbeiter erfolgreich gelöscht!</p>}
                {deleteMitarbeiterError && <p className='text-red-500 mt-2'>Fehler: {deleteMitarbeiterError}</p>}
                {loadingMitarbeiter && <p className='text-gray-500 mt-2'>Lade Mitarbeiter für den Löschvorgang...</p>}
            </div>
        </div>
    );
}
