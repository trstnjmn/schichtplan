'use client';

import React, { useEffect, useState, useCallback, useMemo } from "react";
import getPosition from "@/app/lib/getPosition";
import { deleteDoc, doc } from "firebase/firestore";
import {auth, db} from "@/app/lib/firebase";
import getTeams from "@/app/lib/getTeams";
import {Position, Teams} from "@/app/lib/types";
import AddPosition from "@/app/components/AddPosition";
import BulkEditPositionModal from "@/app/components/BulkEditPositionModal";
import {useRouter} from "next/navigation";
import TeamFilter from "@/app/components/TeamFilter";
import SearchInput from "@/app/components/SearchInput";
import PositionTable from "@/app/components/PositionsTable";
import Pagination from "@/app/components/Pagination";

const ITEMS_PER_PAGE = 8;

export default function Positionen() {
    const [positionen, setPositionen] = useState<Position[]>([]);
    const [filter, setFilter] = useState<string>(''); // Search term
    const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedPosition, setSelectedPosition] = useState<Position | null>(null);
    const [teams, setTeams] = useState<Teams[]>([]);
    const [currentPage, setCurrentPage] = useState(1);

    const [isBulkEditModalOpen, setIsBulkEditModalOpen] = useState(false);
    const [positionsToBulkEdit, setPositionsToBulkEdit] = useState<Position[]>([]);

    // Neue States für die Filter
    const [filterFunkPositionen, setFilterFunkPositionen] = useState(false);
    const [filterRaeumungspositionen, setFilterRaeumungspositionen] = useState(false);
    const [filterElderPositionen, setFilterElderPositionen] = useState(false);

    const router = useRouter();

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((user) => {
            if (!user) {
                console.log("Benutzer nicht authentifiziert (Client-Seite Home)");
                router.push('/login');
            } else {
                console.log("Benutzer authentifiziert (Client-Seite Home):", user);
            }
        });

        return () => unsubscribe();
    }, [router]);

    const fetchData = useCallback(() => {
        getPosition((fetchedPosition) => {
            setPositionen(fetchedPosition);
            setCurrentPage(1); // Reset page on new data fetch
        });
    }, []);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            getTeams((fetchedTeams) => {
                setTeams(fetchedTeams);
            });
        }
        const savedTeamFilter = sessionStorage.getItem('selectedTeam');
        if (savedTeamFilter) {
            setTeamFilterPositionen(savedTeamFilter);
        }
    }, [teams]); // teams as dependency to re-fetch teams if it changes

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
        // Use a custom message box instead of window.confirm()
        const confirmDelete = true; // Placeholder for custom confirmation logic
        if (confirmDelete) {
            try {
                const positionDocRef = doc(db, 'position', deletedPositionId);
                await deleteDoc(positionDocRef);
                fetchData();
            } catch (error) {
                console.error('Fehler beim Löschen der Position:', error);
            }
        }
    };

    const handleBulkEditClick = useCallback((selectedPositions: Position[]) => {
        setPositionsToBulkEdit(selectedPositions);
        setIsBulkEditModalOpen(true);
    }, []);

    const handleBulkPositionsUpdated = useCallback(() => {
        fetchData();
    }, [fetchData]);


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

            const teamMatch = !teamFilterPositionen || teamFilterPositionen === 'all' || (pos.team && pos.team === teamFilterPositionen);

            // Neue Filterbedingungen
            const funkMatch = filterFunkPositionen ? pos.funk : true;
            const raeumungMatch = filterRaeumungspositionen ? pos.raeumungsposition : true;
            const elderMatch = filterElderPositionen ? pos.elder : true;

            return textMatch && teamMatch && funkMatch && raeumungMatch && elderMatch;
        }).sort((a, b) => {
            if (a.position && b.position) {
                return a.position.localeCompare(b.position);
            }
            return 0;
        });
    }, [positionen, filter, teamFilterPositionen, filterFunkPositionen, filterRaeumungspositionen, filterElderPositionen]); // Neue Filter-States als Abhängigkeiten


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

    const sortedGroupNames = useMemo(() => {
        return Object.keys(groupedPositionen).sort();
    }, [groupedPositionen]);

    const indexOfLastGroup = currentPage * ITEMS_PER_PAGE;
    const indexOfFirstGroup = indexOfLastGroup - ITEMS_PER_PAGE;
    const currentGroupNames = sortedGroupNames.slice(indexOfFirstGroup, indexOfLastGroup);

    const currentGroupedPositions = useMemo(() => {
        const newGrouped: { [key: string]: Position[] } = {};
        currentGroupNames.forEach(groupName => {
            newGrouped[groupName] = groupedPositionen[groupName];
        });
        return newGrouped;
    }, [currentGroupNames, groupedPositionen]);

    const paginate = (pageNumber: number) => {
        setCurrentPage(pageNumber);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    useEffect(() => {
        setCurrentPage(1);
    }, [filter, teamFilterPositionen, filterFunkPositionen, filterRaeumungspositionen, filterElderPositionen]); // Neue Filter-States als Abhängigkeiten


    return (
        <div className='p-4 bg-base-200'>
            <div className='flex flex-wrap gap-4 items-center mb-4'>
                <button className='btn btn-primary' onClick={handleOpenModal}>
                    Neue Schicht hinzufügen
                </button>
                <SearchInput
                    searchTerm={filter}
                    setSearchTerm={setFilter}
                    placeholder='Schicht suchen ...'
                />
                <TeamFilter
                    filterValue={teamFilterPositionen}
                    onChange={setTeamFilterPositionen}
                />
            </div>
            <div className='flex flex-wrap gap-4 items-center mb-4'>
                <label className='flex items-center gap-1'>
                    <input
                        type='checkbox'
                        className='checkbox checkbox-success bg-white'
                        checked={filterFunkPositionen}
                        onChange={(e) => setFilterFunkPositionen(e.target.checked)}
                    />
                    Funkposition
                </label>
                <label className='flex items-center gap-1'>
                    <input
                        type='checkbox'
                        className='checkbox checkbox-warning bg-white'
                        checked={filterRaeumungspositionen}
                        onChange={(e) => setFilterRaeumungspositionen(e.target.checked)}
                    />
                    Räumungsposition
                </label>
                <label className='flex items-center gap-1'>
                    <input
                        type='checkbox'
                        className='checkbox checkbox-secondary bg-white'
                        checked={filterElderPositionen}
                        onChange={(e) => setFilterElderPositionen(e.target.checked)}
                    />
                    Nur Älteste
                </label>
            </div>

            <div>
                {Object.keys(currentGroupedPositions).length > 0 ? (
                    <PositionTable
                        groupedPositionen={currentGroupedPositions}
                        onEditClick={handleEditClick}
                        onCopyClick={handleCopyClick}
                        onDeleteClick={handlePositionDeleted}
                        onBulkEditClick={handleBulkEditClick}
                        enableSelection={true}
                    />
                ) : (
                    <div className='text-center py-4 w-full'>
                        {positionen.length === 0 ? 'Noch keine Positionen vorhanden.' : 'Keine passenden Positionen gefunden.'}
                    </div>
                )}
            </div>

            {sortedGroupNames.length > ITEMS_PER_PAGE && (
                <div className='mt-4 flex justify-center'>
                    <Pagination
                        itemsPerPage={ITEMS_PER_PAGE}
                        totalItems={sortedGroupNames.length}
                        paginate={paginate}
                        currentPage={currentPage}
                    />
                </div>
            )}

            <AddPosition
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                initialPosition={selectedPosition}
                onPositionAdded={handlePositionAdded}
                onPositionUpdated={handlePositionUpdated}
                onPositionDeleted={handlePositionDeleted}
            />

            <BulkEditPositionModal
                isOpen={isBulkEditModalOpen}
                onClose={() => setIsBulkEditModalOpen(false)}
                positionsToEdit={positionsToBulkEdit}
                onPositionsUpdated={handleBulkPositionsUpdated}
            />
        </div>
    );
}
