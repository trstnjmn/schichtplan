'use client';

import React, { useEffect, useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import { Position, Teams } from "@/app/lib/types";
import getTeams from "@/app/lib/getTeams";

interface BulkEditPositionModalProps {
    isOpen: boolean;
    onClose: () => void;
    positionsToEdit: Position[];
    onPositionsUpdated: (updatedPositions: Position[]) => void;
}

const BulkEditPositionModal: React.FC<BulkEditPositionModalProps> = ({
                                                                         isOpen,
                                                                         onClose,
                                                                         positionsToEdit,
                                                                         onPositionsUpdated
                                                                     }) => {
    const [positionName, setPositionName] = useState('');
    const [team, setTeam] = useState('');
    const [details, setDetails] = useState('');
    const [funk, setFunk] = useState(false);
    const [raeumungsposition, setRaeumungsposition] = useState(false);
    const [elder, setElder] = useState(false); // Added elder state
    const [teams, setTeams] = useState<Teams[]>([]);

    useEffect(() => {
        getTeams((fetchedTeams) => {
            setTeams(fetchedTeams);
        });

        if (positionsToEdit.length > 0) {
            const firstPos = positionsToEdit[0];
            setPositionName(positionsToEdit.every(p => (p.position ?? '') === (firstPos.position ?? '')) ? (firstPos.position ?? '') : '');
            setTeam(positionsToEdit.every(p => (p.team ?? '') === (firstPos.team ?? '')) ? (firstPos.team ?? '') : '');
            setDetails(positionsToEdit.every(p => (p.details ?? '') === (firstPos.details ?? '')) ? (firstPos.details ?? '') : '');

            setFunk(positionsToEdit.every(p => (p.funk ?? false) === (firstPos.funk ?? false)) ? (firstPos.funk ?? false) : false);
            setRaeumungsposition(positionsToEdit.every(p => (p.raeumungsposition ?? false) === (firstPos.raeumungsposition ?? false)) ? (firstPos.raeumungsposition ?? false) : false);
            setElder(positionsToEdit.every(p => (p.elder ?? false) === (firstPos.elder ?? false)) ? (firstPos.elder ?? false) : false);
        } else {
            setPositionName('');
            setTeam('');
            setDetails('');
            setFunk(false);
            setRaeumungsposition(false);
            setElder(false);
        }
    }, [positionsToEdit, isOpen]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        const updatedPositions: Position[] = [];
        try {
            for (const pos of positionsToEdit) {
                if (pos.positionsId) {
                    const positionsDocRef = doc(db, 'position', pos.positionsId);
                    const updateData: Partial<Position> = {};

                    if (positionName !== '') updateData.position = positionName;
                    if (team !== '') updateData.team = team;
                    if (details !== '') updateData.details = details;

                    updateData.funk = funk;
                    updateData.raeumungsposition = raeumungsposition;
                    updateData.elder = elder;

                    await updateDoc(positionsDocRef, updateData);

                    updatedPositions.push({
                        ...pos,
                        ...updateData,
                        position: updateData.position !== undefined ? updateData.position : pos.position,
                        team: updateData.team !== undefined ? updateData.team : pos.team,
                        details: updateData.details !== undefined ? updateData.details : pos.details,
                        funk: updateData.funk !== undefined ? updateData.funk : pos.funk,
                        raeumungsposition: updateData.raeumungsposition !== undefined ? updateData.raeumungsposition : pos.raeumungsposition,
                        elder: updateData.elder !== undefined ? updateData.elder : pos.elder,
                    });
                }
            }
            onPositionsUpdated(updatedPositions);
            onClose();
        } catch (error) {
            window.alert('Fehler beim Aktualisieren der Positionen');
            console.error('Fehler beim Aktualisieren der Positionen:', error);
        }
    };

    if (!isOpen) return null;

    return (
        <div className='fixed inset-0 bg-base-300/60 flex items-center justify-center z-50 p-4'>
            <div className='bg-base-200 rounded-xl shadow-xl w-full m-2 md:m-16 relative flex flex-col'>
                <h1 className='bg-base-300/10 rounded-t-lg p-4 text-xl font-bold'>Ausgewählte Positionen bearbeiten</h1>
                <div className='p-4'>
                    <form onSubmit={handleSubmit} className='needs-validation peer grid gap-4'>
                        <div className='grid grid-cols-2 gap-4'>
                            <div>
                                <label htmlFor='positionName' className='label-text'>Position</label>
                                <input
                                    type='text'
                                    id='positionName'
                                    className='input'
                                    value={positionName}
                                    onChange={(e) => setPositionName(e.target.value)}
                                    placeholder='Leer lassen, um nicht zu ändern'
                                />
                            </div>
                            <div>
                                <label htmlFor='team' className='label-text'>Team</label>
                                <select
                                    id='team'
                                    className='select'
                                    value={team}
                                    onChange={(e) => setTeam(e.target.value)}
                                >
                                    <option value=''>Leer lassen, um nicht zu ändern ...</option>
                                    {teams.map((t) => (
                                        <option key={t.teamId} value={t.team}>
                                            {t.team}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className='flex flex-row gap-4'>
                            <label className='label flex items-center'>
                                <input
                                    type='checkbox'
                                    className='checkbox'
                                    checked={funk}
                                    onChange={(e) => setFunk(e.target.checked)}
                                />
                                <span className='label-text'>Funk</span>
                            </label>
                            <label className='label flex items-center'>
                                <input
                                    type='checkbox'
                                    className='checkbox'
                                    checked={raeumungsposition}
                                    onChange={(e) => setRaeumungsposition(e.target.checked)}
                                />
                                <span className='label-text'>Räumungsposition</span>
                            </label>
                            <label className='label flex items-center'>
                                <input
                                    type='checkbox'
                                    className='checkbox'
                                    checked={elder}
                                    onChange={(e) => setElder(e.target.checked)}
                                />
                                <span className='label-text'>Nur Älteste</span>
                            </label>
                        </div>
                        <div>
                            <label htmlFor='details' className='label-text'>Informationen</label>
                            <textarea
                                id='details'
                                className='textarea'
                                rows={8}
                                value={details}
                                onChange={(e) => setDetails(e.target.value)}
                                placeholder='Leer lassen, um nicht zu ändern'
                            />
                        </div>
                        <div className='flex justify-end gap-2'>
                            <button
                                type='button'
                                className='btn'
                                onClick={onClose}>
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

export default BulkEditPositionModal;
