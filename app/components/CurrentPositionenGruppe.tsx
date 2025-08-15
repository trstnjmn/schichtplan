'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Position, MitarbeiterMitZuweisungen } from "@/app/lib/types";
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import {ElderIcon, FunkIcon, RaeumungspositionIcon, TeamHeader} from "@/app/components/Icons";
import Pagination from "@/app/components/Pagination";

const ITEMS_PER_PAGE = 16;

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
}

const CurrentpositionsGruppe: React.FC<PositionenGruppeProps> = ({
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
                                                                 }) => {
    const [mitarbeiterListe, setMitarbeiterListe] = useState<MitarbeiterMitZuweisungen[]>(initialMitarbeiterListe);
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedPositionIds, setSelectedPositionIds] = useState<Set<string>>(new Set());
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [_forceRerender, setForceRerender] = useState(0);

    const checkCurrentTime = useCallback(() => {
        setForceRerender(prev => prev + 1);
    }, []);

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
        const interval = setInterval(checkCurrentTime, 5 * 60 * 1000);
        return () => clearInterval(interval);
    }, [checkCurrentTime]);

    useEffect(() => {
        setCurrentPage(1);
    }, [teamFilterPositionen, searchTerm, type, initialPositionenListe, filterFunk, filterRaeumungsposition, filterElder]);

    // --- Filtering Logic ---
    const gefiltertePositionenNachTeam = initialPositionenListe.filter(position =>
        !teamFilterPositionen || position.team === teamFilterPositionen
    );

    const gefiltertePositionenNachSuche = gefiltertePositionenNachTeam.filter(position =>
        !searchTerm ||
        position.position.toLowerCase().includes(searchTerm.toLowerCase()) ||
        position.schicht.toLowerCase().includes(searchTerm.toLowerCase()) ||
        position.von.toLowerCase().includes(searchTerm.toLowerCase()) ||
        position.bis.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Filter für Funk, Räumungsposition und Elder
    const gefiltertePositionenNachEigenschaften = gefiltertePositionenNachSuche.filter(position => {
        const funkMatch = filterFunk ? position.funk : true;
        const raeumungMatch = filterRaeumungsposition ? position.raeumungsposition : true;
        const elderMatch = filterElder ? position.elder : true;
        return funkMatch && raeumungMatch && elderMatch;
    });

    // NEUER ZEIT-FILTER: Nur Positionen anzeigen, die aktuell aktiv sind
    const jetzt = new Date();
    const aktuelleStunde = jetzt.getHours().toString().padStart(2, '0');
    const aktuelleMinute = jetzt.getMinutes().toString().padStart(2, '0');
    const aktuelleUhrzeitInMinuten = parseInt(aktuelleStunde, 10) * 60 + parseInt(aktuelleMinute, 10);
    const wochentagHeute = jetzt.toLocaleString('de-DE', { weekday: 'long' });

    const gefilterteNachZeit = gefiltertePositionenNachEigenschaften.filter(position => {
        // Überprüft, ob der `schicht`-String den heutigen Wochentag enthält
        const wochentagMatch = position.schicht.toLowerCase().includes(wochentagHeute.toLowerCase());

        if (!wochentagMatch) {
            return false;
        }

        const [stundeVon, minuteVon] = position.von.split(':').map(Number);
        const [stundeBis, minuteBis] = position.bis.split(':').map(Number);

        const vonUhrzeitInMinuten = stundeVon * 60 + minuteVon;
        const bisUhrzeitInMinuten = stundeBis * 60 + minuteBis; // <--- Hier war der Fehler

        // Berücksichtigt über Mitternacht gehende Schichten
        if (vonUhrzeitInMinuten > bisUhrzeitInMinuten) {
            return (aktuelleUhrzeitInMinuten >= vonUhrzeitInMinuten) || (aktuelleUhrzeitInMinuten <= bisUhrzeitInMinuten);
        } else {
            return (aktuelleUhrzeitInMinuten >= vonUhrzeitInMinuten) && (aktuelleUhrzeitInMinuten <= bisUhrzeitInMinuten);
        }
    });

    const unzugewiesenePositionen = gefilterteNachZeit.filter(position => {
        return !mitarbeiterListe.some(mitarbeiter => {
            const zuweisungsFelder = [
                'freitagZuweisung1', 'freitagZuweisung2', 'freitagZuweisung3',
                'samstagZuweisung1', 'samstagZuweisung2', 'samstagZuweisung3',
                'sonntagZuweisung1', 'sonntagZuweisung2', 'sonntagZuweisung3',
            ];
            for (const feld of zuweisungsFelder) {
                const zuweisung = mitarbeiter[feld] as Position | null;
                if (zuweisung && zuweisung.positionsId === position.positionsId) {
                    return true;
                }
            }
            return false;
        });
    });

    const zugewiesenePositionen = gefilterteNachZeit.filter(position => !unzugewiesenePositionen.includes(position));

    let positionenToShow: Position[];
    if (type === 'unassigned') {
        positionenToShow = unzugewiesenePositionen;
    } else if (type === 'assigned') {
        positionenToShow = zugewiesenePositionen;
    } else {
        positionenToShow = gefilterteNachZeit;
    }

    // --- Grouping and Sorting Logic ---
    const positionenGruppiert = positionenToShow.reduce((acc, position) => {
        acc[position.position] = acc[position.position] || [];
        acc[position.position].push(position);
        return acc;
    }, {} as Record<string, Position[]>);

    const sortiertePositionenGruppen = Object.entries(positionenGruppiert)
        .sort(([posA], [posB]) => posA.localeCompare(posB))
        .map(([positionName, positionen]) => ({
            positionName,
            positionen: [...positionen].sort((a, b) => {
                const schichtVergleich = a.schicht.localeCompare(b.schicht);
                if (schichtVergleich !== 0) {
                    return schichtVergleich;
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

        const selectedPositions: Position[] = [];
        sortiertePositionenGruppen.forEach(group => {
            group.positionen.forEach(pos => {
                if (pos.positionsId && selectedPositionIds.has(pos.positionsId)) {
                    selectedPositions.push(pos);
                }
            });
        });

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
                                        Zur zeit aktive Positionen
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
                                            {gruppe.positionen[0]?.team && <TeamHeader teamHeader={gruppe.positionen[0].team}/>}
                                            {gruppe.positionen[0]?.funk && <FunkIcon/>}
                                            {gruppe.positionen[0]?.raeumungsposition && <RaeumungspositionIcon/>}
                                            {gruppe.positionen[0]?.elder && <ElderIcon/>}
                                        </div>
                                    </div>

                                    <div className='flex flex-wrap gap-4'>
                                        {gruppe.positionen.map((position) => {
                                            const zugewiesenAnName = mitarbeiterListe.find(mitarbeiter => {
                                                const zuweisungsFelder = [
                                                    'freitagZuweisung1', 'freitagZuweisung2', 'freitagZuweisung3',
                                                    'samstagZuweisung1', 'samstagZuweisung2', 'samstagZuweisung3',
                                                    'sonntagZuweisung1', 'sonntagZuweisung2', 'sonntagZuweisung3',
                                                ];
                                                for (const feld of zuweisungsFelder) {
                                                    const zuweisung = mitarbeiter[feld] as Position | null;
                                                    if (zuweisung && zuweisung.positionsId === position.positionsId) {
                                                        return true;
                                                    }
                                                }
                                                return false;
                                            })?.name;

                                            // NEUE Hervorhebung
                                            const isCurrent = gefilterteNachZeit.some(p => p.positionsId === position.positionsId);
                                            const cardClasses = `border p-2 rounded-lg shadow-sm bg-base-100 min-w-[160px] ${isCurrent ? 'bg-green-100 border-green-500' : ''}`;


                                            return (
                                                <div key={position.positionsId} className={cardClasses}>
                                                    <p className='font-semibold'>{position.schicht}</p>
                                                    <p>{position.von} - {position.bis}</p>
                                                    {isCurrent && <span className="badge badge-success badge-sm">Aktuell aktiv</span>}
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

export default CurrentpositionsGruppe;