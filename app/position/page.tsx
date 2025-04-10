'use client';

import React, { useEffect, useState, useCallback, useMemo } from "react";
import getPosition, { Position } from "@/app/lib/getPosition";
import PositionModal from "@/app/position/PositionModal";
import { deleteDoc, doc } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import getTeams, { Teams } from "@/app/lib/getTeams";
import PositionCard from "./PositionCard"; // Import der neuen Komponente

type SortConfig = {
    key: keyof Position | null;
    direction: 'ascending' | 'descending' | null;
};

export default function Page() {
    const [positionen, setPositionen] = useState<Position[]>([]);
    const [filter, setFilter] = useState<string>('');
    const [filterRaeumungsposition, setFilterRaeumungsposition] = useState<boolean | null>(null);
    const [filterFunk, setFilterFunk] = useState<boolean | null>(null);
    const [filterTeam, setFilterTeam] = useState<string>('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedPosition, setSelectedPosition] = useState<Position | null>(null);
    const [teams, setTeams] = useState<Teams[]>([]);
    const [sortConfig, setSortConfig] = useState<SortConfig>({ key: null, direction: null });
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
    }, []);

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

    const filteredPositionen = positionen.filter(pos => {
        const searchTerm = filter.toLowerCase();
        const matchesText =
            (pos.position && pos.position.toLowerCase().includes(searchTerm)) ||
            (pos.mitarbeiter && pos.mitarbeiter.toLowerCase().includes(searchTerm)) ||
            (pos.schicht && pos.schicht.toLowerCase().includes(searchTerm)) ||
            (pos.details && pos.details.toLowerCase().includes(searchTerm)) ||
            (pos.team && pos.team.toLowerCase().includes(searchTerm)) ||
            (pos.von && pos.von.toLowerCase().includes(searchTerm)) ||
            (pos.bis && pos.bis.toLowerCase().includes(searchTerm));

        const matchesRaeumung =
            filterRaeumungsposition === null || pos.raeumungsposition === filterRaeumungsposition;

        const matchesFunk =
            filterFunk === null || pos.funk === filterFunk;

        const matchesTeam =
            filterTeam === '' || pos.team === filterTeam;

        return matchesText && matchesRaeumung && matchesFunk && matchesTeam;
    });

    const sortedPositionen = useMemo(() => {
        if (!sortConfig.key) {
            return filteredPositionen;
        }

        return [...filteredPositionen].sort((a, b) => {
            const aValue = a[sortConfig.key];
            const bValue = b[sortConfig.key];

            if (aValue === null || aValue === undefined) return sortConfig.direction === 'ascending' ? 1 : -1;
            if (bValue === null || bValue === undefined) return sortConfig.direction === 'ascending' ? -1 : 1;

            if (typeof aValue === 'string' && typeof bValue === 'string') {
                return sortConfig.direction === 'ascending' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
            }

            if (typeof aValue === 'boolean' && typeof bValue === 'boolean') {
                return sortConfig.direction === 'ascending' ? (aValue === bValue ? 0 : aValue ? -1 : 1) : (aValue === bValue ? 0 : aValue ? 1 : -1);
            }

            if (typeof aValue === 'number' && typeof bValue === 'number') {
                return sortConfig.direction === 'ascending' ? aValue - bValue : bValue - aValue;
            }

            return 0;
        });
    }, [filteredPositionen, sortConfig]);

    const requestSort = (key: keyof Position) => {
        let direction: 'ascending' | 'descending' = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        } else if (sortConfig.key === key && sortConfig.direction === 'descending') {
            direction = null;
            setSortConfig({ key: null, direction: null });
            return;
        }

        setSortConfig({ key, direction });
    };

    const getSortIndicator = (key: keyof Position) => {
        if (sortConfig.key === key) {
            return sortConfig.direction === 'ascending' ? '▲' : '▼';
        }
        return '';
    };

    return (
        <div className="p-4 bg-base-200 min-h-screen">
            <h1 className="text-2xl font-bold mb-4">Positionen Übersicht</h1>

            <div className="flex flex-col md:flex-row gap-4 mb-4">
                <div>
                    <button className="btn btn-primary" onClick={handleOpenModal}>
                        Neue Position hinzufügen
                    </button>
                </div>

                <div className="flex gap-2 items-center">
                    <label htmlFor="filterRaeumung">Räumungsposition:</label>
                    <select
                        id="filterRaeumung"
                        className="select select-bordered w-full max-w-xs"
                        value={filterRaeumungsposition === false ? '' : filterRaeumungsposition ? 'true' : 'false'}
                        onChange={(e) => {
                            const value = e.target.value;
                            setFilterRaeumungsposition(value === '' ? true : value === 'true');
                        }}
                    >
                        <option value="">Alle</option>
                        <option value="true">Ja</option>
                        <option value="false">Nein</option>
                    </select>
                </div>

                <div className="flex gap-2 items-center">
                    <label htmlFor="filterFunk">Funk:</label>
                    <select
                        id="filterFunk"
                        className="select select-bordered w-full max-w-xs"
                        value={filterFunk === false ? '' : filterFunk ? 'true' : 'false'}
                        onChange={(e) => {
                            const value = e.target.value;
                            setFilterFunk(value === '' ? true : value === 'true');
                        }}
                    >
                        <option value="">Alle</option>
                        <option value="true">Ja</option>
                        <option value="false">Nein</option>
                    </select>
                </div>

                <div className="flex gap-2 items-center">
                    <label htmlFor="filterTeam">Team:</label>
                    <select
                        id="filterTeam"
                        className="select select-bordered w-full max-w-xs"
                        value={filterTeam}
                        onChange={(e) => setFilterTeam(e.target.value)}
                    >
                        <option value="">Alle</option>
                        {teams.map((team) => (
                            <option key={team.teamId} value={team.name}>
                                {team.name}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Text Filter Input */}
                <div className="flex-grow">
                    <input
                        type="text"
                        placeholder="Tabelle filtern..."
                        className="input input-bordered w-full max-w-md"
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                    />
                </div>
            </div>

            {/* Toggle Button für Cards */}
            <div className="mb-2">
                <button className="btn btn-sm" onClick={() => setAreCardsOpen(!areCardsOpen)}>
                    Kartenansicht

                </button>
            </div>

            {/* Kartenansicht */}
            {areCardsOpen && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    {sortedPositionen.length > 0 ? (
                        sortedPositionen.map((pos) => (
                            <PositionCard
                                key={pos.positionsId}
                                position={pos}
                                onEditClick={handleEditClick}
                                onCopyClick={handleCopyClick}
                                onDeleteClick={handlePositionDeleted}
                            />
                        ))
                    ) : (
                        <div className="col-span-full text-center py-4">
                            {positionen.length === 0 ? "Noch keine Positionen vorhanden." : "Keine passenden Positionen gefunden."}
                        </div>
                    )}
                </div>
            )}

            {/* Toggle Button für Tabelle */}
            <div className="mb-2">
                <button className="btn btn-sm" onClick={() => setIsTableOpen(!isTableOpen)}>
                    Tabelle
                </button>
            </div>

            {/* Tabelle */}
            {isTableOpen && (
                <div className="overflow-x-auto shadow-md rounded-lg mb-4">
                    <table className="table">
                        {/* Kopfzeile */}
                        <thead className="">
                        <tr className="items-center border-0 bg-base-300/20 *:first:rounded-s-md *:last:rounded-e-md">
                            <th onClick={() => requestSort('position')}>Position {getSortIndicator('position')}</th>
                            <th onClick={() => requestSort('schicht')}>Schicht {getSortIndicator('schicht')}</th>
                            <th onClick={() => requestSort('von')}>Von {getSortIndicator('von')}</th>
                            <th onClick={() => requestSort('bis')}>Bis {getSortIndicator('bis')}</th>
                            <th onClick={() => requestSort('raeumungsposition')}>Räumungsposition {getSortIndicator('raeumungsposition')}</th>
                            <th onClick={() => requestSort('funk')}>Funk {getSortIndicator('funk')}</th>
                            <th>Details</th>
                            <th onClick={() => requestSort('team')}>Team {getSortIndicator('team')}</th>
                            <th onClick={() => requestSort('mitarbeiter')}>Mitarbeiter {getSortIndicator('mitarbeiter')}</th>
                            <th>Aktionen</th>
                        </tr>
                        </thead>
                        <tbody>
                        {/* Datenzeilen basierend auf gefilterten und sortierten Daten */}
                        {sortedPositionen.length > 0 ? (
                            sortedPositionen.map((pos) => (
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