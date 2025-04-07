'use client';

import React, { useState, useEffect } from 'react';
import AddEditPosition from "@/app/positionen/AddEditPosition";
import getPositionen, {Positionen, positionsTage, Tag} from "@/app/lib/getPositionen";
import {deleteDoc} from "@firebase/firestore";
import {doc} from "firebase/firestore";
import {db} from "@/app/lib/firebase";
import getTeams, {Teams} from "@/app/lib/getTeams";

export default function Page() {
    const [positionen, setPositionen] = useState<Positionen[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [initialData, setInitialData] = useState<Positionen | undefined>(undefined);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedTeam, setSelectedTeam] = useState('');
    const [teams, setTeams] = useState<Teams[]>([]);

    useEffect(() => {
        if (typeof window !== 'undefined') {
        getPositionen((fetchedPositionen) => {
            setPositionen(fetchedPositionen);
        });
        getTeams((fetchedTeams) => {
            setTeams(fetchedTeams);
        }); }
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

    const handleDelete = async (id: string) => {
        try {
            await deleteDoc(doc(db, 'position', id));
            setPositionen(prevPosition => prevPosition.filter(m => m.positionsId !== id)); // Correct property name
            console.log('Position erfolgreich gelöscht!');
        } catch (error) {
            console.error('Fehler beim Löschen der Position:', error);
        }
    };

    const filteredPosition = positionen.filter(item => {
        const normalizedPosition = item.position ? item.position.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : '';
        const normalizedSearchTerm = searchTerm.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

        return (
            (selectedTeam ? item.team === selectedTeam : true) &&
            (normalizedPosition.toLowerCase().includes(normalizedSearchTerm.toLowerCase()))
        );
    });


    return (
        <div className="p-4 bg-base-200">
            <h1 className="text-2xl font-bold mb-4">Positionen</h1>
            <div className="grid grid-cols-5 grid-rows-1 gap-4">
                <div>
                    <button onClick={handleAddPosition}
                            className="btn btn-primary w-full">Neue
                        Position hinzufügen
                    </button>
                </div>
                <div>
                    <input type="search" className="input" placeholder="Suche" id="leadingIconDefault"
                           value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}/>
                </div>
                <div>
                    <select className="select max-w-sm appearance-none" value={selectedTeam} onChange={(e) => setSelectedTeam(e.target.value)}>
                        <option value="">Filter Teams</option>
                        {teams.map((team) => (
                            <option key={team.teamId} value={team.team}>{team.team}</option>
                        ))}
                    </select>
                </div>

            </div>

            <div className="grid grid-cols-6 gap-4 mt-4">
                {filteredPosition.map((pos) => (
                    <div className="card group hover:shadow-sm sm:max-w-sm" key={pos.positionsId}>
                        <div className="card-body">

                            <div className="flex justify-between items-center">
                                <h5 className="card-title">{pos?.position}</h5>
                                <div className="flex justify-end space-x-2">
                                    {pos?.funk && (
                                        <span className="icon-[tabler--headset] size-5"></span>
                                    )}
                                    {pos?.raeumungsposition && (
                                        <span className="icon-[tabler--alert-triangle] size-5"></span>
                                    )}
                                </div>
                            </div>


                            <div>
                                {positionsTage.map((tag, index) => (
                                    <div key={index} className="mt-2">
                                        {(pos[tag.id] as Tag).von && (
                                            <div className="card p-2">
                                                <p>{tag.label}: {(pos[tag.id] as Tag)?.von} - {(pos[tag.id] as Tag)?.bis}</p>
                                                <p className="">{(pos[tag.id] as Tag)?.mitarbeiter}</p>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>


                            <p>{pos?.details}</p>
                            <div className="card-actions flex justify-between items-center">
                                <p>Team: {pos?.team}</p>
                                <button className="btn btn-circle btn-text btn-sm" aria-label="Mitarbeiter bearbeiten"
                                        onClick={() => handleEdit(pos)}>
                                    <span className="icon-[tabler--pencil] size-5"></span>
                                </button>
                                <button
                                    className="btn btn-circle btn-text btn-sm"
                                    aria-label="Löschen"
                                    onClick={() => {
                                        if (pos.positionsId) {
                                            handleDelete(pos.positionsId).then();
                                        }
                                    }}
                                >
                                    <span className="icon-[tabler--trash] size-5"></span>
                                </button>

                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {
                isModalOpen && (
                    <AddEditPosition
                        isOpen={isModalOpen}
                        onClose={() => setIsModalOpen(false)}
                        initialData={initialData}
                        onPositionAdded={handlePositionAdded}
                        onPositionUpdated={handlePositionUpdated}
                    />
                )
            }
        </div>
    )
        ;
}
