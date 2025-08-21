// app/components/PositionenGruppe.tsx
'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Position, MitarbeiterMitZuweisungen, DayWithTimeSlots } from "@/app/lib/types";
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import { ElderIcon, FunkIcon, RaeumungspositionIcon, TeamHeader } from "@/app/components/Icons";
import Pagination from "@/app/components/Pagination";

const ITEMS_PER_PAGE = 16;
const allDays = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

interface PositionenGruppeProps {
    mitarbeiterListe: MitarbeiterMitZuweisungen[];
    positionenListe: Position[];
    teamFilterPositionen: string;
    searchTerm?: string;
    type: 'unassigned' | 'assigned' | 'all';
    onEditClick: (position: Position) => void;
    onCopyClick: (position: Position) => void;
    onDeleteClick: (positionId: string) => void;
    onBulkEditClick?: (selectedPositions: Position[]) => void;
    enableSelection?: boolean;
    filterFunk?: boolean;
    filterRaeumungsposition?: boolean;
    filterElder?: boolean;
    filterWegweiser?: string;
    filterLanguage?: string;
}

const PositionenGruppe: React.FC<PositionenGruppeProps> = ({
                                                               mitarbeiterListe: initialMitarbeiterListe,
                                                               positionenListe: initialPositionenListe,
                                                               teamFilterPositionen,
                                                               searchTerm,
                                                               type,
                                                               onEditClick,
                                                               onCopyClick,
                                                               onDeleteClick,
                                                               onBulkEditClick,
                                                               enableSelection = false,
                                                               filterFunk = false,
                                                               filterRaeumungsposition = false,
                                                               filterElder = false,
                                                               filterWegweiser,
                                                               filterLanguage,
                                                           }) => {
    const [mitarbeiterListe, setMitarbeiterListe] = useState<MitarbeiterMitZuweisungen[]>(initialMitarbeiterListe);
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedPositionIds, setSelectedPositionIds] = useState<Set<string>>(new Set());

    useEffect(() => {
        if (!enableSelection) {
            setSelectedPositionIds(new Set());
        }
    }, [enableSelection]);

    useEffect(() => {
        getMitarbeiter((mitarbeiter) => {
            setMitarbeiterListe(mitarbeiter as MitarbeiterMitZuweisungen[]);
        });
    }, []);

    useEffect(() => {
        setCurrentPage(1);
    }, [teamFilterPositionen, searchTerm, type, initialPositionenListe, filterFunk, filterRaeumungsposition, filterElder, filterWegweiser, filterLanguage]);

    const getAssignedPositions = useCallback(() => {
        const assigned: { [key: string]: string } = {};
        mitarbeiterListe.forEach(mitarbeiter => {
            mitarbeiter.zuweisungen?.forEach(zuweisung => {
                const zuweisungId = `${zuweisung.positionsId}-${zuweisung.timeSlotKey}`;
                assigned[zuweisungId] = mitarbeiter.name;
            });
        });
        return assigned;
    }, [mitarbeiterListe]);

    const assignedPositions = getAssignedPositions();

    // --- Filtering Logic ---
    const gefiltertePositionen = initialPositionenListe.filter(position => {
        const teamMatch = !teamFilterPositionen || position.team === teamFilterPositionen;
        const funkMatch = !filterFunk || position.funk;
        const raeumungMatch = !filterRaeumungsposition || position.raeumungsposition;
        const elderMatch = !filterElder || position.elder;
        const searchMatch = !searchTerm ||
            position.position.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (position.details && position.details.toLowerCase().includes(searchTerm.toLowerCase()));

        return teamMatch && funkMatch && raeumungMatch && elderMatch && searchMatch;
    });

    // --- Flattening and Filtering by Time Slots ---
    const flattenedPositions: (Position & { tag: string; timeSlotKey: string; von: string; bis: string })[] = [];
    gefiltertePositionen.forEach(position => {
        if (position.tags) {
            position.tags.forEach(tagWithTimeSlots => {
                tagWithTimeSlots.timeSlots.forEach((timeSlot, index) => {
                    const timeSlotKey = `${tagWithTimeSlots.tag}-${index}`;
                    flattenedPositions.push({
                        ...position,
                        tag: tagWithTimeSlots.tag,
                        timeSlotKey,
                        von: timeSlot.von,
                        bis: timeSlot.bis,
                    });
                });
            });
        }
    });

    const unzugewiesenePositionen = flattenedPositions.filter(pos => !assignedPositions[`${pos.positionsId}-${pos.timeSlotKey}`]);
    const zugewiesenePositionen = flattenedPositions.filter(pos => assignedPositions[`${pos.positionsId}-${pos.timeSlotKey}`]);

    let positionenToShow = flattenedPositions;
    if (type === 'unassigned') {
        positionenToShow = unzugewiesenePositionen;
    } else if (type === 'assigned') {
        positionenToShow = zugewiesenePositionen;
    }

    // --- Grouping and Sorting Logic ---
    const positionenGruppiert = positionenToShow.reduce((acc, position) => {
        acc[position.position] = acc[position.position] || [];
        acc[position.position].push(position);
        return acc;
    }, {} as Record<string, typeof flattenedPositions>);

    const sortiertePositionenGruppen = Object.entries(positionenGruppiert)
        .sort(([posA], [posB]) => posA.localeCompare(posB))
        .map(([positionName, positionen]) => ({
            positionName,
            positionen: [...positionen].sort((a, b) => {
                const dayA = allDays.indexOf(a.tag);
                const dayB = allDays.indexOf(b.tag);
                if (dayA !== dayB) {
                    return dayA - dayB;
                }
                return a.von.localeCompare(b.von);
            }),
        }));

    // --- Pagination Logic ---
    const indexOfLastItem = currentPage * ITEMS_PER_PAGE;
    const indexOfFirstItem = indexOfLastItem - ITEMS_PER_PAGE;
    const currentItems = sortiertePositionenGruppen.slice(indexOfFirstItem, indexOfLastItem);

    const paginate = (pageNumber: number) => {
        setCurrentPage(pageNumber);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // --- Selection and Bulk Edit Logic ---
    const handleSelectPosition = useCallback((positionId: string, isSelected: boolean) => {
        setSelectedPositionIds(prev => {
            const newSet = new Set(prev);
            if (isSelected) {
                newSet.add(positionId);
            } else {
                newSet.delete(positionId);
            }
            return newSet;
        });
    }, []);

    const handleSelectAllVisible = useCallback((selectAll: boolean) => {
        setSelectedPositionIds(prev => {
            const newSet = new Set(prev);
            currentItems.forEach(group => {
                group.positionen.forEach(pos => {
                    if (pos.positionsId) {
                        if (selectAll) {
                            newSet.add(pos.positionsId);
                        } else {
                            newSet.delete(pos.positionsId);
                        }
                    }
                });
            });
            return newSet;
        });
    }, [currentItems]);

    const handleBulkEdit = () => {
        if (!onBulkEditClick || !enableSelection) return;

        const selectedPositions: Position[] = initialPositionenListe.filter(pos => pos.positionsId && selectedPositionIds.has(pos.positionsId));

        if (selectedPositions.length > 0) {
            onBulkEditClick(selectedPositions);
            setSelectedPositionIds(new Set());
        }
    };

    const totalSelectedCount = selectedPositionIds.size;

    const visiblePositionIds = new Set<string>();
    currentItems.forEach(group => {
        group.positionen.forEach(pos => {
            if (pos.positionsId) {
                visiblePositionIds.add(pos.positionsId);
            }
        });
    });

    const allVisibleSelected = Array.from(visiblePositionIds).every(id => selectedPositionIds.has(id));
    const someVisibleSelected = Array.from(visiblePositionIds).some(id => selectedPositionIds.has(id));
    const indeterminateVisible = someVisibleSelected && !allVisibleSelected;

    const checkboxRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (checkboxRef.current) {
            checkboxRef.current.indeterminate = indeterminateVisible;
        }
    }, [indeterminateVisible]);

    return (
        <div>
            {enableSelection && totalSelectedCount > 0 && (
                <div className='flex justify-end p-2'>
                    <button className="btn btn-primary" onClick={handleBulkEdit}>
                        {`Ausgewählte ${totalSelectedCount} Position(en) bearbeiten`}
                    </button>
                </div>
            )}
            <div className='card rounded-lg my-4 border'>
                <div className='overflow-x-auto w-full rounded-lg'>
                    <table className='table-striped table'>
                        <thead>
                        <tr className='bg-base-300/20 card-title rounded-lg'>
                            <th>
                                {enableSelection && (
                                    <label className='flex items-center gap-4'>
                                        <input
                                            type='checkbox'
                                            className='checkbox bg-white'
                                            checked={allVisibleSelected}
                                            onChange={(e) => handleSelectAllVisible(e.target.checked)}
                                            ref={checkboxRef}
                                        />
                                        Positionen
                                    </label>
                                )}
                                {!enableSelection && (
                                    <span className='flex items-center gap-2'>
                                            Positionen
                                        {type === 'unassigned' && (
                                            <span className='badge badge-outline badge-error'>{unzugewiesenePositionen.length} nicht zugewiesen</span>
                                        )}
                                        </span>
                                )}
                            </th>
                        </tr>
                        </thead>
                        <tbody>
                        {currentItems.map((gruppe) => (
                            <tr key={gruppe.positionName}>
                                <td>
                                    <div className='flex flex-col md:flex-row md:items-center md:justify-between mb-2'>
                                        <div className='flex items-center gap-4'>
                                            <p className="text-lg font-bold">{gruppe.positionName}</p>
                                            {gruppe.positionen[0]?.team && <TeamHeader teamHeader={gruppe.positionen[0].team} />}
                                            {gruppe.positionen[0]?.funk && <FunkIcon />}
                                            {gruppe.positionen[0]?.raeumungsposition && <RaeumungspositionIcon />}
                                            {gruppe.positionen[0]?.elder && <ElderIcon />}
                                        </div>
                                    </div>
                                    <div className='flex flex-wrap gap-4'>
                                        {gruppe.positionen.map((position) => {
                                            const zugewiesenAnName = assignedPositions[`${position.positionsId}-${position.timeSlotKey}`];
                                            const originalPosition = initialPositionenListe.find(p => p.positionsId === position.positionsId);

                                            return (
                                                <div key={position.positionsId + position.timeSlotKey} className='border p-2 rounded-lg shadow-sm bg-base-100 min-w-[160px]'>
                                                    <p className='font-semibold'>{position.tag}</p>
                                                    <p>{position.von} - {position.bis}</p>
                                                    <p>{zugewiesenAnName || <span className='badge badge-outline badge-error'>Nicht zugewiesen</span>}</p>
                                                    {enableSelection && originalPosition && (
                                                        <div className='flex flex-wrap gap-2 mt-2'>
                                                            <label className='flex items-center gap-1 label-text'>
                                                                <input
                                                                    type="checkbox"
                                                                    className="checkbox bg-white"
                                                                    checked={position.positionsId ? selectedPositionIds.has(position.positionsId) : false}
                                                                    onChange={(e) => position.positionsId && handleSelectPosition(position.positionsId, e.target.checked)}
                                                                />
                                                                Auswählen
                                                            </label>
                                                            <button onClick={() => onEditClick(originalPosition)}
                                                                    className='btn btn-circle btn-text'
                                                                    aria-label='Schicht bearbeiten'
                                                            >
                                                                <span className="icon-[tabler--pencil] size-5"></span>
                                                            </button>
                                                            <button onClick={() => onCopyClick(originalPosition)}
                                                                    className='btn btn-circle btn-text'
                                                                    aria-label='Schicht kopieren'
                                                            >
                                                                <span className='icon-[tabler--clipboard-data] size-5'></span>
                                                            </button>
                                                            <button
                                                                onClick={() => position.positionsId && onDeleteClick(position.positionsId)}
                                                                className='btn btn-circle btn-text'
                                                                aria-label='Schicht löschen'
                                                            >
                                                                <span className='icon-[tabler--trash] size-5'></span>
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </div>
            {sortiertePositionenGruppen.length > ITEMS_PER_PAGE && (
                <div className='mt-4 flex justify-center'>
                    <Pagination
                        itemsPerPage={ITEMS_PER_PAGE}
                        totalItems={sortiertePositionenGruppen.length}
                        paginate={paginate}
                        currentPage={currentPage}
                    />
                </div>
            )}
        </div>
    );
};

export default PositionenGruppe;