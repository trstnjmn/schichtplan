// app/ZuweisungsSeite.tsx
'use client';

import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {doc, writeBatch} from 'firebase/firestore';
import {auth, db} from '@/app/lib/firebase';
import {Mitarbeiter, Position} from '@/app/lib/types';
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import getPositions from '@/app/lib/getPositions';
import TeamFilter from "@/app/components/TeamFilter";
import SearchInput from "@/app/components/SearchInput";
import Pagination from "@/app/components/Pagination";
import DayAssignment from "@/app/components/DayAssignment";
import {ElderIcon, FunkIcon, LanguagesIcon, RaeumungspositionIcon} from "@/app/components/Icons";
import {useRouter} from "next/navigation";
import AddPosition from "@/app/components/AddPosition";

const weekdays = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const ITEMS_PER_PAGE = 8;

export default function ZuweisungsSeite() {
    const router = useRouter();
    const [mitarbeiterListe, setMitarbeiterListe] = useState<Mitarbeiter[]>([]);
    const [positionen, setPositionen] = useState<Position[]>([]);
    const [assignments, setAssignments] = useState<Record<string, Record<string, string>>>({});
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [positionToEdit, setPositionToEdit] = useState<Position | null>(null);

    const [filter, setFilter] = useState<string>('');
    const [teamFilter, setTeamFilter] = useState<string>('');
    const [filterFunk, setFilterFunk] = useState(false);
    const [filterRaeumung, setFilterRaeumung] = useState(false);
    const [filterElder, setFilterElder] = useState(false);
    const [filterAndereSprache, setFilterAndereSprache] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [isAlleZuweisungenLoeschenLoading, setIsAlleZuweisungenLoeschenLoading] = useState(false);

    useEffect(() => {
        const unsubscribeAuth = auth.onAuthStateChanged((user) => {
            if (!user) {
                router.push('/login');
            }
        });
        const savedTeamFilter = sessionStorage.getItem('selectedTeam');
        if (savedTeamFilter) {
            setTeamFilter(savedTeamFilter);
        }

        const unsubscribeMitarbeiter = getMitarbeiter(setMitarbeiterListe);
        const unsubscribePositionen = getPositions(fetchedPositions => {
            setPositionen(fetchedPositions);
            const initialAssignments: Record<string, Record<string, string>> = {};
            fetchedPositions.forEach(p => {
                if (p.assignments && typeof p.assignments === 'object') {
                    Object.entries(p.assignments).forEach(([timeSlotKey, mitarbeiterId]) => {
                        if (mitarbeiterId) {
                            if (!initialAssignments[mitarbeiterId as string]) {
                                initialAssignments[mitarbeiterId as string] = {};
                            }
                            initialAssignments[mitarbeiterId as string][timeSlotKey] = p.positionsId as string;
                        }
                    });
                }
            });
            setAssignments(initialAssignments);
            setLoading(false);
        });

        return () => {
            unsubscribeAuth();
            unsubscribeMitarbeiter();
            unsubscribePositionen();
        };
    }, [router]);

    const filteredMitarbeiter = useMemo(() => {
        const searchTerm = filter.toLowerCase();
        return mitarbeiterListe.filter(mitarbeiter => {
            const nameMatch = mitarbeiter.name?.toLowerCase().includes(searchTerm) || false;
            const teamMatch = !teamFilter || teamFilter === 'all' || (mitarbeiter.team && mitarbeiter.team === teamFilter);
            const funkMatch = filterFunk ? mitarbeiter.funk : true;
            const raeumungMatch = filterRaeumung ? mitarbeiter.raeumungsposition : true;
            const elderMatch = filterElder ? mitarbeiter.elder : true;
            const andereSpracheMatch = filterAndereSprache ? mitarbeiter.languages && mitarbeiter.languages.some(lang => lang !== 'Deutsch') : true;

            return nameMatch && teamMatch && funkMatch && raeumungMatch && elderMatch && andereSpracheMatch;
        }).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    }, [mitarbeiterListe, filter, teamFilter, filterFunk, filterRaeumung, filterElder, filterAndereSprache]);

    const totalMitarbeiter = filteredMitarbeiter.length;
    const indexOfLastMitarbeiter = currentPage * ITEMS_PER_PAGE;
    const indexOfFirstMitarbeiter = indexOfLastMitarbeiter - ITEMS_PER_PAGE;
    const currentMitarbeiter = filteredMitarbeiter.slice(indexOfFirstMitarbeiter, indexOfLastMitarbeiter);

    const paginate = (pageNumber: number) => {
        setCurrentPage(pageNumber);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    useEffect(() => {
        setCurrentPage(1);
    }, [filter, teamFilter, filterFunk, filterRaeumung, filterElder, filterAndereSprache]);

    const getAvailablePositionsForMitarbeiter = useCallback((mitarbeiter: Mitarbeiter, day: string) => {
        const availablePositions = positionen.filter(pos => {
            const tagsForDay = pos.tags?.find(t => t.tag === day);
            if (!tagsForDay) return false;

            return (!pos.team || mitarbeiter.team === pos.team) &&
                (!pos.funk || mitarbeiter.funk) &&
                (!pos.raeumungsposition || mitarbeiter.raeumungsposition) &&
                (!pos.elder || mitarbeiter.elder);
        });

        const result: { position: Position; timeSlotKey: string; timeSlot: { von: string; bis: string }; languageMismatch: boolean }[] = [];

        availablePositions.forEach(pos => {
            pos.tags?.find(t => t.tag === day)?.timeSlots.forEach((ts, tsIndex) => {
                const isAssigned = pos.assignments && pos.assignments[`${day}-${tsIndex}`];

                // Korrektur: Nutze !! um den Wert in einen boolean zu konvertieren
                const languageMismatch = !!(pos.language && (!mitarbeiter.languages || !mitarbeiter.languages.includes(pos.language)));

                if (!isAssigned) {
                    result.push({
                        position: pos,
                        timeSlotKey: `${day}-${tsIndex}`,
                        timeSlot: ts,
                        languageMismatch: languageMismatch
                    });
                }
            });
        });

        return result;
    }, [positionen]);

    const handleAssignmentChange = useCallback(async (mitarbeiterId: string, oldTimeSlotKey: string, newPositionTimeSlotId: string) => {
        const batch = writeBatch(db);

        const oldPositionId = oldTimeSlotKey ? assignments[mitarbeiterId]?.[oldTimeSlotKey] : null;

        if (oldPositionId) {
            const oldPositionDocRef = doc(db, 'position', oldPositionId);
            // Korrektur mit Type Assertion für oldAssignments
            const oldAssignments = { ...(positionen.find(p => p.positionsId === oldPositionId)?.assignments || {} as Record<string, string>) };
            delete oldAssignments[oldTimeSlotKey];
            batch.update(oldPositionDocRef, { assignments: oldAssignments });
        }

        const [newPositionId, newDay, newTimeSlotIndex] = newPositionTimeSlotId.split('-');

        let newTimeSlotKey = '';
        if (newPositionId) {
            newTimeSlotKey = `${newDay}-${newTimeSlotIndex}`;
            const newPositionDocRef = doc(db, 'position', newPositionId);
            // Korrektur mit Type Assertion für newAssignments
            const newAssignments = { ...(positionen.find(p => p.positionsId === newPositionId)?.assignments || {} as Record<string, string>) };
            newAssignments[newTimeSlotKey] = mitarbeiterId;
            batch.update(newPositionDocRef, { assignments: newAssignments });
        }

        try {
            await batch.commit();

            setAssignments(prev => {
                const newState = { ...prev };
                if (oldPositionId) {
                    delete newState[mitarbeiterId][oldTimeSlotKey];
                }
                if (newPositionId) {
                    if (!newState[mitarbeiterId]) {
                        // Korrektur: Fügen Sie eine leere Zuweisung mit korrektem Typ hinzu
                        newState[mitarbeiterId] = {} as Record<string, string>;
                    }
                    newState[mitarbeiterId][newTimeSlotKey] = newPositionId;
                }
                return newState;
            });
        } catch (error) {
            console.error('Fehler beim Speichern der Zuweisung:', error);
        }
    }, [assignments, positionen]);

    const handleAlleZuweisungenLoeschen = async () => {
        const confirmDelete = window.confirm('Möchten Sie wirklich alle Zuweisungen löschen? Diese Aktion kann nicht rückgängig gemacht werden.');
        if (!confirmDelete) return;

        setIsAlleZuweisungenLoeschenLoading(true);
        const batch = writeBatch(db);
        positionen.forEach(pos => {
            if (pos.positionsId) {
                const positionRef = doc(db, 'position', pos.positionsId);
                batch.update(positionRef, { assignments: {} });
            }
        });

        try {
            await batch.commit();
            setAssignments({});
        } catch (error) {
            console.error('Fehler beim Löschen aller Zuweisungen:', error);
        } finally {
            setIsAlleZuweisungenLoeschenLoading(false);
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
            <h1 className="text-3xl font-bold mb-6">Positionen zu Mitarbeitern zuweisen</h1>

            <div className='flex flex-wrap gap-4 items-center mb-4'>
                <button
                    className='btn btn-primary'
                    onClick={handleOpenModal}>
                    Neue Position hinzufügen
                </button>
                <SearchInput
                    searchTerm={filter}
                    setSearchTerm={setFilter}
                    placeholder='Mitarbeiter suchen ...'
                />
                <TeamFilter
                    filterValue={teamFilter}
                    onChange={setTeamFilter}
                />
            </div>
            <div className='flex flex-wrap gap-4 items-center mb-4'>
                <label className='flex items-center gap-1'>
                    <input
                        type='checkbox'
                        className='checkbox checkbox-success bg-white'
                        checked={filterFunk}
                        onChange={(e) => setFilterFunk(e.target.checked)}
                    />
                    <FunkIcon /> Funk
                </label>
                <label className='flex items-center gap-1'>
                    <input
                        type='checkbox'
                        className='checkbox checkbox-warning bg-white'
                        checked={filterRaeumung}
                        onChange={(e) => setFilterRaeumung(e.target.checked)}
                    />
                    <RaeumungspositionIcon /> Räumung
                </label>
                <label className='flex items-center gap-1'>
                    <input
                        type='checkbox'
                        className='checkbox checkbox-info bg-white'
                        checked={filterElder}
                        onChange={(e) => setFilterElder(e.target.checked)}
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
                    <LanguagesIcon /> Andere Sprache
                </label>
                <button
                    className={`btn btn-error ${isAlleZuweisungenLoeschenLoading ? 'loading' : ''}`}
                    onClick={handleAlleZuweisungenLoeschen}
                    disabled={isAlleZuweisungenLoeschenLoading}
                >
                    Alle Zuweisungen löschen
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {currentMitarbeiter.length > 0 ? (
                    currentMitarbeiter.map(mitarbeiter => (
                        <div key={mitarbeiter.mitarbeiterId} className="card bg-base-100 shadow-xl rounded-lg relative">
                            <div className="card-body">
                                <h2 className="card-title text-xl">{mitarbeiter.name}</h2>
                                <p className="text-sm text-gray-500">Team: {mitarbeiter.team}</p>
                                <div className="flex flex-wrap gap-2 mt-2">
                                    {mitarbeiter.funk && <span className="badge badge-success text-xs">Funk</span>}
                                    {mitarbeiter.raeumungsposition && <span className="badge badge-warning text-xs">Räumung</span>}
                                    {mitarbeiter.elder && <span className="badge badge-info text-xs">Ältester</span>}
                                    {mitarbeiter.languages && mitarbeiter.languages.length > 0 &&
                                        mitarbeiter.languages.map(lang => (
                                            <span key={lang} className="badge badge-primary text-xs">Sprache: {lang}</span>
                                        ))
                                    }
                                </div>
                                <div className="mt-4">
                                    {mitarbeiter.verfuegbareSchichten
                                        ?.sort((a, b) => weekdays.indexOf(a.tag) - weekdays.indexOf(b.tag))
                                        .map((verfuegbarkeit, dayIndex) => {
                                            const availablePositions = getAvailablePositionsForMitarbeiter(mitarbeiter, verfuegbarkeit.tag);
                                            const currentAssignmentTimeSlotKey = Object.keys(assignments[mitarbeiter.mitarbeiterId as string] || {})
                                                .find(key => key.startsWith(verfuegbarkeit.tag));
                                            const currentAssignedPositionId = currentAssignmentTimeSlotKey ? assignments[mitarbeiter.mitarbeiterId as string][currentAssignmentTimeSlotKey] : null;
                                            const currentAssignedPosition = currentAssignedPositionId ? positionen.find(p => p.positionsId === currentAssignedPositionId) : null;

                                            const currentAssignedTimeSlot = currentAssignedPosition?.tags?.find(t => t.tag === verfuegbarkeit.tag)?.timeSlots[0];
                                            const currentAssignment = currentAssignedPosition && currentAssignedTimeSlot ? {
                                                position: currentAssignedPosition,
                                                timeSlotKey: currentAssignmentTimeSlotKey as string,
                                                text: `${currentAssignedPosition.position} (${currentAssignedTimeSlot.von} - ${currentAssignedTimeSlot.bis})`
                                            } : null;

                                            return (
                                                <DayAssignment
                                                    key={dayIndex}
                                                    mitarbeiter={mitarbeiter}
                                                    day={verfuegbarkeit.tag}
                                                    availablePositions={availablePositions}
                                                    currentAssignment={currentAssignment}
                                                    onChange={(oldTimeSlotKey, newPositionTimeSlotId) =>
                                                        handleAssignmentChange(mitarbeiter.mitarbeiterId as string, oldTimeSlotKey, newPositionTimeSlotId)
                                                    }
                                                />
                                            );
                                        })}
                                </div>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="col-span-full text-center py-8">
                        {mitarbeiterListe.length === 0 ? 'Noch keine Mitarbeiter vorhanden.' : 'Keine passenden Mitarbeiter gefunden.'}
                    </div>
                )}
            </div>

            {totalMitarbeiter > ITEMS_PER_PAGE && (
                <div className='mt-4 flex justify-center'>
                    <Pagination
                        itemsPerPage={ITEMS_PER_PAGE}
                        totalItems={totalMitarbeiter}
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