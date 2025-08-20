// app/positionen/page.tsx
'use client';

import React, { useEffect, useState, useCallback, useMemo } from "react";
import getPosition from "@/app/lib/getPosition";
import { deleteDoc, doc } from "firebase/firestore";
import { auth, db } from "@/app/lib/firebase";
import { Position } from "@/app/lib/types";
import AddPosition from "@/app/components/AddPosition";
import { useRouter } from "next/navigation";
import TeamFilter from "@/app/components/TeamFilter";
import SearchInput from "@/app/components/SearchInput";
import Pagination from "@/app/components/Pagination";
import PositionsListe from "@/app/positionen/PositionsListe";

const ITEMS_PER_PAGE = 8;

export default function Positionen() {
    const [positionen, setPositionen] = useState<Position[]>([]);
    const [filter, setFilter] = useState<string>('');
    const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedPosition, setSelectedPosition] = useState<Position | null>(null);
    const [currentPage, setCurrentPage] = useState(1);

    // Filter states
    const [filterFunkPositionen, setFilterFunkPositionen] = useState(false);
    const [filterRaeumungspositionen, setFilterRaeumungspositionen] = useState(false);
    const [filterElderPositionen, setFilterElderPositionen] = useState(false);
    const [filterAndereSprache, setFilterAndereSprache] = useState(false);
    const [filterGanztagig, setFilterGanztagig] = useState(false);

    const router = useRouter();

    // Authentication check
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

    // Fetch positions data
    const fetchData = useCallback(() => {
        getPosition((fetchedPosition) => {
            setPositionen(fetchedPosition);
            setCurrentPage(1);
        });
    }, []);

    // Initial data fetch
    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Team filter restore from session storage
    useEffect(() => {
        const savedTeamFilter = sessionStorage.getItem('selectedTeam');
        if (savedTeamFilter) {
            setTeamFilterPositionen(savedTeamFilter);
        }
    }, []);

    // Modal handlers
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
        const confirmDelete = window.confirm('Möchten Sie diese Position wirklich löschen?');
        if (confirmDelete) {
            try {
                const positionDocRef = doc(db, 'position', deletedPositionId);
                await deleteDoc(positionDocRef);
                fetchData();
            } catch (error) {
                console.error('Fehler beim Löschen der Position:', error);
                window.alert('Fehler beim Löschen der Position');
            }
        }
    };

    // Filtering logic
    const filteredPositionen = useMemo(() => {
        const searchTerm = filter.toLowerCase();
        return positionen.filter(pos => {
            const textMatch = pos.position && pos.position.toLowerCase().includes(searchTerm);
            const teamMatch = !teamFilterPositionen || teamFilterPositionen === 'all' || (pos.team && pos.team === teamFilterPositionen);
            const funkMatch = filterFunkPositionen ? pos.funk : true;
            const raeumungMatch = filterRaeumungspositionen ? pos.raeumungsposition : true;
            const elderMatch = filterElderPositionen ? pos.elder : true;
            const andereSpracheMatch = filterAndereSprache ? pos.andereSprache : true;
            const ganztagigMatch = filterGanztagig ? pos.tags && pos.tags.some(tag => tag.ganztagig) : true;

            return textMatch && teamMatch && funkMatch && raeumungMatch && elderMatch && andereSpracheMatch && ganztagigMatch;
        }).sort((a, b) => {
            if (a.position && b.position) {
                return a.position.localeCompare(b.position);
            }
            return 0;
        });
    }, [positionen, filter, teamFilterPositionen, filterFunkPositionen, filterRaeumungspositionen, filterElderPositionen, filterAndereSprache, filterGanztagig]);

    // Pagination logic
    const totalPositions = filteredPositionen.length;
    const indexOfLastPosition = currentPage * ITEMS_PER_PAGE;
    const indexOfFirstPosition = indexOfLastPosition - ITEMS_PER_PAGE;
    const currentPositions = filteredPositionen.slice(indexOfFirstPosition, indexOfLastPosition);

    const paginate = (pageNumber: number) => {
        setCurrentPage(pageNumber);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Reset page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [filter, teamFilterPositionen, filterFunkPositionen, filterRaeumungspositionen, filterElderPositionen, filterAndereSprache, filterGanztagig]);

    return (
        <div className='p-4 bg-base-200'>
            <div className='flex flex-wrap gap-4 items-center mb-4'>
                <button className='btn btn-primary' onClick={handleOpenModal}>
                    Neue Position hinzufügen
                </button>
                <SearchInput
                    searchTerm={filter}
                    setSearchTerm={setFilter}
                    placeholder='Position suchen ...'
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
                        className='checkbox checkbox-info bg-white'
                        checked={filterElderPositionen}
                        onChange={(e) => setFilterElderPositionen(e.target.checked)}
                    />
                    Nur Älteste
                </label>
                <label className='flex items-center gap-1'>
                    <input
                        type='checkbox'
                        className='checkbox checkbox-primary bg-white'
                        checked={filterAndereSprache}
                        onChange={(e) => setFilterAndereSprache(e.target.checked)}
                    />
                    Andere Sprache
                </label>
                <label className='flex items-center gap-1'>
                    <input
                        type='checkbox'
                        className='checkbox checkbox-secondary bg-white'
                        checked={filterGanztagig}
                        onChange={(e) => setFilterGanztagig(e.target.checked)}
                    />
                    Ganztägig
                </label>
            </div>

            <PositionsListe
                positions={currentPositions}
                handleEditClick={handleEditClick}
                handleCopyClick={handleCopyClick}
                handlePositionDeleted={handlePositionDeleted}
            />

            {totalPositions > ITEMS_PER_PAGE && (
                <div className='mt-4 flex justify-center'>
                    <Pagination
                        itemsPerPage={ITEMS_PER_PAGE}
                        totalItems={totalPositions}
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
            />
        </div>
    );
}