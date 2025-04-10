'use client';

import React, { useEffect, useState } from "react";
import getPosition, { Position } from "@/app/lib/getPosition";
import PositionModal from "@/app/position/PositionModal";
import { deleteDoc, doc } from "firebase/firestore";
import { db } from "@/app/lib/firebase";

export default function Page() {
    const [positionen, setPositionen] = useState<Position[]>([]);
    const [filter, setFilter] = useState<string>('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedPosition, setSelectedPosition] = useState<Position | null>(null);

    useEffect(() => {
        getPosition((fetchedPosition) => {
            setPositionen(fetchedPosition);
        });
    }, []);

    const handleOpenModal = () => {
        setSelectedPosition(null); // Setze selectedPosition zurück für den "Hinzufügen"-Modus
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
    };

    const handleEditClick = (position: Position) => {
        setSelectedPosition(position);
        setIsModalOpen(true);
    };

    const handleCopyClick = (position: Position) => {
        // Erstelle eine Kopie der Position und setze positionsId auf undefined,
        // damit das Modal im "Hinzufügen"-Modus mit vorausgefüllten Daten geöffnet wird.
        const copiedPosition = { ...position, positionsId: undefined };
        setSelectedPosition(copiedPosition);
        setIsModalOpen(true);
    };

    const handlePositionAdded = (newPosition: Position) => {
        setPositionen((prev) => [...prev, newPosition]);
    };

    const handlePositionUpdated = (updatedPosition: Position) => {
        setPositionen((prev) =>
            prev.map((pos) =>
                pos.positionsId === updatedPosition.positionsId ? updatedPosition : pos
            )
        );
    };

    const handlePositionDeleted = async (deletedPositionId: string) => {
        if (window.confirm('Möchten Sie diese Position wirklich löschen?')) {
            try {
                const positionDocRef = doc(db, 'position', deletedPositionId);
                await deleteDoc(positionDocRef);
                setPositionen((prev) => prev.filter((pos) => pos.positionsId !== deletedPositionId));
            } catch (error) {
                console.error('Fehler beim Löschen der Position:', error);
            }
        }
    };

    // Filtere die Positionen basierend auf dem Input-Wert
    const filteredPositionen = positionen.filter(pos => {
        const searchTerm = filter.toLowerCase();
        return (
            (pos.position && pos.position.toLowerCase().includes(searchTerm)) ||
            (pos.mitarbeiter && pos.mitarbeiter.toLowerCase().includes(searchTerm)) ||
            (pos.schicht && pos.schicht.toLowerCase().includes(searchTerm)) ||
            (pos.details && pos.details.toLowerCase().includes(searchTerm)) ||
            (pos.team && pos.team.toLowerCase().includes(searchTerm)) ||
            (pos.von && pos.von.toLowerCase().includes(searchTerm)) ||
            (pos.bis && pos.bis.toLowerCase().includes(searchTerm))
        );
    });

    return (
        <div className="p-4 bg-base-200 min-h-screen">
            <h1 className="text-2xl font-bold mb-4">Positionen Übersicht</h1>

            <div className="flex flex-row gap-4">
                <div>
                    <button className="btn btn-primary" onClick={handleOpenModal}>
                        Neue Position hinzufügen
                    </button>
                </div>


                {/* Filter Input */}
                <div className="mb-4">
                    <input
                        type="text"
                        placeholder="Tabelle filtern..."
                        className="input input-bordered w-full max-w-xs"
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                    />
                </div>
            </div>

            {/* Tabelle */}
            <div className="overflow-x-auto shadow-md rounded-lg">
                <table className="table">
                    {/* Kopfzeile */}
                    <thead className="">
                    <tr className="items-center border-0 bg-base-300/20 *:first:rounded-s-md *:last:rounded-e-md">
                        <th>Position</th>
                        <th>Mitarbeiter</th>
                        <th>Schicht</th>
                        <th>Räumungsposition</th>
                        <th>Funk</th>
                        <th>Details</th>
                        <th>Team</th>
                        <th>Von</th>
                        <th>Bis</th>
                        <th>Aktionen</th>
                    </tr>
                    </thead>
                    <tbody>
                    {/* Datenzeilen basierend auf gefilterten Daten */}
                    {filteredPositionen.length > 0 ? (
                        filteredPositionen.map((pos) => (
                            <tr
                                key={pos.positionsId}
                                className="hover"
                            >
                                <td>{pos.position}</td>
                                <td>{pos.mitarbeiter}</td>
                                <td>{pos.schicht}</td>
                                <td>{pos.raeumungsposition ? 'Ja' : 'Nein'}</td>
                                <td>{pos.funk ? 'Ja' : 'Nein'}</td>
                                <td>{pos.details}</td>
                                <td>{pos.team}</td>
                                <td>{pos.von}</td>
                                <td>{pos.bis}</td>
                                <td>
                                    <button
                                        className="btn btn-sm btn-primary mr-2"
                                        onClick={() => handleEditClick(pos)}
                                    >
                                        <span className="icon-[tabler--pencil] size-5"></span>
                                    </button>
                                    <button
                                        className="btn btn-sm btn-info mr-2"
                                        onClick={() => handleCopyClick(pos)}
                                    >
                                        <span className="icon-[tabler--clipboard-data] size-5"></span>
                                    </button>
                                    <button
                                        className="btn btn-sm btn-error"
                                        onClick={() => handlePositionDeleted(pos.positionsId!)}
                                    >
                                        <span className="icon-[tabler--trash] size-5"></span>
                                    </button>
                                </td>
                            </tr>
                        ))
                    ) : (
                        <tr>
                            <td colSpan={10} className="text-center py-4">
                                {positionen.length === 0  ? "Noch keine Positionen vorhanden." : "Keine passenden Positionen gefunden."}
                            </td>
                        </tr>
                    )}
                    </tbody>
                </table>
            </div>

            {/* Modal */}
            <PositionModal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                initialPosition={selectedPosition}
                onPositionAdded={handlePositionAdded}
                onPositionUpdated={handlePositionUpdated}
                onPositionDeleted={handlePositionDeleted}
            />
        </div>
    );
}