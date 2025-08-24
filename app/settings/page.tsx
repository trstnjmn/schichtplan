'use client';

import React, { useState, useEffect } from "react";
import TeamsList from "@/app/settings/TeamsList";
import AppSettings from "@/app/settings/AppSettings";
import ImportCSVToFirebase from "@/app/components/ImportCSVToFirebase";
import MitarbeiterExport from "@/app/components/MitarbeiterExport";
import ImportPositionsCSVToFirebase from "@/app/components/ImportPositionsCSVToFirebase";
import PositionExport from "@/app/components/PositionExport";
import { collection, getDocs, writeBatch, doc } from "firebase/firestore";
import { db } from '@/app/lib/firebase';
import getMitarbeiter from "@/app/lib/getMitarbeiter";
import getTeams from "@/app/lib/getTeams";
import getPositions from "@/app/lib/getPositions";
import { Mitarbeiter, Teams, Position } from "@/app/lib/types";


export default function Settings() {
    const [mitarbeiterListe, setMitarbeiterListe] = useState<Mitarbeiter[]>([]);
    const [teamsListe, setTeamsListe] = useState<Teams[]>([]);
    const [positionenListe, setPositionenListe] = useState<Position[]>([]); // Hinzugefügt für Zuweisungsverwaltung
    const [loadingMitarbeiter, setLoadingMitarbeiter] = useState(true);
    const [deletingMitarbeiter, setDeletingMitarbeiter] = useState(false);
    const [deleteMitarbeiterError, setDeleteMitarbeiterError] = useState<string | null>(null);
    const [deleteMitarbeiterSuccess, setDeleteMitarbeiterSuccess] = useState(false);

    const [deletingAssignments, setDeletingAssignments] = useState(false);
    const [deleteAssignmentsError, setDeleteAssignmentsError] = useState<string | null>(null);
    const [deleteAssignmentsSuccess, setDeleteAssignmentsSuccess] = useState(false);

    const [deletingPositions, setDeletingPositions] = useState(false);
    const [deletePositionsError, setDeletePositionsError] = useState<string | null>(null);
    const [deletePositionsSuccess, setDeletePositionsSuccess] = useState(false);


    useEffect(() => {
        getMitarbeiter((fetchedMitarbeiter) => {
            setMitarbeiterListe(fetchedMitarbeiter);
            setLoadingMitarbeiter(false);
        });
        return;
    }, []);

    useEffect(() => {
       getTeams((fetchedTeams) => {
            setTeamsListe(fetchedTeams);
        });
        return;
    }, []);

    useEffect(() => {
        getPositions((fetchedPositions) => {
            setPositionenListe(fetchedPositions);
        });
        return;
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
            <div className='divider px-4'></div>
            <TeamsList/>
            <div className='divider p-4'></div>
            <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-4 p-4'>
                <div className='card flex flex-col gap-4 p-4 rounded-lg shadow-lg bg-base-100'>
                    <ImportPositionsCSVToFirebase/>
                </div>
                <div className='card flex flex-col gap-4 p-4 rounded-lg shadow-lg bg-base-100'>
                    <PositionExport positionenListe={positionenListe} teamsListe={teamsListe}/>
                </div>

                <div className='card flex flex-col gap-4 p-4 rounded-lg shadow-lg bg-base-100'>
                    <div className='card-header p-0'>
                        <h5 className='card-title'>Alle Positionen löschen</h5>
                    </div>
                    <div className='card-body p-0'>
                        <div className="divider my-0"></div>
                        <p>
                            WARNUNG: Diese Aktion löscht unwiderruflich alle Positionsdaten aus der Datenbank.
                            Stelle sicher, dass du ein Backup hast (z.B. durch den Export oben)!
                        </p>
                        {deletePositionsSuccess &&
                            <p className='text-green-500 mt-2'>Alle Positionen erfolgreich gelöscht!</p>
                        }
                        {deletePositionsError &&
                            <p className='text-red-500 mt-2'>Fehler: {deletePositionsError}</p>
                        }
                    </div>
                    <div className='card-action flex-col flex gap-2'>
                        <button
                            className='btn btn-error'
                            onClick={handleDeleteAllPositions}
                            disabled={deletingPositions}
                        >
                            {deletingPositions ? 'Lösche Positionen...' : 'Alle Positionen löschen'}
                        </button>
                    </div>
                </div>
            </div>
            <div className='divider p-4'></div>
            <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-4 p-4'>
                <div className='card flex flex-col gap-4 p-4 rounded-lg shadow-lg bg-base-100'>
                    <ImportCSVToFirebase/>
                </div>
                <div className='card flex flex-col gap-4 p-4 rounded-lg shadow-lg bg-base-100'>
                    <MitarbeiterExport mitarbeiterListe={mitarbeiterListe} teamsListe={teamsListe}/>
                </div>
                <div className='card flex flex-col gap-4 p-4 rounded-lg shadow-lg bg-base-100'>
                    <div className='card-header p-0'>
                        <h5 className='card-title'>Alle Zuweisungen löschen</h5>
                    </div>
                    <div className='card-body p-0'>
                        <div className="divider my-0"></div>
                        <p>
                            WARNUNG: Diese Aktion löscht unwiderruflich alle Mitarbeiter-Zuweisungen zu Positionen.
                            Die Positionen und Mitarbeiter selbst bleiben erhalten.
                        </p>
                        {deleteAssignmentsSuccess &&
                            <p className='text-green-500 mt-2'>Alle Zuweisungen erfolgreich gelöscht!</p>
                        }
                        {deleteAssignmentsError &&
                            <p className='text-red-500 mt-2'>Fehler: {deleteAssignmentsError}</p>
                        }
                    </div>
                    <div className='card-action flex-col flex gap-2'>
                        <button
                            className='btn btn-warning'
                            onClick={handleDeleteAllAssignments}
                            disabled={deletingAssignments}
                        >
                            {deletingAssignments ? 'Lösche Zuweisungen...' : 'Alle Zuweisungen löschen'}
                        </button>
                    </div>
                </div>
                <div className='card flex flex-col gap-4 p-4 rounded-lg shadow-lg bg-base-100'>
                    <div className='card-header p-0'>
                        <h5 className='card-title'>Alle Mitarbeiter löschen</h5>
                    </div>
                    <div className='card-body p-0'>
                        <div className="divider my-0"></div>
                        <p>
                            WARNUNG: Diese Aktion löscht unwiderruflich alle Mitarbeiterdaten aus der Datenbank.
                            Stelle sicher, dass du ein Backup hast (z.B. durch den Export oben)!
                        </p>
                        {deleteMitarbeiterSuccess &&
                            <p className='text-green-500 mt-2'>Alle Mitarbeiter erfolgreich gelöscht!</p>
                        }
                        {deleteMitarbeiterError &&
                            <p className='text-red-500 mt-2'>Fehler: {deleteMitarbeiterError}</p>
                        }
                        {loadingMitarbeiter &&
                            <p className='text-gray-500 mt-2'>Lade Mitarbeiter für den Löschvorgang...</p>
                        }
                    </div>
                    <div className='card-action flex-col flex gap-2'>
                        <button
                            className='btn btn-error'
                            onClick={handleDeleteAllMitarbeiter}
                            disabled={deletingMitarbeiter || loadingMitarbeiter}
                            >
                            {deletingMitarbeiter ? 'Lösche Mitarbeiter...' : 'Alle Mitarbeiter löschen'}
                    </button>
                </div>
                </div>
            </div>
        </div>
    );
}
