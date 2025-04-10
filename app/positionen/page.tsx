'use client';

import React, { useState, useEffect } from 'react';
import AddEditPosition from "@/app/positionen/AddEditPosition";
import getPositionen, { Positionen } from "@/app/lib/getPositionen";
import { deleteDoc } from "@firebase/firestore";
import { doc } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import getTeams, { Teams } from "@/app/lib/getTeams";
import DeleteConfirmationModal from "@/app/components/DeleteConfirmationModal";
import useAuth from "@/app/login/getAuth";
import CardPosition from "@/app/positionen/CardPosition";

export default function Page() {

    const [positionen, setPositionen] = useState<Positionen[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [initialData, setInitialData] = useState<Positionen | undefined>(undefined);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedTeam, setSelectedTeam] = useState('');
    const [teams, setTeams] = useState<Teams[]>([]);
    const [isDeleteConfirmationOpen, setIsDeleteConfirmationOpen] = useState(false);
    const [positionToDelete, setPositionToDelete] = useState<Positionen | null>(null);

    useAuth();

    useEffect(() => {
        if (typeof window !== 'undefined') {
            getPositionen((fetchedPositionen) => {
                setPositionen(fetchedPositionen);
            });
            getTeams((fetchedTeams) => {
                setTeams(fetchedTeams);
            });
        }
    }, []);

    const handleAddPosition = () => {
        setInitialData(undefined);
        setIsModalOpen(true);
    };

    const handlePositionAdded = (newPosition: Positionen) => {
        setPositionen([...positionen, newPosition]);
    };

    const handlePositionUpdated = (updatedPosition: Positionen) => {
        setPositionen(positionen.map(pos => pos.positionsId === updatedPosition.positionsId ? updatedPosition : pos));
    };

    const handleEdit = (pos: Positionen) => {
        setInitialData(pos);
        setIsModalOpen(true);
    };

    const handleDelete = async () => {
        if (positionToDelete?.positionsId) {
            try {
                await deleteDoc(doc(db, 'positionen', positionToDelete.positionsId));
                setPositionen(prevPosition =>
                    prevPosition.filter(p => p.positionsId !== positionToDelete.positionsId));
            } catch (error) {
                console.error('Fehler beim Löschen des Mitarbeiters:', error);
            } finally {
                setIsDeleteConfirmationOpen(false)
                setPositionToDelete(null);
            }
    }}


    const filteredPosition = positionen
        .filter(item => {
            const normalizedPosition = item.position ? item.position.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : '';
            const normalizedSearchTerm = searchTerm.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

            return (
                (selectedTeam ? item.team === selectedTeam : true) &&
                (normalizedPosition.toLowerCase().includes(normalizedSearchTerm.toLowerCase()))
            );
        })
        .sort((a, b) => {
            const positionA = a.position ? a.position.toLowerCase() : '';
            const positionB = b.position ? b.position.toLowerCase() : '';
            if (positionA < positionB) {
                return -1;
            }
            if (positionA > positionB) {
                return 1;
            }
            return 0;
        });

    return (
        <div className="p-4 bg-base-200">
            <h1 className="text-2xl font-bold mb-4">Positionen</h1>
            <div className="grid lg:grid-cols-6 gap-4">
                <div>
                    <button onClick={handleAddPosition} className="btn btn-primary w-full">Neue Position hinzufügen</button>
                </div>
                <div>
                    <input
                        type="search"
                        className="input"
                        placeholder="Suche"
                        id="leadingIconDefault"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div>
                    <select
                        className="select max-w-sm appearance-none"
                        value={selectedTeam}
                        onChange={(e) => setSelectedTeam(e.target.value)}
                    >
                        <option value="">Filter Teams</option>
                        {teams.map((team) => (
                            <option key={team.teamId} value={team.team}>{team.team}</option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="grid lg:grid-cols-6 gap-4 mt-4">
                {filteredPosition.map((pos) => (
                    <div className="card group hover:shadow-sm sm:max-w-sm flex flex-col" key={pos.positionsId}>
                        <div className="flex justify-between items-center bg-base-300/10 rounded-t-lg p-4 text-xl font-bold">
                            <h5 className="card-title">{pos?.position}</h5>
                            <div className="flex justify-end space-x-2">
                                <p>{pos?.team}</p>
                                {pos?.funk && (
                                    <span className="icon-[tabler--headset] size-5"></span>
                                )}
                                {pos?.raeumungsposition && (
                                    <span className="icon-[tabler--alert-triangle] size-5"></span>
                                )}
                            </div>
                        </div>
                        <div className="p-4 flex-grow overflow-auto max-h-[27vh] ">
                            <h6 className="mb-4">Schichten:</h6>
                                <CardPosition label='Freitag Früh' timeTag={pos.freitag1} />
                                <CardPosition label='Freitag Mittag' timeTag={pos.freitag2} />
                                <CardPosition label='Freitag Mittag' timeTag={pos.freitag3} />
                                <CardPosition label='Freitag Spät' timeTag={pos.freitag4} />
                                <CardPosition label='Freitag Open End' timeTag={pos.freitag5} />
                                <CardPosition label='Freitag Dauerposition' timeTag={pos.freitagDauer} />
                                <CardPosition label='Samstag Früh' timeTag={pos.samstag1} />
                                <CardPosition label='Samstag Mittag' timeTag={pos.samstag2} />
                                <CardPosition label='Samstag Mittag' timeTag={pos.samstag3} />
                                <CardPosition label='Samstag Spät' timeTag={pos.samstag4} />
                                <CardPosition label='Samstag Open End' timeTag={pos.samstag5} />
                                <CardPosition label='Samstag Dauerposition' timeTag={pos.samstagDauer} />
                                <CardPosition label='Sonntag Früh' timeTag={pos.sonntag1} />
                                <CardPosition label='Sonntag Mittag' timeTag={pos.sonntag2} />
                                <CardPosition label='Sonntag Mittag' timeTag={pos.sonntag3} />
                                <CardPosition label='Sonntag Spät' timeTag={pos.sonntag4} />
                                <CardPosition label='Sonntag Open End' timeTag={pos.sonntag5} />
                                <CardPosition label='Sonntag Dauerposition' timeTag={pos.sonntagDauer} />
                            {pos?.details && (
                                <div >
                                    <h6 className="mt-4">Details:</h6>
                                    <div className="card p-2 text-sm">{pos?.details}</div>
                                </div>
                            )}
                        </div>
                        <div className="card-actions flex justify-end items-center mt-auto p-2">
                            <button
                                className="btn btn-circle btn-text btn-sm"
                                aria-label="Mitarbeiter bearbeiten"
                                onClick={() => handleEdit(pos)}
                            >
                                <span className="icon-[tabler--pencil] size-5"></span>
                            </button>
                            <button
                                className="btn btn-circle btn-text btn-sm"
                                aria-label="Löschen"
                                onClick={() => {
                                    setPositionToDelete(pos);
                                    setIsDeleteConfirmationOpen(true);
                                }}
                            >
                                <span className="icon-[tabler--trash] size-5"></span>
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {isModalOpen && (
                <AddEditPosition
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    initialData={initialData}
                    onPositionAdded={handlePositionAdded}
                    onPositionUpdated={handlePositionUpdated}
                />
            )}

            <DeleteConfirmationModal
                isOpen={isDeleteConfirmationOpen}
                onClose={() => setIsDeleteConfirmationOpen(false)}
                onConfirm={handleDelete}
                message="Möchtest du die Position {itemName} wirklich löschen?"
                itemName={positionToDelete?.position || 'Unbekannte Position'}
            />
        </div>
    );
}
