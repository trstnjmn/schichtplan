'use client';

import React, { useState, useEffect } from "react";
import { Teams, Link } from "@/app/lib/types"; // Make sure to import Link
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
    const [links, setLinks] = useState<Link[]>([]);
    const [newLinkTitle, setNewLinkTitle] = useState(''); // Geändert von newLinkName
    const [newLinkUrl, setNewLinkUrl] = useState('');     // Behält 'newLinkUrl' für das Eingabefeld

    useEffect(() => {
        if (initialData) {
            setTeamName(initialData.team);
            // Sicherstellen, dass Links korrekt auf das neue Format abgebildet werden
            setLinks(initialData.links?.map(link => ({
                title: link.title || '', // Verwende title
                link: link.link || ''    // Verwende link
            })) || []);
        } else {
            setTeamName('');
            setLinks([]);
        }
        setNewLinkTitle(''); // Zustand zurücksetzen
        setNewLinkUrl('');  // Zustand zurücksetzen
    }, [initialData, isOpen]);

    if (!isOpen) return null;

    const handleAddLink = () => {
        if (newLinkTitle.trim() && newLinkUrl.trim()) {
            setLinks([...links, { title: newLinkTitle, link: newLinkUrl }]); // Jetzt mit 'title' und 'link'
            setNewLinkTitle('');
            setNewLinkUrl('');
        }
    };

    const handleRemoveLink = (index: number) => {
        setLinks(links.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!teamName.trim()) {
            console.error('Teamname darf nicht leer sein.');
            return;
        }

        const userId = auth.currentUser?.uid;
        if (!db || !userId) {
            console.error('Benutzer ist nicht authentifiziert oder Firestore-Datenbank nicht verfügbar.');
            return;
        }

        const teamsCollectionRef = collection(db, 'team');

        try {
            const teamDataToSave = { team: teamName, links: links };

            if (initialData) {
                const teamDocRef = doc(teamsCollectionRef, initialData.teamId);
                await updateDoc(teamDocRef, teamDataToSave);

                onTeamUpdated({ ...initialData, ...teamDataToSave });
                onClose();
            } else {
                const docRef = await addDoc(teamsCollectionRef, teamDataToSave);

                const newTeam: Teams = { teamId: docRef.id, ...teamDataToSave };
                onTeamAdded(newTeam);
                onClose();
            }
        } catch (error) {
            console.error('Fehler beim Speichern des Teams:', error);
        }
    };

    return (
        <div className='fixed inset-0 bg-base-300/60 flex items-center justify-center z-50 p-4'>
            <div className='modal-content'>
                <div className='modal-header'>
                    <h1 className='modal-title'>{initialData ? 'Team bearbeiten' : 'Neues Team hinzufügen'}</h1>
                    <button type="button" className="btn btn-text btn-circle btn-sm absolute end-3 top-3"
                            aria-label="Close" data-overlay="#slide-up-animated-modal"
                            onClick={onClose}>
                        <span className="icon-[tabler--x] size-4"></span>
                    </button>
                </div>
                <div className='modal-body'>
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
                            <label className='label-text'>Links:</label>
                            {links.map((link, index) => (
                                <div key={link.link + link.title + index} className='flex items-center gap-2 p-2 mb-4 bg-base-100 rounded-md'>
                                    <a href={link.link} target='_blank' rel='noopener noreferrer' className='link link-primary flex-grow truncate'>
                                        {link.title} {/* Jetzt mit link.title */}
                                    </a>
                                    <button type='button' className='btn btn-circle btn-text btn-error' onClick={() => handleRemoveLink(index)}>
                                        <span className='icon-[tabler--trash] size-5'></span>
                                    </button>
                                </div>
                            ))}
                            <div className='flex gap-2 mt-2'>
                                <input
                                    type='text'
                                    className='input input-sm flex-grow'
                                    value={newLinkTitle} // Jetzt mit newLinkTitle
                                    onChange={(e) => setNewLinkTitle(e.target.value)}
                                    placeholder='Link-Titel'
                                />
                                <input
                                    type='url'
                                    className='input input-sm flex-grow'
                                    value={newLinkUrl}
                                    onChange={(e) => setNewLinkUrl(e.target.value)}
                                    placeholder='Link-URL'
                                />
                                <button
                                    type='button'
                                    className='btn btn-sm btn-accent'
                                    onClick={handleAddLink}>
                                    Link hinzufügen
                                </button>
                            </div>
                        </div>

                        <div className='modal-footer p-0 mt-4'>
                            <button
                                type='button'
                                className='btn'
                                onClick={() => {
                                    onClose();
                                    setTeamName('');
                                    setLinks([]);
                                    setNewLinkTitle(''); // Zustand zurücksetzen
                                    setNewLinkUrl('');  // Zustand zurücksetzen
                                }}>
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