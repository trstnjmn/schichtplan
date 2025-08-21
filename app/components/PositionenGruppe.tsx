'use client';

import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { Position, Mitarbeiter, DayWithTimeSlots, AssignmentDetails } from "@/app/lib/types"; // AssignmentDetails importieren
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import { ElderIcon, FunkIcon, RaeumungspositionIcon, TeamHeader } from "@/app/components/Icons";
import Pagination from "@/app/components/Pagination";

const ITEMS_PER_PAGE = 16;
const allDays = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

interface PositionenGruppeProps {
    mitarbeiterListe: Mitarbeiter[];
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
    const [mitarbeiterListe, setMitarbeiterListe] = useState<Mitarbeiter[]>(initialMitarbeiterListe);
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedPositionIds, setSelectedPositionIds] = useState<Set<string>>(new Set());
    const [currentTime, setCurrentTime] = useState(new Date()); // Neuer State für die aktuelle Zeit

    useEffect(() => {
        if (!enableSelection) {
            setSelectedPositionIds(new Set());
        }
    }, [enableSelection]);

    useEffect(() => {
        const unsubscribe = getMitarbeiter((mitarbeiter) => {
            setMitarbeiterListe(mitarbeiter);
        });
        return () => unsubscribe();
    }, []);

    // Effekt zur regelmäßigen Aktualisierung der aktuellen Zeit (alle Minute)
    useEffect(() => {
        const updateTime = () => {
            setCurrentTime(new Date());
        };

        const intervalId = setInterval(updateTime, 60 * 1000); // Aktualisiere jede Minute

        return () => clearInterval(intervalId);
    }, []);

    useEffect(() => {
        setCurrentPage(1);
    }, [teamFilterPositionen, searchTerm, type, initialPositionenListe, filterFunk, filterRaeumungsposition, filterElder, filterWegweiser, filterLanguage]);

    const assignedPositionsMap = useMemo(() => {
        const assigned: { [key: string]: string } = {};
        initialPositionenListe.forEach(position => {
            if (position.assignments) {
                Object.entries(position.assignments).forEach(([timeSlotKey, assignedDetails]) => {
                    if (assignedDetails && typeof assignedDetails === 'object' && 'mitarbeiterId' in assignedDetails && typeof assignedDetails.mitarbeiterId === 'string') {
                        const assignedMitarbeiter = mitarbeiterListe.find(m => m.mitarbeiterId === assignedDetails.mitarbeiterId);
                        if (assignedMitarbeiter) {
                            assigned[`${position.positionsId}-${timeSlotKey}`] = assignedMitarbeiter.name;
                        }
                    }
                });
            }
        });
        return assigned;
    }, [initialPositionenListe, mitarbeiterListe]);

    const gefiltertePositionen = initialPositionenListe.filter(position => {
        const teamMatch = !teamFilterPositionen || position.team === teamFilterPositionen;
        const funkMatch = !filterFunk || position.funk;
        const raeumungMatch = !filterRaeumungsposition || position.raeumungsposition;
        const elderMatch = !filterElder || position.elder;

        const searchMatch = !searchTerm ||
            (position.position && position.position.toLowerCase().includes(searchTerm.toLowerCase())) ||
            (position.details && position.details.toLowerCase().includes(searchTerm.toLowerCase()));

        const wegweiserMatch = !filterWegweiser ||
            (position.wegweiser && position.wegweiser.toLowerCase().includes(filterWegweiser.toLowerCase()));
        const languageMatch = !filterLanguage ||
            (position.language && position.language.toLowerCase() === filterLanguage.toLowerCase());

        return teamMatch && funkMatch && raeumungMatch && elderMatch && searchMatch && wegweiserMatch && languageMatch;
    });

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

    const positionenToShow = useMemo(() => {
        if (type === 'unassigned') {
            return flattenedPositions.filter(pos => {
                const assignmentDetails = pos.assignments?.[pos.timeSlotKey];
                return !assignmentDetails || !assignmentDetails.mitarbeiterId;
            });
        } else if (type === 'assigned') {
            return flattenedPositions.filter(pos => {
                const assignmentDetails = pos.assignments?.[pos.timeSlotKey];
                return !!assignmentDetails && !!assignmentDetails.mitarbeiterId;
            });
        }
        return flattenedPositions;
    }, [type, flattenedPositions]);

    const positionenGruppiert = positionenToShow.reduce((acc, position) => {
        acc[position.position] = acc[position.position] || [];
        acc[position.position].push(position);
        return acc;
    }, {} as Record<string, typeof flattenedPositions>);

    const sortiertePositionenGruppen = useMemo(() => {
        return Object.entries(positionenGruppiert)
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
    }, [positionenGruppiert]);

    const indexOfLastItem = currentPage * ITEMS_PER_PAGE;
    const indexOfFirstItem = indexOfLastItem - ITEMS_PER_PAGE;
    const currentItems = sortiertePositionenGruppen.slice(indexOfFirstItem, indexOfLastItem);

    const paginate = (pageNumber: number) => {
        setCurrentPage(pageNumber);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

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

        const selectedPositions: Position[] = initialPositionenListe.filter(pos =>
            pos.positionsId && selectedPositionIds.has(pos.positionsId)
        );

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

    // NEU: Funktion zur Überprüfung, ob ein Zeitfenster basierend auf der aktuellen Zeit aktiv ist
    const isCurrentTimeSlotActive = useCallback((position: (Position & { tag: string; timeSlotKey: string; von: string; bis: string }), time: Date): boolean => {
        const currentDayIndex = time.getDay(); // 0 (Sonntag) bis 6 (Samstag)
        // Passe den Index an, da allDays mit Montag beginnt (0=Montag, 6=Sonntag)
        const currentDayName = allDays[currentDayIndex === 0 ? 6 : currentDayIndex - 1];

        // Prüfe, ob der Wochentag übereinstimmt
        if (position.tag !== currentDayName) {
            return false;
        }

        const currentHours = time.getHours();
        const currentMinutes = time.getMinutes();
        const currentTotalMinutes = currentHours * 60 + currentMinutes;

        const [shiftVonHours, shiftVonMinutes] = position.von.split(':').map(Number);
        const [shiftBisHours, shiftBisMinutes] = position.bis.split(':').map(Number);

        const shiftStartTotalMinutes = shiftVonHours * 60 + shiftVonMinutes;
        const shiftEndTotalMinutes = shiftBisHours * 60 + shiftBisMinutes;

        // Runde die aktuelle Zeit auf die nächste 5-Minuten-Marke ab, um den aktiven Slot zu bestimmen
        // Da die Schichten von-bis definiert sind, sollte man prüfen, ob die aktuelle Zeit (abgerundet)
        // innerhalb des Intervalls liegt.
        const roundedCurrentMinutes = Math.floor(currentTotalMinutes / 5) * 5;

        // Prüfe, ob die gerundete aktuelle Zeit innerhalb des Zeitfensters liegt
        return roundedCurrentMinutes >= shiftStartTotalMinutes && roundedCurrentMinutes < shiftEndTotalMinutes;
    }, []);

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
                                            <span className='badge badge-outline badge-error'>
                                                {positionenToShow.length} nicht zugewiesen
                                            </span>
                                        )}
                                        </span>
                                )}
                            </th>
                        </tr>
                        </thead>
                        <tbody>
                        {currentItems.length > 0 ? (
                            currentItems.map((gruppe) => (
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
                                            {type === 'all' && (
                                                <span className='badge badge-outline badge-info'>
                                                    {
                                                        gruppe.positionen.filter(p => {
                                                            const assignmentDetails = p.assignments?.[p.timeSlotKey];
                                                            return !assignmentDetails || !assignmentDetails.mitarbeiterId;
                                                        }).length
                                                    } offen
                                                </span>
                                            )}
                                        </div>
                                        <div className='flex flex-wrap gap-4'>
                                            {gruppe.positionen.map((position) => {
                                                const zugewiesenAnName = assignedPositionsMap[`${position.positionsId}-${position.timeSlotKey}`];

                                                // NEU: Aktive Klasse basierend auf der aktuellen Uhrzeit
                                                const isActive = isCurrentTimeSlotActive(position, currentTime);
                                                const cardClassName = `border p-2 rounded-lg shadow-sm bg-base-100 min-w-[160px] ${isActive ? 'bg-green-200' : ''}`;

                                                return (
                                                    <div key={position.positionsId + position.timeSlotKey} className={cardClassName}>
                                                        <p className='font-semibold'>{position.tag}</p>
                                                        <p>{position.von} - {position.bis}</p>
                                                        <p>{zugewiesenAnName || <span className='badge badge-outline badge-error'>Nicht zugewiesen</span>}</p>
                                                        {enableSelection && (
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
                                                                <button onClick={() => onEditClick(position)}
                                                                        className='btn btn-circle btn-text'
                                                                        aria-label='Schicht bearbeiten'
                                                                >
                                                                    <span className="icon-[tabler--pencil] size-5"></span>
                                                                </button>
                                                                <button onClick={() => onCopyClick(position)}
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
                            ))
                        ) : (
                            <tr>
                                <td colSpan={1} className="text-center py-4">
                                    Keine Positionen gefunden, die den Filtern entsprechen.
                                </td>
                            </tr>
                        )}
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
