'use client';

import React, { useState, useEffect } from 'react';
import AddEditPosition from "@/app/positionen/AddEditPosition";
import getPositionen, {Positionen, positionsTage, Tag} from "@/app/lib/getPositionen";
import {deleteDoc} from "@firebase/firestore";
import {doc} from "firebase/firestore";
import {db} from "@/app/lib/firebase";

export default function Page() {
    const [positionen, setPositionen] = useState<Positionen[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [initialData, setInitialData] = useState<Positionen | undefined>(undefined);

    useEffect(() => {
        getPositionen((fetchedPositionen) => {
            setPositionen(fetchedPositionen);
        });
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
        setPositionen(pos);
        setIsModalOpen(true);
    };
    
    const handleDelete = async (id: string) => {
        try {
            await deleteDoc(doc(db, 'position', id));
            setPositionen(prevPosition => prevPosition.filter(m => m.id !== id));
            console.log('Position erfolgreich gelöscht!');
        } catch (error) {
            console.error('Fehler beim Löschen der Position:', error);
        }
    };
    
    useEffect(() => {
        console.log('positionen', positionen)
    }, [positionen]);

    return (
        <div className="container mx-auto p-4">
            <h1 className="text-2xl font-bold mb-4">Positionen</h1>
            <button onClick={handleAddPosition} className="bg-indigo-600 text-white px-4 py-2 rounded-md shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 mb-4">Neue Position hinzufügen</button>

            <div className="grid grid-cols-5 grid-rows-3 gap-4">
                {positionen.map((pos) => (
                    <div className="card group hover:shadow-sm sm:max-w-sm" key={pos.positionsId}>
                        <div className="card-body">

                            <div className="flex justify-between items-center">
                                <h5 className="card-title">{pos?.position}</h5>
                                <div className="flex justify-end space-x-2">
                                    {pos?.funk && (
                                        <span className="icon-[tabler--headset] size-8"></span>
                                    )}
                                    {pos?.raeumungsposition && (
                                        <span className="icon-[tabler--alert-triangle] size-8"></span>
                                    )}
                                </div>
                            </div>

                            <p>Team{pos?.team}</p>
                            <div className="">
                                {positionsTage.map((tag, index) => (
                                    <div key={index} className="mt-4">
                                        {(pos[tag.id] as Tag).von && (
                                            <div>
                                                <h4>{tag.label}</h4>
                                                <p>{(pos[tag.id] as Tag)?.von} - {(pos[tag.id] as Tag)?.bis}</p>
                                                <p>{(pos[tag.id] as Tag)?.mitarbeiter}</p>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>


                            <p>{pos?.details}</p>
                            <div className="card-actions">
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
