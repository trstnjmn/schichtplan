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
import { FunkIcon, RaeumungspositionIcon, TeamHeader, ElderIcon, LanguagesIcon, ChairIcon } from "@/app/components/Icons";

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

            <div className='overflow-x-auto w-full rounded-lg shadow-xl'>
                <table className='table table-zebra w-full'>
                    <thead>
                    <tr className='bg-base-300/20'>
                        <th className='w-[15%]'>Position</th>
                        <th className='w-[15%]'>Team</th>
                        <th className='w-[25%]'>Tage & Zeiten</th>
                        <th className='w-[5%] text-center'>Funk</th>
                        <th className='w-[5%] text-center'>Räumung</th>
                        <th className='w-[5%] text-center'>Älteste</th>
                        <th className='w-[5%] text-center'>Sprache</th>
                        <th className='w-[5%] text-center'>Ganztägig</th>
                        <th className='w-[10%]'>Information</th>
                        <th className='w-[5%] text-center'>Aktionen</th>
                    </tr>
                    </thead>
                    <tbody>
                    {currentPositions.length > 0 ? (
                        currentPositions.map((pos) => (
                            <tr key={pos.positionsId}>
                                <td><strong>{pos.position}</strong></td>
                                <td>{pos.team && <TeamHeader teamHeader={pos.team} />}</td>
                                <td>
                                    {pos.tags && pos.tags.length > 0 ? (
                                        pos.tags.map((tagWithTimeSlots, tagIndex) => (
                                            <div key={tagIndex} className="mb-1 last:mb-0">
                                                <strong>{tagWithTimeSlots.tag}:</strong>
                                                {tagWithTimeSlots.timeSlots.map((timeSlot, slotIndex) => (
                                                    <p key={slotIndex} className="ml-2">
                                                        {timeSlot.von} - {timeSlot.bis}
                                                    </p>
                                                ))}
                                            </div>
                                        ))
                                    ) : (
                                        <span className="text-gray-500 italic">Keine Zeiten zugewiesen.</span>
                                    )}
                                </td>
                                <td className='text-center'>{pos.funk && <FunkIcon />}</td>
                                <td className='text-center'>{pos.raeumungsposition && <RaeumungspositionIcon />}</td>
                                <td className='text-center'>{pos.elder && <ElderIcon />}</td>
                                <td className='text-center'>{pos.andereSprache && <LanguagesIcon />}</td>
                                <td className='text-center'>{pos.tags && pos.tags.some(tag => tag.ganztagig) && <ChairIcon />}</td>
                                <td><p className='text-sm text-gray-600 line-clamp-2 w-[60px]'>{pos.details}</p></td>
                                <td className='flex flex-row gap-1 justify-center items-center h-full'>
                                    <button onClick={() => handleEditClick(pos)}
                                            className='btn btn-circle btn-text btn-sm'
                                            aria-label='Position bearbeiten'>
                                        <span className='icon-[tabler--pencil] size-5'></span>
                                    </button>
                                    <button onClick={() => handleCopyClick(pos)}
                                            className='btn btn-circle btn-text btn-sm'
                                            aria-label='Position kopieren'>
                                        <span className='icon-[tabler--clipboard-data] size-5'></span>
                                    </button>
                                    <button onClick={() => pos.positionsId && handlePositionDeleted(pos.positionsId)}
                                            className='btn btn-circle btn-text btn-error'
                                            aria-label='Position löschen'>
                                        <span className='icon-[tabler--trash] size-5'></span>
                                    </button>
                                </td>
                            </tr>
                        ))
                    ) : (
                        <tr>
                            <td colSpan={10} className='text-center py-4'>
                                {positionen.length === 0 ? 'Noch keine Positionen vorhanden.' : 'Keine passenden Positionen gefunden.'}
                            </td>
                        </tr>
                    )}
                    </tbody>
                </table>
            </div>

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
                onPositionDeleted={handlePositionDeleted}
            />
        </div>
    );
}