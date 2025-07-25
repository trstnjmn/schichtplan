'use client';

import React, { useEffect, useState } from "react";
import getTeams from "@/app/lib/getTeams";
import { addDoc, collection, deleteDoc, doc, updateDoc } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import { Position, Teams} from "@/app/lib/types";

interface PositionModalProbs {
    isOpen: boolean;
    onClose: () => void;
    initialPosition: Position | null;
    onPositionAdded?: (newPosition: Position) => void;
    onPositionUpdated?: (updatedPosition: Position) => void;
    onPositionDeleted?: (deletedPositionId: string) => void;
}

const AddPosition = ({ isOpen, onClose, initialPosition, onPositionAdded, onPositionUpdated, onPositionDeleted }: PositionModalProbs) => {
    const [position, setPosition] = useState('');
    const [schicht, setSchicht] = useState('');
    const [funk, setFunk] = useState(false);
    const [raeumungsposition, setRaeumungsposition] = useState(false);
    const [elder, setElder] = useState(false);
    const [details, setDetails] = useState('');
    const [team, setTeam] = useState('');
    const [mitarbeiter, setMitarbeiter] = useState('');
    const [von, setVon] = useState('');
    const [bis, setBis] = useState('');
    const [teams, setTeams] = useState<Teams[]>([]);

    useEffect(() => {
        if (initialPosition) {
            setPosition(initialPosition.position ?? '');
            setSchicht(initialPosition.schicht ?? '');
            setFunk(initialPosition.funk ?? false);
            setRaeumungsposition(initialPosition.raeumungsposition ?? false);
            setElder(initialPosition.elder ?? false);
            setDetails(initialPosition.details ?? '');
            setTeam(initialPosition.team ?? '');
            setMitarbeiter(initialPosition.mitarbeiter ?? '');
            setVon(initialPosition.von ?? '');
            setBis(initialPosition.bis ?? '');
        } else {
            setPosition('');
            setSchicht('');
            setFunk(false);
            setRaeumungsposition(false);
            setElder(false);
            setDetails('');
            setTeam('');
            setMitarbeiter('');
            setVon('');
            setBis('');
        }
    }, [initialPosition, isOpen]);

    useEffect(() => {
        getTeams((fetchedTeams) => {
            setTeams(fetchedTeams);
        });
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const positionsDataToUpdate = {
            position,
            schicht,
            funk,
            raeumungsposition,
            elder,
            details,
            team,
            mitarbeiter: mitarbeiter,
            von,
            bis,
        };

        try {
            if (initialPosition?.positionsId) {
                const positionsDocRef = doc(db, 'position', initialPosition.positionsId);
                await updateDoc(positionsDocRef, positionsDataToUpdate);
                onPositionUpdated?.({ positionsId: initialPosition.positionsId, ...positionsDataToUpdate });
            } else {
                const mitarbeiterCollectionRef = collection(db, 'position');
                const docRef = await addDoc(mitarbeiterCollectionRef, positionsDataToUpdate);
                onPositionAdded?.({ positionsId: docRef.id, ...positionsDataToUpdate });
            }
            onClose();
        } catch (error) {
            window.alert('Fehler beim Hinzufügen/Aktualisieren der Position');
            console.error('Fehler beim Hinzufügen/Aktualisieren der Position:', error);
        }
    };

    const handleDelete = async () => {
        if (initialPosition?.positionsId) {
            try {
                const positionsDocRef = doc(db, 'position', initialPosition.positionsId);
                await deleteDoc(positionsDocRef);
                onPositionDeleted?.(initialPosition.positionsId);
                onClose();
            } catch (error) {
                window.alert('Fehler beim Löschen der Position');
                console.error('Fehler beim Löschen der Position:', error);
            }
        }
    };

    if (!isOpen) return null;

    return (
        <div className='fixed inset-0 bg-base-300/60 flex items-center justify-center z-50 p-4'>
            <div className='bg-base-200 rounded-xl shadow-xl w-full m-2 md:m-16 relative flex flex-col'>
                <h1 className='bg-base-300/10 rounded-t-lg p-4 text-xl font-bold'>{initialPosition?.positionsId ? 'Position bearbeiten' : 'Neue Position hinzufügen'}</h1>
                <div className='p-4'>
                    <form onSubmit={handleSubmit} className='needs-validation peer grid gap-4'>
                        <div>
                            <label htmlFor='position' className='label-text'>Position</label>
                            <input
                                type='text'
                                id='position'
                                className='input'
                                value={position}
                                onChange={(e) => setPosition(e.target.value)}
                                placeholder='Position'
                                required
                            />
                        </div>
                        <div className='grid grid-cols-2 gap-4'>
                            <div>
                                <label htmlFor='team' className='label-text'>Team</label>
                                <select
                                    id='team'
                                    className='select'
                                    value={team}
                                    onChange={(e) => setTeam(e.target.value)}
                                >
                                    <option value="">Team auswählen ...</option>
                                    {teams.map((team) => (
                                        <option key={team.teamId} value={team.team}>
                                            {team.team}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor='schicht' className='label-text'>Tageszeit</label>
                                <select
                                    id='schicht'
                                    className='select select-bordered'
                                    value={schicht}
                                    onChange={(e) => setSchicht(e.target.value)}
                                    required
                                >
                                    <option value=''>Tageszeit auswählen ...</option>
                                    <option value="Freitag Früh">Freitag Früh</option>
                                    <option value="Freitag Mittag">Freitag Mittag</option>
                                    <option value="Freitag Spät">Freitag Spät</option>
                                    <option value="Freitag Open End">Freitag Open End</option>
                                    <option value="Freitag Dauer">Freitag Dauer</option>
                                    <option value="Samstag Früh">Samstag Früh</option>
                                    <option value="Samstag Mittag">Samstag Mittag</option>
                                    <option value="Samstag Spät">Samstag Spät</option>
                                    <option value="Samstag Open End">Samstag Open End</option>
                                    <option value="Samstag Dauer">Samstag Dauer</option>
                                    <option value="Sonntag Früh">Sonntag Früh</option>
                                    <option value="Sonntag Mittag">Sonntag Mittag</option>
                                    <option value="Sonntag Spät">Sonntag Spät</option>
                                    <option value="Sonntag Open End">Sonntag Open End</option>
                                    <option value="Sonntag Dauer">Sonntag Dauer</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor='von' className='label-text'>Von</label>
                                <input
                                    type='time'
                                    id='von'
                                    className='input'
                                    value={von}
                                    onChange={(e) => setVon(e.target.value)}
                                    required
                                />
                            </div>
                            <div>
                                <label htmlFor='bis' className='label-text'>Bis</label>
                                <input
                                    type='time'
                                    id='bis'
                                    className='input'
                                    value={bis}
                                    onChange={(e) => setBis(e.target.value)}
                                    required
                                />
                            </div>
                            <div>
                                <label className='label-text flex items-center gap-2'>
                                    <input
                                        type='checkbox'
                                        className='checkbox'
                                        checked={funk}
                                        onChange={(e) => setFunk(e.target.checked)}
                                    />
                                    <span className='label-text'>Funk</span>
                                </label>
                            </div>
                            <div>
                                <label className='label-text flex items-center gap-2'>
                                    <input
                                        type='checkbox'
                                        className='checkbox'
                                        checked={raeumungsposition}
                                        onChange={(e) => setRaeumungsposition(e.target.checked)}
                                    />
                                    <span
                                        className='label-text'>Räumungsposition</span>
                                </label>
                            </div>
                            <div>
                                <label className='label-text flex items-center gap-2'>
                                    <input
                                        type='checkbox'
                                        className='checkbox'
                                        checked={elder}
                                        onChange={(e) => setElder(e.target.checked)}
                                    />
                                    <span className='label-text'>Nur Älteste</span>
                                </label>
                            </div>
                        </div>
                        <div>
                            <label htmlFor='details' className='label-text'>Information</label>
                            <textarea
                                id='details'
                                className='textarea'
                                rows={8}
                                value={details}
                                onChange={(e) => setDetails(e.target.value)}
                                placeholder='Information'
                            />
                        </div>
                        <div className='flex justify-end gap-2'>
                            <button
                                type='button'
                                className='btn'
                                onClick={onClose}>
                                Abbrechen
                            </button>
                            {initialPosition?.positionsId && (
                                <button
                                    type="button"
                                    className='btn btn-error'
                                    onClick={handleDelete}>
                                    Löschen
                                </button>
                            )}
                            <button type='submit'
                                    className='btn btn-primary'>
                                {initialPosition?.positionsId ? 'Speichern' : 'Hinzufügen'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default AddPosition;
