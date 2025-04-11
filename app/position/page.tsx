'use client';

import React, { useEffect, useState, useCallback, useMemo } from "react";
import getPosition, { Position } from "@/app/lib/getPosition";
import PositionModal from "@/app/position/PositionModal";
import { deleteDoc, doc } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import getTeams, { Teams } from "@/app/lib/getTeams";
import PositionCard from "./PositionCard"; // Import der neuen Komponente

export default function Page() {
    const [positionen, setPositionen] = useState<Position[]>([]);
    const [filter, setFilter] = useState<string>('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedPosition, setSelectedPosition] = useState<Position | null>(null);
    const [teams, setTeams] = useState<Teams[]>([]);
    const [isTableOpen, setIsTableOpen] = useState(false);
    const [areCardsOpen, setAreCardsOpen] = useState(true);

    const fetchData = useCallback(() => {
        getPosition((fetchedPosition) => {
            setPositionen(fetchedPosition);
        });
    }, []);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            getTeams((fetchedTeams) => {
                setTeams(fetchedTeams);
            });
        }
        console.log(teams);
    }, [teams]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleOpenModal = () => {
        setSelectedPosition(null);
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
        const copiedPosition = { ...position, positionsId: undefined };
        setSelectedPosition(copiedPosition);
        setIsModalOpen(true);
    };

    const handlePositionAdded = () => {
        fetchData();
    };

    const handlePositionUpdated = () => {
        fetchData();
    };

    const handlePositionDeleted = async (deletedPositionId: string) => {
        if (window.confirm('Möchten Sie diese Position wirklich löschen?')) {
            try {
                const positionDocRef = doc(db, 'position', deletedPositionId);
                await deleteDoc(positionDocRef);
                fetchData();
            } catch (error) {
                console.error('Fehler beim Löschen der Position:', error);
            }
        }
    };

    const filteredPositionen = useMemo(() => {
        const searchTerm = filter.toLowerCase();
        return positionen.filter(pos =>
            (pos.position && pos.position.toLowerCase().includes(searchTerm)) ||
            (pos.mitarbeiter && pos.mitarbeiter.toLowerCase().includes(searchTerm)) ||
            (pos.schicht && pos.schicht.toLowerCase().includes(searchTerm)) ||
            (pos.details && pos.details.toLowerCase().includes(searchTerm)) ||
            (pos.team && pos.team.toLowerCase().includes(searchTerm)) ||
            (pos.von && pos.von.toLowerCase().includes(searchTerm)) ||
            (pos.bis && pos.bis.toLowerCase().includes(searchTerm))
        ).sort((a, b) => {
            if (a.position && b.position) {
                return a.position.localeCompare(b.position);
            }
            return 0;
        });
    }, [positionen, filter]);

    const groupedPositionen = useMemo(() => {
        const grouped: { [key: string]: Position[] } = {};
        filteredPositionen.forEach(pos => {
            if (pos.position) {
                if (!grouped[pos.position]) {
                    grouped[pos.position] = [];
                }
                grouped[pos.position].push(pos);
            }
        });

        // Sortiere die Positionen innerhalb jeder Gruppe
        for (const positionName in grouped) {
            grouped[positionName].sort((a, b) => {
                const schichtComparison = (a.schicht || '').localeCompare(b.schicht || '');
                if (schichtComparison !== 0) {
                    return schichtComparison;
                }
                return (a.von || '').localeCompare(b.von || '');
            });
        }

        return grouped;
    }, [filteredPositionen]);

    return (
        <div className="p-4 bg-base-200 min-h-screen">
            <h1 className="text-2xl font-bold mb-4">Positionen Übersicht</h1>

            <div className="flex flex-col md:flex-row gap-4 mb-4">
                <div>
                    <button className="btn btn-primary" onClick={handleOpenModal}>
                        Neue Position hinzufügen
                    </button>
                </div>

                {/* Text Filter Input */}
                <div className="flex-grow">
                    <input
                        type="text"
                        placeholder="Positionen durchsuchen..."
                        className="input input-bordered w-full max-w-md"
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                    />
                </div>
                {/* Toggle Button für Cards */}
                <div className="mb-2">
                    <button className="btn btn-sm" onClick={() => setAreCardsOpen(!areCardsOpen)}>
                        Kartenansicht
                    </button>
                </div>
                {/* Toggle Button für Tabelle */}
                <div className="mb-2">
                    <button className="btn btn-sm" onClick={() => setIsTableOpen(!isTableOpen)}>
                        Tabelle
                    </button>
                </div>
            </div>



            {/* Kartenansicht */}
            {areCardsOpen && (
                <div>
                    {Object.keys(groupedPositionen).length > 0 ? (
                        Object.keys(groupedPositionen).sort().map(positionName => (
                            <div key={positionName} className="mb-6">
                                <h2 className="text-xl font-semibold mb-2">{positionName}</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                    {groupedPositionen[positionName].map((pos) => (
                                        <PositionCard
                                            key={pos.positionsId}
                                            position={pos}
                                            onEditClick={handleEditClick}
                                            onCopyClick={handleCopyClick}
                                            onDeleteClick={handlePositionDeleted}
                                        />
                                    ))}
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="text-center py-4">
                            {positionen.length === 0 ? "Noch keine Positionen vorhanden." : "Keine passenden Positionen gefunden."}
                        </div>
                    )}
                </div>
            )}



            {/* Tabelle */}
            {isTableOpen && (
                <div className="overflow-x-auto shadow-md rounded-lg mb-4">
                    <table className="table">
                        {/* Kopfzeile */}
                        <thead className="">
                        <tr className="items-center border-0 bg-base-300/20 *:first:rounded-s-md *:last:rounded-e-md">
                            <th>Position</th>
                            <th>Schicht</th>
                            <th>Von</th>
                            <th>Bis</th>
                            <th>Räumungsposition</th>
                            <th>Funk</th>
                            <th>Details</th>
                            <th>Team</th>
                            <th>Mitarbeiter</th>
                            <th>Aktionen</th>
                        </tr>
                        </thead>
                        <tbody>
                        {/* Datenzeilen basierend auf gefilterten und sortierten Daten */}
                        {filteredPositionen.length > 0 ? (
                            filteredPositionen.map((pos) => (
                                <tr
                                    key={pos.positionsId}
                                    className="hover"
                                >
                                    <td>{pos.position}</td>
                                    <td>{pos.schicht}</td>
                                    <td>{pos.von}</td>
                                    <td>{pos.bis}</td>
                                    <td>{pos.raeumungsposition ? 'Ja' : 'Nein'}</td>
                                    <td>{pos.funk ? 'Ja' : 'Nein'}</td>
                                    <td>{pos.details}</td>
                                    <td>{pos.team}</td>
                                    <td>{pos.mitarbeiter}</td>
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
                                    {positionen.length === 0 ? "Noch keine Positionen vorhanden." : "Keine passenden Positionen gefunden."}
                                </td>
                            </tr>
                        )}
                        </tbody>
                    </table>
                </div>
            )}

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
