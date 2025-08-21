'use client';

import React, { useState, useEffect } from "react";
import TeamsList from "@/app/settings/TeamsList";
import AppSettings from "@/app/settings/AppSettings";
import ImportCSVToFirebase from "@/app/components/ImportCSVToFirebase"; // Import der Import-Komponente
import MitarbeiterExport from "@/app/components/MitarbeiterExport"; // Import der Export-Komponente
import ImportPositionsCSVToFirebase from "@/app/components/ImportPositionsCSVToFirebase"; // NEU: Import für Positionen
import PositionExport from "@/app/components/PositionExport"; // NEU: Export für Positionen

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

    const [deletingAssignments, setDeletingAssignments] = useState(false);
    const [deleteAssignmentsError, setDeleteAssignmentsError] = useState<string | null>(null);
    const [deleteAssignmentsSuccess, setDeleteAssignmentsSuccess] = useState(false);

    // NEU: States für das Löschen von Positionen
    const [deletingPositions, setDeletingPositions] = useState(false);
    const [deletePositionsError, setDeletePositionsError] = useState<string | null>(null);
    const [deletePositionsSuccess, setDeletePositionsSuccess] = useState(false);


    // Mitarbeiterliste für den Export/Löschen laden
    useEffect(() => {
        const unsubscribe = getMitarbeiter((fetchedMitarbeiter) => {
            setMitarbeiterListe(fetchedMitarbeiter);
            setLoadingMitarbeiter(false);
        });
        return unsubscribe; // KORRIGIERT: Gib die unsubscribe-Funktion zurück
    }, []);

    // Teamliste für den Export laden
    useEffect(() => {
        const unsubscribe = getTeams((fetchedTeams) => {
            setTeamsListe(fetchedTeams);
            setLoadingTeams(false);
        });
        return unsubscribe; // KORRIGIERT: Gib die unsubscribe-funktion zurück
    }, []);

    // Positionenliste für Export/Löschen/Zuweisungsverwaltung laden
    useEffect(() => {
        const unsubscribe = getPositions((fetchedPositions) => {
            setPositionenListe(fetchedPositions);
            setLoadingPositions(false);
        });
        return unsubscribe; // KORRIGIERT: Gib die unsubscribe-Funktion zurück
    }, []);

    const handleDeleteAllMitarbeiter = async () => {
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
                batch.update(positionRef, { assignments: {} });
                updatedCount++;
            });

            await batch.commit();
            console.log(`Erfolgreich Zuweisungen für ${updatedCount} Positionen gelöscht.`);
            setDeleteAssignmentsSuccess(true);
            setPositionenListe(prev => prev.map(p => ({ ...p, assignments: {} }))); // Lokalen Zustand aktualisieren
        } catch (error) {
            console.error('Fehler beim Löschen aller Zuweisungen:', error);
            setDeleteAssignmentsError('Fehler beim Löschen der Zuweisungen: ' + (error as Error).message);
        } finally {
            setDeletingAssignments(false);
        }
    };

    // NEU: Funktion zum Löschen aller Positionen
    const handleDeleteAllPositions = async () => {
        const confirmation = window.confirm(
            'Sind Sie sicher, dass Sie ALLE Positionen unwiderruflich löschen möchten?\n' +
            'Diese Aktion kann NICHT rückgängig gemacht werden!'
        );

        if (!confirmation) {
            return;
        }

        setDeletingPositions(true);
        setDeletePositionsError(null);
        setDeletePositionsSuccess(false);

        try {
            const positionsCollectionRef = collection(db, 'position');
            const querySnapshot = await getDocs(positionsCollectionRef);
            const batch = writeBatch(db);
            let deletedCount = 0;

            querySnapshot.docs.forEach((doc) => {
                batch.delete(doc.ref);
                deletedCount++;
            });

            await batch.commit();
            console.log(`Erfolgreich ${deletedCount} Positionen gelöscht.`);
            setDeletePositionsSuccess(true);
            setPositionenListe([]); // Leere die Liste nach dem Löschen
        } catch (error) {
            console.error('Fehler beim Löschen aller Positionen:', error);
            setDeletePositionsError('Fehler beim Löschen der Positionen: ' + (error as Error).message);
        } finally {
            setDeletingPositions(false);
        }
    };

    return (
        <div className='p-4 bg-base-200'>
            <AppSettings/>
            <TeamsList/>

            <h1 className='text-2xl font-bold mb-4 mt-8'>Mitarbeiter- und Positionsverwaltung</h1>

            {/* Abschnitt für Positionsverwaltung */}
            <h2 className='text-xl font-bold mb-4 mt-8'>Positionen verwalten</h2>
            <ImportPositionsCSVToFirebase />
            <PositionExport positionenListe={positionenListe} teamsListe={teamsListe} /> {/* Nur einmaliger Export */}
            <div className='card rounded-lg my-4 p-4 shadow-md bg-base-100'>
                <h2 className='text-xl font-bold mb-4'>Alle Positionen löschen</h2>
                <p className='text-sm text-gray-500 mb-4'>
                    WARNUNG: Diese Aktion löscht unwiderruflich alle Positionsdaten aus der Datenbank.
                    Stelle sicher, dass du ein Backup hast (z.B. durch den Export oben)!
                </p>
                <button
                    className='btn btn-error'
                    onClick={handleDeleteAllPositions}
                    disabled={deletingPositions || loadingPositions}
                >
                    {deletingPositions ? 'Lösche Positionen...' : 'Alle Positionen löschen'}
                </button>
                {deletePositionsSuccess && <p className='text-green-500 mt-2'>Alle Positionen erfolgreich gelöscht!</p>}
                {deletePositionsError && <p className='text-red-500 mt-2'>Fehler: {deletePositionsError}</p>}
                {loadingPositions && <p className='text-gray-500 mt-2'>Lade Positionen für den Löschvorgang...</p>}
            </div>

            {/* Abschnitt für Mitarbeiterverwaltung */}
            <h2 className='text-xl font-bold mb-4 mt-8'>Mitarbeiter verwalten</h2>
            {/* Mitarbeiter importieren */}
            <ImportCSVToFirebase/>

            {/* Mitarbeiter exportieren - WIEDERHERGESTELLT */}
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
