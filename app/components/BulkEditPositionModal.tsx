// app/components/BulkEditPositionModal.tsx
'use client';

import React, { useEffect, useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import { Position, Teams } from "@/app/lib/types";
import getTeams from "@/app/lib/getTeams"; // Assuming you have this utility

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
    const [teams, setTeams] = useState<Teams[]>([]);

    useEffect(() => {
        // Load teams for the dropdown
        getTeams((fetchedTeams) => {
            setTeams(fetchedTeams);
        });

        // Initialize form with common values or empty if not common
        if (positionsToEdit.length > 0) {
            const firstPos = positionsToEdit[0];
            setPositionName(positionsToEdit.every(p => p.position === firstPos.position) ? firstPos.position : '');
            setTeam(positionsToEdit.every(p => p.team === firstPos.team) ? firstPos.team : '');
            setDetails(positionsToEdit.every(p => p.details === firstPos.details) ? firstPos.details : '');
            setFunk(positionsToEdit.every(p => p.funk === firstPos.funk) ? firstPos.funk : false);
            setRaeumungsposition(positionsToEdit.every(p => p.raeumungsposition === firstPos.raeumungsposition) ? firstPos.raeumungsposition : false);
        } else {
            // Reset if no positions are selected
            setPositionName('');
            setTeam('');
            setDetails('');
            setFunk(false);
            setRaeumungsposition(false);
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

                    // Only update if the field is set in the form (or checkbox is explicitly false)
                    if (positionName !== '') updateData.position = positionName;
                    if (team !== '') updateData.team = team;
                    if (details !== '') updateData.details = details;
                    updateData.funk = funk; // Checkboxes always have a value
                    updateData.raeumungsposition = raeumungsposition; // Checkboxes always have a value

                    await updateDoc(positionsDocRef, updateData);

                    updatedPositions.push({
                        ...pos,
                        ...updateData,
                        // Ensure we use the form's values for these fields even if they were empty initially
                        position: updateData.position !== undefined ? updateData.position : pos.position,
                        team: updateData.team !== undefined ? updateData.team : pos.team,
                        details: updateData.details !== undefined ? updateData.details : pos.details,
                        funk: updateData.funk !== undefined ? updateData.funk : pos.funk,
                        raeumungsposition: updateData.raeumungsposition !== undefined ? updateData.raeumungsposition : pos.raeumungsposition,
                    });
                }
            }
            console.log(`${updatedPositions.length} Positionen erfolgreich aktualisiert!`);
            onPositionsUpdated(updatedPositions);
            onClose();
        } catch (error) {
            console.error('Fehler beim Aktualisieren der Positionen:', error);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center">
            <div className="bg-base-200 rounded-lg shadow-base-300/20 shadow-sm m-4">
                <h1 className="bg-base-300/10 rounded-t-lg p-4 text-xl font-bold">Ausgewählte Positionen bearbeiten</h1>
                <div className="p-4 overflow-auto max-h-[70vh]">
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label htmlFor="positionName"
                                   className="block text-sm font-medium text-base-content">Position</label>
                            <input
                                type="text"
                                id="positionName"
                                className="input input-bordered w-full mt-1"
                                value={positionName}
                                onChange={(e) => setPositionName(e.target.value)}
                                placeholder="Leer lassen, um nicht zu ändern"
                            />
                        </div>
                        <div>
                            <label htmlFor="team"
                                   className="block text-sm font-medium text-base-content">Team</label>
                            <select
                                id="team"
                                className="select select-bordered w-full mt-1"
                                value={team}
                                onChange={(e) => setTeam(e.target.value)}
                            >
                                <option value="">-- Leer lassen, um nicht zu ändern --</option>
                                {teams.map((t) => (
                                    <option key={t.teamId} value={t.team}>
                                        {t.team}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="details"
                                   className="block text-sm font-medium text-base-content">Details</label>
                            <textarea
                                id="details"
                                className="textarea textarea-bordered w-full mt-1"
                                value={details}
                                onChange={(e) => setDetails(e.target.value)}
                                placeholder="Leer lassen, um nicht zu ändern"
                            />
                        </div>
                        <div className="flex flex-row gap-4">
                            <label className="label cursor-pointer flex flex-row items-center gap-2">
                                <input
                                    type="checkbox"
                                    className="checkbox"
                                    checked={funk}
                                    onChange={(e) => setFunk(e.target.checked)}
                                />
                                <span className="label-text text-sm font-medium text-base-content">Funk</span>
                            </label>
                            <label className="label cursor-pointer flex flex-row items-center gap-2">
                                <input
                                    type="checkbox"
                                    className="checkbox"
                                    checked={raeumungsposition}
                                    onChange={(e) => setRaeumungsposition(e.target.checked)}
                                />
                                <span
                                    className="label-text text-sm font-medium text-base-content">Räumungsposition</span>
                            </label>
                        </div>

                        <div className="flex justify-end gap-2">
                            <button type="button" className="btn" onClick={onClose}>Abbrechen</button>
                            <button type="submit" className="btn btn-primary">Speichern</button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default BulkEditPositionModal;