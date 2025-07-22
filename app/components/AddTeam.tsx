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

    useEffect(() => {
        if (initialData) {
            setTeamName(initialData.team);
            setTeamLink(initialData.link || '');
        } else {
            setTeamName('');
            setTeamLink('');
        }
    }, [initialData, isOpen]);

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!teamName.trim()) {
            return;
        }

        const userId = auth.currentUser?.uid;
        if (!db || !userId) {
            return;
        }

        const teamsCollectionRef = collection(db, 'team');

        try {
            if (initialData) {
                const teamDocRef = doc(teamsCollectionRef, initialData.teamId);
                await updateDoc(teamDocRef, { team: teamName, link: teamLink });

                onTeamUpdated({ ...initialData, team: teamName, link: teamLink });
                onClose();
            } else {
                const docRef = await addDoc(teamsCollectionRef, { team: teamName, link: teamLink }); // Include link in add

                const newTeam: Teams = { teamId: docRef.id, team: teamName, link: teamLink };
                onTeamAdded(newTeam);
                onClose();
            }
        } catch (error) {
            window.alert('Fehler beim Speichern des Teams');
            console.error('Fehler beim Speichern des Teams:', error);
        }
    };

    return (
        <div className='fixed inset-0 bg-base-300/60 flex items-center justify-center z-50 p-4'>
            <div className='bg-base-200 rounded-xl shadow-xl w-full m-2 md:m-16 relative flex flex-col'>
                <h1 className='bg-base-300/10 rounded-t-lg p-4 text-xl font-bold'>{initialData ? 'Team bearbeiten' : 'Neues Team hinzufügen'}</h1>
                <div className='p-4'>
                    <form onSubmit={handleSubmit} className='needs-validation peer grid gap-4'>
                        <div>
                            <label htmlFor="teamName" className='label-text'>Teamname:</label>
                            <input
                                type='text'
                                id='teamName'
                                className='input'
                                value={teamName}
                                onChange={(e) => setTeamName(e.target.value)}
                                placeholder='Teamname eingeben'
                                required
                            />
                        </div>
                        <div>
                            <label htmlFor='teamLink' className='label-text'>Info Link:</label>
                            <input
                                type='url'
                                id='teamLink'
                                className='input'
                                value={teamLink}
                                onChange={(e) => setTeamLink(e.target.value)}
                                placeholder='https://example.com'
                            />
                        </div>
                        <div className='flex justify-end gap-2'>
                            <button
                                type='button'
                                className='btn'
                                onClick={() => {
                                    onClose();
                                    setTeamName('')
                                    setTeamLink('');
                                }}
                            >
                                Abbrechen
                            </button>
                            <button
                                type='submit'
                                className='btn btn-primary'>
                               Speichern
                            </button>
                        </div>
                    </form>
                </div>

            </div>
        </div>
    );
};

export default AddTeam;