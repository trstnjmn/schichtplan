'use client';

import React, { useState, useEffect } from "react";
import { Teams } from "@/app/lib/types";
import { db, auth } from '@/app/lib/firebase';
import { doc, addDoc, updateDoc, collection } from "firebase/firestore";

interface AddTeamProps {
    isOpen: boolean;
    onClose: () => void;
    initialData?: Teams;
    onTeamAdded: (newTeam: Teams) => void;
    onTeamUpdated: (updatedTeam: Teams) => void;
}

const AddTeam = ({ isOpen, onClose, initialData, onTeamAdded, onTeamUpdated }: AddTeamProps) => {
    const [teamName, setTeamName] = useState('');
    const [teamLink, setTeamLink] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        if (initialData) {
            setTeamName(initialData.team);
            setTeamLink(initialData.link || '');
        } else {
            setTeamName('');
            setTeamLink('');
        }
        setMessage('');
    }, [initialData, isOpen]);

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setMessage('');

        if (!teamName.trim()) {
            setMessage('Teamname darf nicht leer sein.');
            setIsSaving(false);
            return;
        }

        const userId = auth.currentUser?.uid;
        if (!db || !userId) {
            setMessage("Fehler: Datenbank oder Benutzer-Authentifizierung nicht verfügbar. Bitte versuchen Sie es später erneut.");
            setIsSaving(false);
            return;
        }

        const teamsCollectionRef = collection(db, 'team');

        try {
            if (initialData) {
                const teamDocRef = doc(teamsCollectionRef, initialData.teamId);
                await updateDoc(teamDocRef, { team: teamName, link: teamLink });

                onTeamUpdated({ ...initialData, team: teamName, link: teamLink });
                setMessage('Team erfolgreich aktualisiert!');
                onClose();
            } else {
                const docRef = await addDoc(teamsCollectionRef, { team: teamName, link: teamLink }); // Include link in add

                const newTeam: Teams = { teamId: docRef.id, team: teamName, link: teamLink };
                onTeamAdded(newTeam);
                setMessage('Team erfolgreich hinzugefügt!');
                onClose();
            }
        } catch (error) {
            console.error("Fehler beim Speichern des Teams:", error);
            setMessage(`Ein unerwarteter Fehler ist aufgetreten: ${error instanceof Error ? error.message : String(error)}`);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center">
            <div className="bg-white m-4 md:w-1/3 rounded-lg shadow-base-300/20 shadow-sm">
                <h1 className="bg-base-300/10 rounded-t-lg p-4 text-xl font-bold">
                    {initialData ? 'Team bearbeiten' : 'Neues Team hinzufügen'}
                </h1>
                <div className="w-full p-4">
                    <form onSubmit={handleSubmit} className="needs-validation peer grid gap-y-4">
                        <div>
                            <label htmlFor="teamName" className="label-text">Teamname:</label>
                            <input
                                type="text"
                                id="teamName"
                                className="input w-full"
                                value={teamName}
                                onChange={(e) => setTeamName(e.target.value)}
                                disabled={isSaving}
                                placeholder="Teamname eingeben"
                                required
                            />
                        </div>
                        <div>
                            <label htmlFor="teamLink" className="label-text">
                                Info Link (Optional):
                            </label>
                            <input
                                type="url"
                                id="teamLink"
                                className="input w-full"
                                value={teamLink}
                                onChange={(e) => setTeamLink(e.target.value)}
                                disabled={isSaving}
                                placeholder="https://example.com"
                            />
                        </div>
                        {message && (
                            <p className={`mb-4 text-center ${message.includes('Fehler') ? 'text-red-500' : 'text-green-500'}`}>
                                {message}
                            </p>
                        )}
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                className="btn"
                                onClick={() => {
                                    onClose();
                                    setTeamName('')
                                    setTeamLink('');
                                    setMessage('');
                                }}
                                disabled={isSaving}
                            >
                                Abbrechen
                            </button>
                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={isSaving}
                            >
                                {isSaving ? 'Speichern...' : 'Speichern'}
                            </button>
                        </div>
                    </form>
                </div>

            </div>
        </div>
    );
};

export default AddTeam;