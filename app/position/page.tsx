'use client';

import React, { useEffect, useState, useCallback, useMemo } from "react";
import getPosition from "@/app/lib/getPosition";
import { deleteDoc, doc } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import getTeams from "@/app/lib/getTeams";
import {Position, Teams} from "@/app/lib/types";
import PositionCard from "@/app/components/PositionCard";
import PositionModal from "@/app/components/PositionModal";

export default function Page() {
    const [positionen, setPositionen] = useState<Position[]>([]);
    const [filter, setFilter] = useState<string>('');
    const [teamFilter, setTeamFilter] = useState<string>(''); // New state for team filter
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedPosition, setSelectedPosition] = useState<Position | null>(null);
    const [teams, setTeams] = useState<Teams[]>([]);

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
        return positionen.filter(pos => {
            const textMatch =
                (pos.position && pos.position.toLowerCase().includes(searchTerm)) ||
                (pos.schicht && pos.schicht.toLowerCase().includes(searchTerm)) ||
                (pos.details && pos.details.toLowerCase().includes(searchTerm)) ||
                (pos.team && pos.team.toLowerCase().includes(searchTerm)) ||
                (pos.von && pos.von.toLowerCase().includes(searchTerm)) ||
                (pos.bis && pos.bis.toLowerCase().includes(searchTerm));

            const teamMatch = !teamFilter || teamFilter === 'all' || (pos.team && pos.team === teamFilter);

            return textMatch && teamMatch;
        }).sort((a, b) => {
            if (a.position && b.position) {
                return a.position.localeCompare(b.position);
            }
            return 0;
        });
    }, [positionen, filter, teamFilter]);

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

    const uniqueTeams = useMemo(() => {
        const teamsSet = new Set<string>();
        teams.forEach(team => {
            teamsSet.add(team.team);
        });
        return ['all', ...Array.from(teamsSet).sort()];
    }, [teams]);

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
                <div>
                    <input
                        type="text"
                        placeholder="Positionen durchsuchen..."
                        className="input input-bordered w-full max-w-md"
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                    />

                </div>

                {/* Team Filter Select */}
                <div>
                    <select
                        className="select select-bordered w-full max-w-xs"
                        value={teamFilter}
                        onChange={(e) => setTeamFilter(e.target.value)}
                    >
                        <option value="all">Alle Teams</option>
                        {uniqueTeams.filter(team => team !== 'all').map((team) => (
                            <option key={team} value={team}>
                                {team}
                            </option>
                        ))}
                    </select>
                </div>
            </div>


            {/* Kartenansicht */}
            {Object.keys(groupedPositionen).length > 0 ? (
                Object.keys(groupedPositionen).sort().map(positionName => (
                        <div key={positionName} className="mb-6">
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