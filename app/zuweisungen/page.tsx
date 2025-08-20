'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { doc, writeBatch, deleteDoc } from 'firebase/firestore';
import { db } from '@/app/lib/firebase';
import { Position, Mitarbeiter } from '@/app/lib/types';
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import getPositions from '@/app/lib/getPositions';
import AddPosition from "@/app/components/AddPosition";
import TeamFilter from "@/app/components/TeamFilter";
import SearchInput from "@/app/components/SearchInput";
import Pagination from "@/app/components/Pagination";
import {
    FunkIcon,
    RaeumungspositionIcon,
    ElderIcon,
    LanguagesIcon,
    ChairIcon,
    EditIcon,
    TrashIcon, ClipboardIcon
} from "@/app/components/Icons";

const weekdays = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const ITEMS_PER_PAGE = 8;

export default function ZuweisungsSeite() {
    const [mitarbeiterListe, setMitarbeiterListe] = useState<Mitarbeiter[]>([]);
    const [positionen, setPositionen] = useState<Position[]>([]);
    const [assignments, setAssignments] = useState<Record<string, Record<string, string>>>({});
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [positionToEdit, setPositionToEdit] = useState<Position | null>(null);
    const [filter, setFilter] = useState<string>('');
    const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>('');
    const [filterFunkPositionen, setFilterFunkPositionen] = useState(false);
    const [filterRaeumungspositionen, setFilterRaeumungspositionen] = useState(false);
    const [filterElderPositionen, setFilterElderPositionen] = useState(false);
    const [filterAndereSprache, setFilterAndereSprache] = useState(false);
    const [filterGanztagig, setFilterGanztagig] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);


    useEffect(() => {
        const unsubscribeMitarbeiter = getMitarbeiter(setMitarbeiterListe);
        const unsubscribePositionen = getPositions(fetchedPositions => {
            setPositionen(fetchedPositions);
            const initialAssignments: Record<string, Record<string, string>> = {};
            fetchedPositions.forEach(p => {
                const positionAssignments: Record<string, string> = {};
                if (p.assignments && typeof p.assignments === 'object') {
                    Object.entries(p.assignments).forEach(([timeSlotKey, mitarbeiterId]) => {
                        if (mitarbeiterId) {
                            positionAssignments[timeSlotKey] = mitarbeiterId as string;
                        }
                    });
                }
                if (Object.keys(positionAssignments).length > 0) {
                    initialAssignments[p.positionsId as string] = positionAssignments;
                }
            });
            setAssignments(initialAssignments);
            setLoading(false);
        });

        return () => {
            unsubscribeMitarbeiter();
            unsubscribePositionen();
        };
    }, []);

    // Filterlogik in useMemo
    const filteredPositionen = useMemo(() => {
        const searchTerm = filter.toLowerCase();
        return positionen.filter(pos => {
            const textMatch = pos.position?.toLowerCase().includes(searchTerm) || false;
            const teamMatch = !teamFilterPositionen || teamFilterPositionen === 'all' || (pos.team && pos.team === teamFilterPositionen);
            const funkMatch = filterFunkPositionen ? pos.funk : true;
            const raeumungMatch = filterRaeumungspositionen ? pos.raeumungsposition : true;
            const elderMatch = filterElderPositionen ? pos.elder : true;
            const andereSpracheMatch = filterAndereSprache ? pos.language && pos.language !== 'Deutsch' : true;
            const ganztagigMatch = filterGanztagig ? pos.tags && pos.tags.some(tag => tag.ganztagig) : true;

            return textMatch && teamMatch && funkMatch && raeumungMatch && elderMatch && andereSpracheMatch && ganztagigMatch;
        }).sort((a, b) => (a.position || '').localeCompare(b.position || ''));
    }, [positionen, filter, teamFilterPositionen, filterFunkPositionen, filterRaeumungspositionen, filterElderPositionen, filterAndereSprache, filterGanztagig]);

    // Pagination
    const totalPositions = filteredPositionen.length;
    const indexOfLastPosition = currentPage * ITEMS_PER_PAGE;
    const indexOfFirstPosition = indexOfLastPosition - ITEMS_PER_PAGE;
    const currentPositions = filteredPositionen.slice(indexOfFirstPosition, indexOfLastPosition);

    const paginate = (pageNumber: number) => {
        setCurrentPage(pageNumber);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    useEffect(() => {
        setCurrentPage(1);
    }, [filter, teamFilterPositionen, filterFunkPositionen, filterRaeumungspositionen, filterElderPositionen, filterAndereSprache, filterGanztagig]);

    const getAvailableMitarbeiter = useCallback((
        position: Position,
        currentDay: string,
        currentAssignments: Record<string, Record<string, string>>,
        positionTimeSlot: { von: string; bis: string } // Neuer Parameter für den Zeit-Slot
    ): { mitarbeiter: Mitarbeiter, languageMismatch: boolean }[] => {
        const assignedMitarbeiterIdsForDay = new Set<string>();
        Object.values(currentAssignments).forEach(posAssignments => {
            Object.entries(posAssignments).forEach(([timeSlotKey, mitarbeiterId]) => {
                const dayFromKey = timeSlotKey.split('-')[0];
                if (dayFromKey === currentDay) {
                    assignedMitarbeiterIdsForDay.add(mitarbeiterId);
                }
            });
        });

        const filtered = mitarbeiterListe.filter(mitarbeiter => {
            const matchesCriteria =
                (!position.team || mitarbeiter.team === position.team) &&
                (!position.funk || mitarbeiter.funk) &&
                (!position.raeumungsposition || mitarbeiter.raeumungsposition) &&
                (!position.elder || mitarbeiter.elder);

            // Holen Sie sich die verfügbaren Schichten des Mitarbeiters für den aktuellen Tag
            const mitarbeiterAvailabilityForDay = mitarbeiter.verfuegbareSchichten?.find(
                verfuegbarkeit => verfuegbarkeit.tag === currentDay
            );

            // Prüfen, ob sich die Zeitfenster überschneiden
            const isTimeSlotAvailable = mitarbeiterAvailabilityForDay?.timeSlots?.some(
                mitarbeiterTimeSlot => {
                    // Überlappungsprüfung
                    return mitarbeiterTimeSlot.bis > positionTimeSlot.von && mitarbeiterTimeSlot.von < positionTimeSlot.bis;
                }
            );

            const isAssignedElsewhere = assignedMitarbeiterIdsForDay.has(mitarbeiter.mitarbeiterId as string);

            // Mitarbeiter muss Kriterien erfüllen, einen passenden Zeit-Slot haben und darf nicht woanders zugeordnet sein
            return matchesCriteria && isTimeSlotAvailable && !isAssignedElsewhere;
        });

        return filtered.map(mitarbeiter => {
            const languageMismatch = position.language && !mitarbeiter.languages?.includes(position.language);
            return { mitarbeiter, languageMismatch: !!languageMismatch };
        });
    }, [mitarbeiterListe]);

    const handleAssignmentChange = async (positionsId: string, timeSlotKey: string, mitarbeiterId: string) => {
        const newAssignment = mitarbeiterId === 'none' ? '' : mitarbeiterId;

        try {
            const batch = writeBatch(db);
            const positionDocRef = doc(db, 'position', positionsId);

            const newAssignmentsForPosition = {
                ...(assignments[positionsId] || {}),
                [timeSlotKey]: newAssignment
            };

            batch.update(positionDocRef, { assignments: newAssignmentsForPosition });
            await batch.commit();

            setAssignments(prev => ({
                ...prev,
                [positionsId]: newAssignmentsForPosition,
            }));
        } catch (error) {
            console.error('Fehler beim Speichern der Zuweisung:', error);
        }
    };

    const handleOpenModal = () => {
        setPositionToEdit(null);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setPositionToEdit(null);
    };

    // Handler für das Bearbeiten einer Position
    const handleEditPosition = (position: Position) => {
        setPositionToEdit(position);
        setIsModalOpen(true);
    };

    // Handler für das Kopieren einer Position
    const handleCopyPosition = (position: Position) => {
        const copiedPosition = { ...position, positionsId: undefined };
        setPositionToEdit(copiedPosition);
        setIsModalOpen(true);
    };

    // Handler für das Löschen einer Position
    const handleDeletePosition = async (deletedPositionId: string) => {
        const confirmDelete = window.confirm('Möchten Sie diese Position wirklich löschen?');
        if (confirmDelete) {
            try {
                const positionDocRef = doc(db, 'position', deletedPositionId);
                await deleteDoc(positionDocRef);
                // Position aus dem State entfernen und die Seite neu laden
                setPositionen(prev => prev.filter(p => p.positionsId !== deletedPositionId));
                // Zuweisung auch aus dem State entfernen
                setAssignments(prev => {
                    const newState = { ...prev };
                    delete newState[deletedPositionId];
                    return newState;
                });
            } catch (error) {
                console.error('Fehler beim Löschen der Position:', error);
                window.alert('Fehler beim Löschen der Position');
            }
        }
    };

    const handlePositionUpdated = (updatedPosition: Position) => {
        setPositionen(prev => prev.map(p => p.positionsId === updatedPosition.positionsId ? updatedPosition : p));
        // Modal schließen
        setIsModalOpen(false);
    };

    const handlePositionAdded = () => {
        // Daten neu laden, um die neue Position anzuzeigen
        getPositions(fetchedPositions => {
            setPositionen(fetchedPositions);
            setLoading(false);
        });
        // Modal schließen
        setIsModalOpen(false);
    };

    if (loading) {
        return <div className="flex justify-center items-center h-screen"><span className="loading loading-spinner loading-lg"></span></div>;
    }

    return (
        <div className="p-4 bg-base-200 min-h-screen">
            <h1 className="text-3xl font-bold mb-6">Mitarbeiter zu Positionen zuweisen</h1>

            {/* Filter und Suchleiste */}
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
                    <FunkIcon /> Funk
                </label>
                <label className='flex items-center gap-1'>
                    <input
                        type='checkbox'
                        className='checkbox checkbox-warning bg-white'
                        checked={filterRaeumungspositionen}
                        onChange={(e) => setFilterRaeumungspositionen(e.target.checked)}
                    />
                    <RaeumungspositionIcon /> Räumung
                </label>
                <label className='flex items-center gap-1'>
                    <input
                        type='checkbox'
                        className='checkbox checkbox-info bg-white'
                        checked={filterElderPositionen}
                        onChange={(e) => setFilterElderPositionen(e.target.checked)}
                    />
                    <ElderIcon /> Älteste
                </label>
                <label className='flex items-center gap-1'>
                    <input
                        type='checkbox'
                        className='checkbox checkbox-primary bg-white'
                        checked={filterAndereSprache}
                        onChange={(e) => setFilterAndereSprache(e.target.checked)}
                    />
                    <LanguagesIcon /> Sprache
                </label>
                <label className='flex items-center gap-1'>
                    <input
                        type='checkbox'
                        className='checkbox checkbox-secondary bg-white'
                        checked={filterGanztagig}
                        onChange={(e) => setFilterGanztagig(e.target.checked)}
                    />
                    <ChairIcon /> Ganztägig
                </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {currentPositions.length > 0 ? (
                    currentPositions.map(position => (
                        <div key={position.positionsId} className="card bg-base-100 shadow-xl rounded-lg overflow-hidden relative">
                            <div className="card-body">
                                <div className="flex justify-between items-center mb-2">
                                    <h2 className="card-title text-xl">{position.position}</h2>
                                    <div className="flex gap-1">
                                        <button className="btn btn-text " onClick={() => handleEditPosition(position)}>
                                            <EditIcon/>
                                        </button>
                                        <button className="btn btn-text" onClick={() => handleCopyPosition(position)}>
                                            <ClipboardIcon/>
                                        </button>
                                        <button className="btn btn-text" onClick={() => position.positionsId && handleDeletePosition(position.positionsId)}>
                                            <TrashIcon/>
                                        </button>
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-2 mt-2">
                                    {position.team && <span className="badge badge-primary">Team: {position.team}</span>}
                                    {position.language && <span className="badge badge-primary">Sprache: {position.language}</span>}
                                    {position.funk && <FunkIcon/>}
                                    {position.raeumungsposition && <RaeumungspositionIcon/>}
                                    {position.elder && <ElderIcon/>}
                                </div>
                                <div className="mt-4">
                                    {position.tags && position.tags
                                        .sort((a, b) => weekdays.indexOf(a.tag) - weekdays.indexOf(b.tag))
                                        .map((tag, tagIndex) => (
                                            <div key={tagIndex} className="mb-4">
                                                <p className="font-semibold text-lg">{tag.tag}</p>
                                                {tag.timeSlots.map((ts, timeSlotIndex) => {
                                                    const timeSlotKey = `${tag.tag}-${timeSlotIndex}`;
                                                    // Hier wird der Zeit-Slot an die Funktion übergeben
                                                    const availableMitarbeiter = getAvailableMitarbeiter(position, tag.tag, assignments, ts);
                                                    const currentAssignment = assignments[position.positionsId as string]?.[timeSlotKey] || 'none';

                                                    return (
                                                        <div key={timeSlotIndex} className="mb-2">
                                                            <p className="text-sm text-gray-500">{ts.von} - {ts.bis}</p>
                                                            <select
                                                                className="select select-bordered w-full"
                                                                value={currentAssignment}
                                                                onChange={(e) => handleAssignmentChange(position.positionsId as string, timeSlotKey, e.target.value)}
                                                            >
                                                                <option value="none">Keine Zuweisung</option>
                                                                {availableMitarbeiter.map(item => (
                                                                    <option
                                                                        key={item.mitarbeiter.mitarbeiterId}
                                                                        value={item.mitarbeiter.mitarbeiterId}
                                                                    >
                                                                        {item.mitarbeiter.name}{item.languageMismatch && ' ⚠️ Sprache'}
                                                                    </option>
                                                                ))}
                                                                {currentAssignment !== 'none' && !availableMitarbeiter.find(m => m.mitarbeiter.mitarbeiterId === currentAssignment) && (
                                                                    <option
                                                                        value={currentAssignment}
                                                                        disabled
                                                                    >
                                                                        (Aktuell: {mitarbeiterListe.find(m => m.mitarbeiterId === currentAssignment)?.name})
                                                                    </option>
                                                                )}
                                                            </select>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ))}
                                </div>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="col-span-full text-center py-8">
                        {positionen.length === 0 ? 'Noch keine Positionen vorhanden.' : 'Keine passenden Positionen gefunden.'}
                    </div>
                )}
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

            {isModalOpen && (
                <AddPosition
                    isOpen={isModalOpen}
                    onClose={handleCloseModal}
                    initialPosition={positionToEdit}
                    onPositionAdded={handlePositionAdded}
                    onPositionUpdated={handlePositionUpdated}
                    onPositionDeleted={() => {}}
                />
            )}
        </div>
    );
}