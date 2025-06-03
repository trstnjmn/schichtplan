'use client';

import React, { useEffect, useState, useCallback, useMemo } from "react";
import getPosition from "@/app/lib/getPosition";
import { deleteDoc, doc } from "firebase/firestore";
import {auth, db} from "@/app/lib/firebase";
import getTeams from "@/app/lib/getTeams";
import {Position, Teams} from "@/app/lib/types";
import PositionCard from "@/app/components/PositionCard";
import PositionModal from "@/app/components/PositionModal";
import {useRouter} from "next/navigation";
import TeamFilter from "@/app/components/TeamFilter";
import SearchInput from "@/app/components/SearchInput";
import PositionTable from "@/app/components/PositionsTable";
import Pagination from "@/app/components/Pagination"; // Import the Pagination component

const ITEMS_PER_PAGE = 4; // Define how many position groups you want per page

export default function Positionen() {
    const [positionen, setPositionen] = useState<Position[]>([]);
    const [filter, setFilter] = useState<string>('');
    const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedPosition, setSelectedPosition] = useState<Position | null>(null);
    const [teams, setTeams] = useState<Teams[]>([]);
    const [tableOpen, setTableOpen] = useState(false);
    const [currentPage, setCurrentPage] = useState(1); // State for current page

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
            setCurrentPage(1); // Reset to first page on data fetch/refresh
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
                // After deletion, re-evaluate the current page to avoid empty pages
                // if (currentGroups.length === 1 && currentPage > 1) { // This check can be made more robust
                //     setCurrentPage(currentPage - 1);
                // }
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

            const teamMatch = !teamFilterPositionen || teamFilterPositionen === 'all' || (pos.team && pos.team === teamFilterPositionen);

            return textMatch && teamMatch;
        }).sort((a, b) => {
            if (a.position && b.position) {
                return a.position.localeCompare(b.position);
            }
            return 0;
        });
    }, [positionen, filter, teamFilterPositionen]);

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

    // Get the keys (names) of the grouped positions for pagination
    const sortedGroupNames = useMemo(() => {
        return Object.keys(groupedPositionen).sort();
    }, [groupedPositionen]);


    // Pagination Logic
    const indexOfLastGroup = currentPage * ITEMS_PER_PAGE;
    const indexOfFirstGroup = indexOfLastGroup - ITEMS_PER_PAGE;
    // Get the group names for the current page
    const currentGroupNames = sortedGroupNames.slice(indexOfFirstGroup, indexOfLastGroup);

    // Filter groupedPositionen to only include groups for the current page
    const currentGroupedPositions = useMemo(() => {
        const newGrouped: { [key: string]: Position[] } = {};
        currentGroupNames.forEach(groupName => {
            newGrouped[groupName] = groupedPositionen[groupName];
        });
        return newGrouped;
    }, [currentGroupNames, groupedPositionen]);


    // Function to change the current page and scroll to top
    const paginate = (pageNumber: number) => {
        setCurrentPage(pageNumber);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Reset currentPage when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [filter, teamFilterPositionen]);


    return (
        <div className="p-4 bg-base-200">

            <div className="flex flex-wrap items-center mb-2 gap-4">
                <h3 className="text-base-content text-2xl my-4">Schichten:</h3>
                <button className="btn btn-primary" onClick={handleOpenModal}>
                    Neue Schicht hinzufügen
                </button>
                <button className="btn btn-primary" onClick={() => setTableOpen(!tableOpen)}>Ansicht wechseln
                </button>
                <SearchInput
                    searchTerm={filter}
                    setSearchTerm={setFilter}
                    placeholder="Schicht suchen ..."
                />
                <TeamFilter
                    filterValue={teamFilterPositionen}
                    onChange={setTeamFilterPositionen}
                />
            </div>

            {!tableOpen && (
                <>
                    {Object.keys(currentGroupedPositions).length > 0 ? ( // Use currentGroupedPositions here
                        <PositionTable
                            groupedPositionen={currentGroupedPositions} // Pass the paginated groups
                            onEditClick={handleEditClick}
                            onCopyClick={handleCopyClick}
                            onDeleteClick={handlePositionDeleted}
                        />
                    ) : (
                        <div className="text-center py-4 w-full">
                            {positionen.length === 0 ? "Noch keine Positionen vorhanden." : "Keine passenden Positionen gefunden."}
                        </div>
                    )}
                </>
            )}


            {tableOpen && (
                <>
                    {/* Kartenansicht */}
                    {Object.keys(currentGroupedPositions).length > 0 ? ( // Use currentGroupedPositions here
                        Object.keys(currentGroupedPositions).sort().map(positionName => (
                            <div key={positionName} className="mb-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                    {currentGroupedPositions[positionName].map((pos) => ( // Use currentGroupedPositions here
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
                </>
            )}

            {/* Pagination component */}
            {sortedGroupNames.length > ITEMS_PER_PAGE && ( // Only show pagination if there are more groups than fit on one page
                <div className="mt-4 flex justify-center">
                    <Pagination
                        itemsPerPage={ITEMS_PER_PAGE}
                        totalItems={sortedGroupNames.length} // Total number of position groups
                        paginate={paginate}
                        currentPage={currentPage}
                    />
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