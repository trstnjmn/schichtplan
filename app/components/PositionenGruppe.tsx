'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {Position, Mitarbeiter, Teams} from "@/app/lib/types";
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import { ElderIcon, FunkIcon, RaeumungspositionIcon, TeamHeader } from "@/app/components/Icons";
import Pagination from "@/app/components/Pagination";
import getTeams from "@/app/lib/getTeams";

const ITEMS_PER_PAGE = 16;
const weekdays = [ 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag', 'Montag', ];

interface PositionenGruppeProps {
    mitarbeiterListe: Mitarbeiter[];
    positionenListe: Position[];
    teamFilterPositionen: string;
    searchTerm?: string;
    type: 'unassigned' | 'assigned' | 'all';
    filterFunk?: boolean;
    filterRaeumungsposition?: boolean;
    filterElder?: boolean;
    languageFilter?: string;
    showActiveOnly?: boolean;
}

const PositionenGruppe: React.FC<PositionenGruppeProps> = ({
                                                               mitarbeiterListe: initialMitarbeiterListe,
                                                               positionenListe: initialPositionenListe,
                                                               teamFilterPositionen,
                                                               searchTerm,
                                                               type,
                                                               filterFunk = false,
                                                               filterRaeumungsposition = false,
                                                               filterElder = false,
                                                               languageFilter,
                                                               showActiveOnly = false, // NEU
                                                           }) => {
    const [mitarbeiterListe, setMitarbeiterListe] = useState<Mitarbeiter[]>(initialMitarbeiterListe);
    const [currentPage, setCurrentPage] = useState(1);
    const [currentTime, setCurrentTime] = useState(new Date());
    const [teams, setTeams] = useState<Teams[]>([]);

    useEffect(() => {
        const unsubscribeMitarbeiter = getMitarbeiter((mitarbeiter) => {
            setMitarbeiterListe(mitarbeiter);
        });

        const unsubscribeTeams = getTeams((teams) => {
            setTeams(teams);
        });

        return () => {
            unsubscribeMitarbeiter();
            unsubscribeTeams();
        };
    }, []);

    useEffect(() => {
        const updateTime = () => {
            setCurrentTime(new Date());
        };
        const intervalId = setInterval(updateTime, 60 * 1000);
        return () => clearInterval(intervalId);
    }, []);

    useEffect(() => {
        setCurrentPage(1);
    }, [teamFilterPositionen, searchTerm, type, initialPositionenListe, filterFunk, filterRaeumungsposition, filterElder, languageFilter, showActiveOnly]);

    const getDayName = useCallback((date: Date): string => {
        const dayIndex = date.getDay();
        const adjustedIndex = (dayIndex + 5) % 7;
        return weekdays[adjustedIndex];
    }, []);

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

    const flattenedPositions = useMemo(() => {
        const gefiltertePositionen = initialPositionenListe.filter(position => {
            const teamMatch = !teamFilterPositionen || position.team === teamFilterPositionen;
            const funkMatch = !filterFunk || position.funk;
            const raeumungMatch = !filterRaeumungsposition || position.raeumungsposition;
            const elderMatch = !filterElder || position.elder;

            const searchMatch = !searchTerm ||
                (position.position && position.position.toLowerCase().includes(searchTerm.toLowerCase())) ||
                (position.details && position.details.toLowerCase().includes(searchTerm.toLowerCase()));
            const languageMatch = !languageFilter ||
                (position.language && position.language.toLowerCase() === languageFilter.toLowerCase());

            return teamMatch && funkMatch && raeumungMatch && elderMatch && searchMatch && languageMatch;
        });

        const flatPositions: (Position & { tag: string; timeSlotKey: string; von: string; bis: string })[] = [];
        gefiltertePositionen.forEach(position => {
            if (position.tags) {
                position.tags.forEach(tagWithTimeSlots => {
                    tagWithTimeSlots.timeSlots.forEach((timeSlot, index) => {
                        const timeSlotKey = `${tagWithTimeSlots.tag}-${index}`;
                        flatPositions.push({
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
        return flatPositions;
    }, [initialPositionenListe, teamFilterPositionen, filterFunk, filterRaeumungsposition, filterElder, searchTerm, languageFilter]);

    const isCurrentTimeSlotActive = useCallback((position: (Position & { tag: string; timeSlotKey: string; von: string; bis: string }), time: Date): boolean => {
        const currentDayName = getDayName(time);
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
        const roundedCurrentMinutes = Math.floor(currentTotalMinutes / 5) * 5;
        return roundedCurrentMinutes >= shiftStartTotalMinutes && roundedCurrentMinutes < shiftEndTotalMinutes;
    }, [getDayName]);

    const positionenToShow = useMemo(() => {
        let filtered = flattenedPositions;

        if (showActiveOnly) { // NEUE FILTERLOGIK
            filtered = filtered.filter(pos => isCurrentTimeSlotActive(pos, currentTime));
        }

        if (type === 'unassigned') {
            return filtered.filter(pos => {
                const assignmentDetails = pos.assignments?.[pos.timeSlotKey];
                return !assignmentDetails || !assignmentDetails.mitarbeiterId;
            });
        } else if (type === 'assigned') {
            return filtered.filter(pos => {
                const assignmentDetails = pos.assignments?.[pos.timeSlotKey];
                return !!assignmentDetails && !!assignmentDetails.mitarbeiterId;
            });
        }

        return filtered;
    }, [type, flattenedPositions, showActiveOnly, currentTime, isCurrentTimeSlotActive]);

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
                    const dayA = weekdays.indexOf(a.tag);
                    const dayB = weekdays.indexOf(b.tag);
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

    const visiblePositionIds = new Set<string>();
    currentItems.forEach(group => {
        group.positionen.forEach(pos => {
            if (pos.positionsId) {
                visiblePositionIds.add(pos.positionsId);
            }
        });
    });

    return (
        <>
            <div className='overflow-x-auto w-full'>
                <table className='table-striped table'>
                    <thead>
                    <tr className='card-title'>
                    </tr>
                    </thead>
                    <tbody>
                    {currentItems.length > 0 ? (
                        currentItems.map((gruppe) => (
                            <tr key={gruppe.positionName}>
                                <td>
                                    <div className='flex flex-col md:flex-row md:items-center md:justify-between mb-2'>
                                        <div className='flex items-center gap-4 mt-6'>
                                            <p className="text-2xl font-bold">{gruppe.positionName}</p>
                                            <div className='text-2xl font-bold'>
                                                {gruppe.positionen[0]?.team &&
                                                    <TeamHeader teamHeader={gruppe.positionen[0].team}/>}
                                            </div>
                                            {gruppe.positionen[0]?.funk && <FunkIcon />}
                                            {gruppe.positionen[0]?.raeumungsposition && <RaeumungspositionIcon />}
                                            {gruppe.positionen[0]?.elder && <ElderIcon />}
                                        </div>

                                        {type === 'all' && (
                                            <div className='badge badge-warning'>
                                                {
                                                    gruppe.positionen.filter(p => {
                                                        const assignmentDetails = p.assignments?.[p.timeSlotKey];
                                                        return !assignmentDetails || !assignmentDetails.mitarbeiterId;
                                                    }).length
                                                } offen
                                            </div>
                                        )}
                                    </div>
                                    <div
                                        className="w-full h-1 rounded-lg mb-4"
                                        style={{ backgroundColor: teams.find(t => t.team === gruppe.positionen[0]?.team)?.color || "#000000"}}
                                    ></div>
                                    <div className='flex flex-wrap gap-4'>
                                        {gruppe.positionen.map((position) => {
                                            const zugewiesenAnName = assignedPositionsMap[`${position.positionsId}-${position.timeSlotKey}`];
                                            const isActive = isCurrentTimeSlotActive(position, currentTime);
                                            const cardClassName = `card border p-2  shadow-sm bg-base-100 min-w-[160px] ${isActive ? 'bg-green-200' : ''}`;
                                            return (
                                                <div key={position.positionsId + position.timeSlotKey}
                                                     className={cardClassName}>
                                                    <p className='font-semibold'>{position.tag}</p>
                                                    <p>{position.von} - {position.bis}</p>
                                                    <p>{zugewiesenAnName ||
                                                        <span className='badge badge-outline badge-error'>Nicht zugewiesen</span>}</p>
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
        </>
    );
};

export default PositionenGruppe;
