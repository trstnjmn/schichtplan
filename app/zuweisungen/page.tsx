'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { doc, writeBatch, deleteDoc, updateDoc } from 'firebase/firestore';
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
    EditIcon,
    TrashIcon, ClipboardIcon
} from "@/app/components/Icons";
import getAppSettings from "@/app/lib/getAppSettings";
import LanguageFilter from "@/app/components/LanguageFilter";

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
    const [currentPage, setCurrentPage] = useState(1);
    const [languageFilter, setLanguageFilter] = useState<string>('');

    useEffect(() => {
        getAppSettings((settings) => {
            if (settings) {
                // We don't need availableLanguages state here anymore, as LanguageFilter handles it internally
            }
        });
        const savedLanguageFilter = sessionStorage.getItem('selectedLanguage');
        if (savedLanguageFilter) {
            setLanguageFilter(savedLanguageFilter);
        }
    }, []);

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

    const filteredPositionen = useMemo(() => {
        const searchTerm = filter.toLowerCase();
        return positionen.filter(pos => {
            const textMatch = pos.position?.toLowerCase().includes(searchTerm) || false;
            const teamMatch = !teamFilterPositionen || teamFilterPositionen === 'all' || (pos.team && pos.team === teamFilterPositionen);
            const funkMatch = filterFunkPositionen ? pos.funk : true;
            const raeumungMatch = filterRaeumungspositionen ? pos.raeumungsposition : true;
            const elderMatch = filterElderPositionen ? pos.elder : true;
            const languageMatch = !languageFilter || (pos.language === languageFilter);

            return textMatch && teamMatch && funkMatch && raeumungMatch && elderMatch && languageMatch;
        }).sort((a, b) => (a.position || '').localeCompare(b.position || ''));
    }, [positionen, filter, teamFilterPositionen, filterFunkPositionen, filterRaeumungspositionen, filterElderPositionen, languageFilter]);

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
    }, [filter, teamFilterPositionen, filterFunkPositionen, filterRaeumungspositionen, filterElderPositionen, languageFilter]);

    const getAvailableMitarbeiter = useCallback((
        position: Position,
        currentDay: string,
        currentAssignments: Record<string, Record<string, string>>,
        positionTimeSlot: { von: string; bis: string }
    ): { mitarbeiter: Mitarbeiter, languageMismatch: boolean, assignedShiftsCount: number }[] => {

        const filtered = mitarbeiterListe.filter(mitarbeiter => {
            const matchesCriteria =
                (!position.team || mitarbeiter.team === position.team) &&
                (!position.funk || mitarbeiter.funk) &&
                (!position.raeumungsposition || mitarbeiter.raeumungsposition) &&
                (!position.elder || mitarbeiter.elder);

            const mitarbeiterAvailabilityForDay = mitarbeiter.verfuegbareSchichten?.find(
                verfuegbarkeit => verfuegbarkeit.tag === currentDay
            );

            const isTimeSlotAvailable = mitarbeiterAvailabilityForDay?.timeSlots?.some(
                mitarbeiterTimeSlot => {
                    const positionStartMinutes = parseInt(positionTimeSlot.von.split(':')[0]) * 60 + parseInt(positionTimeSlot.von.split(':')[1]);
                    const positionEndMinutes = parseInt(positionTimeSlot.bis.split(':')[0]) * 60 + parseInt(positionTimeSlot.bis.split(':')[1]);
                    const mitarbeiterStartMinutes = parseInt(mitarbeiterTimeSlot.von.split(':')[0]) * 60 + parseInt(mitarbeiterTimeSlot.von.split(':')[1]);
                    const mitarbeiterEndMinutes = parseInt(mitarbeiterTimeSlot.bis.split(':')[0]) * 60 + parseInt(mitarbeiterTimeSlot.bis.split(':')[1]);

                    return positionStartMinutes >= mitarbeiterStartMinutes && positionEndMinutes <= mitarbeiterEndMinutes;
                }
            );

            let isAssignedToOverlappingSlot = false;
            positionen.forEach(p => {
                if (p.positionsId !== position.positionsId && p.assignments) {
                    Object.entries(p.assignments).forEach(([otherTimeSlotKey, assignedMitarbeiterId]) => {
                        if (assignedMitarbeiterId === mitarbeiter.mitarbeiterId && otherTimeSlotKey.startsWith(currentDay)) {
                            const otherAssignedPosition = positionen.find(p_ => p_.positionsId === p.positionsId);
                            const otherAssignedTimeSlot = otherAssignedPosition?.tags?.find(t => t.tag === currentDay)?.timeSlots?.[parseInt(otherTimeSlotKey.split('-')[1])];

                            if (otherAssignedTimeSlot) {
                                const positionStartMinutes = parseInt(positionTimeSlot.von.split(':')[0]) * 60 + parseInt(positionTimeSlot.von.split(':')[1]);
                                const positionEndMinutes = parseInt(positionTimeSlot.bis.split(':')[0]) * 60 + parseInt(positionTimeSlot.bis.split(':')[1]);
                                const otherAssignedStartMinutes = parseInt(otherAssignedTimeSlot.von.split(':')[0]) * 60 + parseInt(otherAssignedTimeSlot.von.split(':')[1]);
                                const otherAssignedEndMinutes = parseInt(otherAssignedTimeSlot.bis.split(':')[0]) * 60 + parseInt(otherAssignedTimeSlot.bis.split(':')[1]);

                                const overlaps = otherAssignedEndMinutes > positionStartMinutes && otherAssignedStartMinutes < positionEndMinutes;
                                if (overlaps) {
                                    isAssignedToOverlappingSlot = true;
                                }
                            }
                        }
                    });
                }
            });


            return matchesCriteria && isTimeSlotAvailable && !isAssignedToOverlappingSlot;
        });

        return filtered.map(mitarbeiter => {
            const languageMismatch = position.language && !mitarbeiter.languages?.includes(position.language);
            let assignedShiftsCount = 0;
            positionen.forEach(pos_ => {
                if (pos_.assignments) {
                    Object.entries(pos_.assignments).forEach(([timeSlotKey_, assignedMitarbeiterId_]) => {
                        if (assignedMitarbeiterId_ === mitarbeiter.mitarbeiterId && timeSlotKey_.startsWith(currentDay)) {
                            assignedShiftsCount++;
                        }
                    });
                }
            });
            return { mitarbeiter, languageMismatch: !!languageMismatch, assignedShiftsCount };
        });
    }, [mitarbeiterListe, positionen]);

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

    const handleClearPositionAssignments = async (positionsId: string) => {
        const confirmClear = window.confirm('Möchten Sie wirklich alle Zuweisungen für diese Position löschen?');
        if (!confirmClear) return;

        try {
            const positionDocRef = doc(db, 'position', positionsId);
            await updateDoc(positionDocRef, { assignments: {} });

            setAssignments(prev => {
                const newState = { ...prev };
                if (newState[positionsId]) {
                    newState[positionsId] = {};
                }
                return newState;
            });
            console.log(`Alle Zuweisungen für Position ${positionsId} erfolgreich gelöscht.`);
        } catch (error) {
            console.error('Fehler beim Löschen der Zuweisungen für die Position:', error);
            window.alert('Fehler beim Löschen der Zuweisungen für die Position.');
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

    const handleEditPosition = (position: Position) => {
        setPositionToEdit(position);
        setIsModalOpen(true);
    };

    const handleCopyPosition = (position: Position) => {
        const copiedPosition = { ...position, positionsId: undefined };
        setPositionToEdit(copiedPosition);
        setIsModalOpen(true);
    };

    const handleDeletePosition = async (positionToDelete: Position) => {
        const confirmDelete = window.confirm(`Möchten Sie die Position "${positionToDelete.position}" wirklich löschen?`);
        if (confirmDelete && positionToDelete.positionsId) {
            try {
                const positionDocRef = doc(db, 'position', positionToDelete.positionsId);
                await deleteDoc(positionDocRef);
                setPositionen(prev => prev.filter(p => p.positionsId !== positionToDelete.positionsId));
                setAssignments(prev => {
                    const newState = { ...prev };
                    delete newState[positionToDelete.positionsId as string];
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
        setIsModalOpen(false);
    };

    const handlePositionAdded = () => {
        getPositions(fetchedPositions => {
            setPositionen(fetchedPositions);
            setLoading(false);
        });
        setIsModalOpen(false);
    };

    if (loading) {
        return <div className="flex justify-center items-center h-screen"><span className="loading loading-spinner loading-lg"></span></div>;
    }

    return (
        <div className="p-4 bg-base-200 min-h-screen">
            <h1 className="text-3xl font-bold mb-6">Mitarbeiter zu Positionen zuweisen</h1>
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
                <LanguageFilter
                    filterValue={languageFilter}
                    onChange={setLanguageFilter}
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
                    <FunkIcon/> Funk
                </label>
                <label className='flex items-center gap-1'>
                    <input
                        type='checkbox'
                        className='checkbox checkbox-warning bg-white'
                        checked={filterRaeumungspositionen}
                        onChange={(e) => setFilterRaeumungspositionen(e.target.checked)}
                    />
                    <RaeumungspositionIcon/> Räumung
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
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {currentPositions.length > 0 ? (
                    currentPositions.map(position => {
                        // Berechnung der unzugewiesenen Schichten
                        const totalTimeSlots = position.tags?.reduce((sum, tag) => sum + (tag.timeSlots?.length || 0), 0) || 0;
                        const assignedTimeSlots = Object.keys(assignments[position.positionsId as string] || {}).length;
                        const unassignedCount = totalTimeSlots - assignedTimeSlots;

                        return (
                            <div key={position.positionsId} className="relative">
                                {/* Removed the indicator div here as per new request */}
                                <div className="card bg-base-100 shadow-xl rounded-lg overflow-hidden">
                                    <div className="card-body">
                                        <div className="flex justify-between items-center mb-2">
                                            <h2 className="card-title">{position.position}</h2>
                                            <div className="flex gap-1">
                                                {unassignedCount > 0 && (
                                                    <div className="badge badge-xl badge-warning"
                                                        title={`${unassignedCount} offene Schichten`}
                                                    >
                                                        {unassignedCount}
                                                    </div>
                                                )}
                                                <button className="btn btn-sm" onClick={() => handleEditPosition(position)}>
                                                    <EditIcon/>
                                                </button>
                                                <button className="btn btn-sm btn-info" onClick={() => handleCopyPosition(position)}>
                                                    <ClipboardIcon/>
                                                </button>
                                                <button className="btn btn-sm btn-error" onClick={() => handleDeletePosition(position)}>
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
                                                                                {item.mitarbeiter.name}{item.assignedShiftsCount > 0 && ` (${item.assignedShiftsCount} Schicht${item.assignedShiftsCount !== 1 ? 'en' : ''})`}{item.languageMismatch && ' ⚠️ Sprache'}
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
                                        {position.positionsId && (
                                            <div className="mt-4 flex justify-end">
                                                <button
                                                    className="btn btn-error btn-sm"
                                                    onClick={() => handleClearPositionAssignments(position.positionsId as string)}
                                                >
                                                    Alle Mitarbeiter für diese Position entfernen
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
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