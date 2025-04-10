'use client';

import { Position } from "@/app/lib/getPosition";
import React, { useEffect, useState } from "react";
import getTeams, { Teams } from "@/app/lib/getTeams";
import getMitarbeiter, { Mitarbeiter } from "@/app/lib/getMitarbeiter";
import { addDoc, collection, deleteDoc, doc, updateDoc } from "firebase/firestore";
import { db } from "@/app/lib/firebase";

interface PositionModalProbs {
    isOpen: boolean;
    onClose: () => void;
    initialPosition: Position | null;
    onPositionAdded?: (newPosition: Position) => void;
    onPositionUpdated?: (updatedPosition: Position) => void;
    onPositionDeleted?: (deletedPositionId: string) => void;
}

const PositionModal = ({ isOpen, onClose, initialPosition, onPositionAdded, onPositionUpdated, onPositionDeleted }: PositionModalProbs) => {
    const [position, setPosition] = useState('');
    const [schicht, setSchicht] = useState('');
    const [funk, setFunk] = useState(false);
    const [raeumungsposition, setRaeumungsposition] = useState(false);
    const [details, setDetails] = useState('');
    const [team, setTeam] = useState('');
    const [mitarbeiter, setMitarbeiter] = useState('');
    const [von, setVon] = useState('');
    const [bis, setBis] = useState('');
    const [teams, setTeams] = useState<Teams[]>([]);
    const [alleMitarbeiter, setAlleMitarbeiter] = useState<Mitarbeiter[]>([]);

    useEffect(() => {
        if (initialPosition) {
            setPosition(initialPosition.position);
            setSchicht(initialPosition.schicht);
            setFunk(initialPosition.funk);
            setRaeumungsposition(initialPosition.raeumungsposition);
            setDetails(initialPosition.details);
            setTeam(initialPosition.team);
            setMitarbeiter(initialPosition.mitarbeiter);
            setVon(initialPosition.von);
            setBis(initialPosition.bis);
        } else {
            setPosition('');
            setSchicht('');
            setFunk(false);
            setRaeumungsposition(false);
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
        getMitarbeiter((fetchedMitarbeiter) => {
            setAlleMitarbeiter(fetchedMitarbeiter);
        });
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const positionsDataToUpdate = {
            position,
            schicht,
            funk,
            raeumungsposition,
            details,
            team,
            mitarbeiter: mitarbeiter,
            von,
            bis,
        };

        try {
            if (initialPosition?.positionsId) {
                const positionsDocRef = doc(db, 'position', initialPosition.positionsId);
                await updateDoc(positionsDocRef, positionsDataToUpdate); // Use the plain object
                console.log('Position erfolgreich aktualisiert!');
                onPositionUpdated?.({ positionsId: initialPosition.positionsId, ...positionsDataToUpdate });
            } else {
                const mitarbeiterCollectionRef = collection(db, 'position');
                const docRef = await addDoc(mitarbeiterCollectionRef, positionsDataToUpdate);
                console.log('Position erfolgreich hinzugefügt mit ID: ', docRef.id);
                onPositionAdded?.({ positionsId: docRef.id, ...positionsDataToUpdate });
            }
            onClose();
        } catch (error) {
            console.error('Fehler beim Hinzufügen/Aktualisieren der Position:', error);
        }
    };

    const handleDelete = async () => {
        if (initialPosition?.positionsId) {
            try {
                const positionsDocRef = doc(db, 'position', initialPosition.positionsId);
                await deleteDoc(positionsDocRef);
                console.log('Position erfolgreich gelöscht!');
                onPositionDeleted?.(initialPosition.positionsId);
                onClose();
            } catch (error) {
                console.error('Fehler beim Löschen der Position:', error);
            }
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center">
            <div className="bg-base-200 rounded-lg shadow-base-300/20 shadow-sm m-4">
                <h1 className="bg-base-300/10 rounded-t-lg p-4 text-xl font-bold">{initialPosition?.positionsId ? 'Position bearbeiten' : 'Neue Position hinzufügen'}</h1>
                <div className=" p-4 overflow-auto max-h-[70vh]">
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="position"
                                       className="block text-sm font-medium text-base-content">Position</label>
                                <input
                                    type="text"
                                    id="position"
                                    className="input input-bordered w-full mt-1"
                                    value={position}
                                    onChange={(e) => setPosition(e.target.value)}
                                    required
                                />
                            </div>
                            <div>
                                <label htmlFor="schicht"
                                       className="block text-sm font-medium text-base-content">Schicht</label>
                                <select
                                    id="schicht"
                                    className="select select-bordered w-full mt-1"
                                    value={schicht}
                                    onChange={(e) => setSchicht(e.target.value)}
                                    required
                                >
                                    <option value="">Schicht auswählen</option>
                                    <option value="freitag-frueh">Freitag Früh</option>
                                    <option value="freitag-mittag">Freitag Mittag</option>
                                    <option value="freitag-spaet">Freitag Spät</option>
                                    <option value="freitag-open-end">Freitag Open End</option>
                                    <option value="freitag-dauer">Freitag Dauer</option>
                                    <option value="samstag-frueh">Samstag Früh</option>
                                    <option value="samstag-mittag">Samstag Mittag</option>
                                    <option value="samstag-spaet">Samstag Spät</option>
                                    <option value="samstag-open-end">Samstag Open End</option>
                                    <option value="samstag-dauer">Samstag Dauer</option>
                                    <option value="sonntag-frueh">Sonntag Früh</option>
                                    <option value="sonntag-mittag">Sonntag Mittag</option>
                                    <option value="sonntag-spaet">Sonntag Spät</option>
                                    <option value="sonntag-open-end">Sonntag Open End</option>
                                    <option value="sonntag-dauer">Sonntag Dauer</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor="mitarbeiter"
                                       className="block text-sm font-medium text-base-content">Mitarbeiter</label>
                                <select
                                    id="mitarbeiter"
                                    className="select select-bordered w-full mt-1"
                                    value={mitarbeiter}
                                    onChange={(e) => setMitarbeiter(e.target.value)}
                                    disabled={true}
                                >
                                    <option value="">Mitarbeiter auswählen</option>
                                    {alleMitarbeiter.map((mitarbeiter) => (
                                        <option key={mitarbeiter.mitarbeiterId} value={mitarbeiter.name}>
                                            {mitarbeiter.name}
                                        </option>
                                    ))}
                                </select>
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
                                    <option value="">-- Team auswählen --</option>
                                    {teams.map((team) => (
                                        <option key={team.teamId} value={team.team}>
                                            {team.team}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="von" className="block text-sm font-medium text-base-content">Von</label>
                                <input
                                    type="time"
                                    id="von"
                                    className="input input-bordered w-full mt-1"
                                    value={von}
                                    onChange={(e) => setVon(e.target.value)}
                                    required
                                />

                            </div>
                            <div>
                                <label htmlFor="bis" className="block text-sm font-medium text-base-content">Bis</label>
                                <input
                                    type="time"
                                    id="bis"
                                    className="input input-bordered w-full mt-1"
                                    value={bis}
                                    onChange={(e) => setBis(e.target.value)}
                                    required
                                />

                            </div>
                            <div>
                                <label className="label cursor-pointer flex flex-row items-center gap-2">
                                    <input
                                        type="checkbox"
                                        className="checkbox"
                                        checked={funk}
                                        onChange={(e) => setFunk(e.target.checked)}
                                    />
                                    <span className="label-text text-sm font-medium text-base-content">Funk</span>
                                </label>
                            </div>
                            <div>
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
                        </div>
                        <div>
                            <label htmlFor="details"
                                   className="block text-sm font-medium text-base-content">Details</label>
                            <textarea
                                id="details"
                                className="textarea textarea-bordered w-full mt-1"
                                value={details}
                                onChange={(e) => setDetails(e.target.value)}
                            />
                        </div>

                        <div className="flex justify-end gap-2">
                            <button type="button" className="btn" onClick={onClose}>Abbrechen</button>
                            {initialPosition?.positionsId && (
                                <button type="button" className="btn btn-error" onClick={handleDelete}>Löschen</button>
                            )}
                            <button type="submit"
                                    className="btn btn-primary">{initialPosition?.positionsId ? 'Speichern' : 'Hinzufügen'}</button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default PositionModal;