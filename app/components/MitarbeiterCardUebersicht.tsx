'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { Mitarbeiter, Position, TimeSlot, AssignmentDetails } from "@/app/lib/types";
import {ElderIcon, FunkIcon, RaeumungspositionIcon} from "@/app/components/Icons";
import { CardHeader } from "@/app/components/CardHeader";
import {HeartIcon, HeartIconOutline} from "@/app/components/Icons";

const weekdays = ['Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag', 'Montag'];

interface MitarbeiterCardUebersichtProps {
    mitarbeiter: Mitarbeiter;
    positionenListe: Position[];
    isFavorite: boolean;
    onToggleFavorite: (mitarbeiterId: string) => void;
}

const MitarbeiterCardUebersicht: React.FC<MitarbeiterCardUebersichtProps> = ({
                                                                                 mitarbeiter,
                                                                                 positionenListe,
                                                                                 isFavorite,
                                                                                 onToggleFavorite
                                                                             }) => {
    const [openModalIndex, setOpenModalIndex] = useState<number | null>(null);
    const modalRef = useRef<HTMLDivElement>(null);
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const updateTime = () => {
            setCurrentTime(new Date());
        };

        const intervalId = setInterval(updateTime, 60 * 1000);

        return () => clearInterval(intervalId);
    }, []);


    const collectedZuweisungen = useMemo(() => {
        const zuweisungen: { tag: string; position: Position; timeSlot: TimeSlot; assignmentDetails: AssignmentDetails; timeSlotKey: string }[] = [];

        positionenListe.forEach(pos => {
            if (pos.assignments) {
                Object.entries(pos.assignments).forEach(([timeSlotKey, assignedValue]) => {
                    if (assignedValue && typeof assignedValue === 'object' && 'mitarbeiterId' in assignedValue && assignedValue.mitarbeiterId === mitarbeiter.mitarbeiterId) {
                        const [dayTag, timeSlotIndexStr] = timeSlotKey.split('-');
                        const timeSlotIndex = parseInt(timeSlotIndexStr, 10);

                        const dayDetails = pos.tags?.find(tag => tag.tag === dayTag);
                        if (dayDetails && dayDetails.timeSlots && dayDetails.timeSlots[timeSlotIndex]) {
                            zuweisungen.push({
                                tag: dayTag,
                                position: pos,
                                timeSlot: dayDetails.timeSlots[timeSlotIndex],
                                assignmentDetails: assignedValue,
                                timeSlotKey: timeSlotKey
                            });
                        }
                    }
                });
            }
        });

        zuweisungen.sort((a, b) => {
            const dayIndexA = weekdays.indexOf(a.tag);
            const dayIndexB = weekdays.indexOf(b.tag);
            if (dayIndexA !== dayIndexB) {
                return dayIndexA - dayIndexB;
            }
            const vonA = a.timeSlot.von || '';
            const vonB = b.timeSlot.von || '';
            return vonA.localeCompare(vonB);
        });

        return zuweisungen;
    }, [mitarbeiter.mitarbeiterId, positionenListe]);

    const openModal = (index: number) => {
        setOpenModalIndex(index);
    };

    const closeModal = () => {
        setOpenModalIndex(null);
    };

    useEffect(() => {
        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                closeModal();
            }
        };

        const handleClickOutside = (event: MouseEvent) => {
            if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
                closeModal();
            }
        };

        if (openModalIndex !== null) {
            document.addEventListener('keydown', handleEscape);
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [openModalIndex]);

    const renderDetailsWithLineBreaks = (text: string | undefined) => {
        if (!text) return null;
        return text.split('\n').map((line, index) => (
            <React.Fragment key={index}>
                {line}
                {index < text.split('\n').length - 1 && <br />}
            </React.Fragment>
        ));
    };

    const handleFavoriteClick = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        onToggleFavorite(mitarbeiter.mitarbeiterId!);
    }, [mitarbeiter.mitarbeiterId, onToggleFavorite]);

    const isCurrentTimeSlotActive = useCallback((zuweisung: { tag: string; timeSlot: TimeSlot }, time: Date): boolean => {
        const currentDayIndex = time.getDay();
        const currentDayName = weekdays[currentDayIndex === 0 ? 6 : currentDayIndex - 1];

        if (zuweisung.tag !== currentDayName) {
            return false;
        }

        const currentHours = time.getHours();
        const currentMinutes = time.getMinutes();
        const currentTotalMinutes = currentHours * 60 + currentMinutes;

        const [shiftVonHours, shiftVonMinutes] = zuweisung.timeSlot.von.split(':').map(Number);
        const [shiftBisHours, shiftBisMinutes] = zuweisung.timeSlot.bis.split(':').map(Number);

        const shiftStartTotalMinutes = shiftVonHours * 60 + shiftVonMinutes;
        const shiftEndTotalMinutes = shiftBisHours * 60 + shiftBisMinutes;

        const roundedCurrentMinutes = Math.floor(currentTotalMinutes / 5) * 5;

        return roundedCurrentMinutes >= shiftStartTotalMinutes && roundedCurrentMinutes < shiftEndTotalMinutes;
    }, []);

    return (
            <div className='card w-full bg-base-100 shadow-xl'>
                <div className='card-header'>
                    <div className='card-title'>
                        <CardHeader item={mitarbeiter}/>
                    </div>
                </div>
                <div className='card-body'>
                    {collectedZuweisungen.length > 0 ? (
                        <div className='flex flex-col'>
                            {collectedZuweisungen.map((zuweisung, index) => {
                                const isActive = isCurrentTimeSlotActive(zuweisung, currentTime);
                                const itemClassName = `flex flex-wrap items-center gap-2 ${isActive ? 'bg-green-200' : 'hover:bg-base-300/10'}`;

                                return (
                                    <div key={index}>
                                        <div className='flex justify-between'>
                                        <div
                                            className={itemClassName}
                                            style={{cursor: zuweisung.position?.details ? 'pointer' : 'default'}}
                                            onClick={() => openModal(index)}
                                        >
                                            <strong>{zuweisung.tag}:</strong>
                                            <span>
                                                {zuweisung.position?.position} ({zuweisung.timeSlot.von} - {zuweisung.timeSlot.bis})
                                            </span>
                                            {zuweisung.position?.raeumungsposition && <RaeumungspositionIcon/>}
                                            {zuweisung.position?.funk && <FunkIcon/>}
                                            {zuweisung.position?.elder && (<ElderIcon/>)}
                                        </div>
                                        <div>
                                            Deine nächste Schicht beginnt in soundso Minuten
                                        </div>
                                        </div>
                                        {openModalIndex === index && (
                                            <div
                                                className='fixed inset-0 bg-base-300/60 bg-opacity-50 flex z-50 p-4'
                                                onClick={closeModal}
                                            >
                                                <div
                                                    className='card bg-base-200 rounded-xl shadow-xl w-full m-2 md:m-16 relative'
                                                    onClick={(e) => e.stopPropagation()}
                                                    ref={modalRef}
                                                >
                                                    <div className='card-header flex justify-between'>
                                                        <h5 className='card-title'><span>{zuweisung.position?.position}</span><span className='ml-4 font-light text-base'>{zuweisung.tag} {zuweisung.timeSlot.von} - {zuweisung.timeSlot.bis} Uhr</span> </h5>
                                                        <button
                                                            type='button'
                                                            className='btn btn-text'
                                                            aria-label='Schließen'
                                                            onClick={closeModal}
                                                        >
                                                            <span className='icon-[tabler--x] size-5'></span>
                                                        </button>
                                                    </div>
                                                    <div
                                                        className='px-6 flex flex-col gap-2 overflow-y-auto flex-grow'>
                                                        {zuweisung.position?.raeumungsposition &&
                                                            <p className='flex items-center gap-1'>
                                                                <span
                                                                    className='font-semibold'>Räumungsposition:</span><RaeumungspositionIcon/>
                                                            </p>
                                                        }
                                                        {zuweisung.position?.funk &&
                                                            <p className='flex items-center gap-1'>
                                                                <span
                                                                    className='font-semibold'>Funkposition:</span><FunkIcon/>
                                                            </p>
                                                        }
                                                        {zuweisung.position?.elder &&
                                                            <p className='flex items-center gap-1'>
                                                                <span
                                                                    className='font-semibold'>Nur Älteste:</span><ElderIcon/>
                                                            </p>
                                                        }
                                                        {zuweisung.position?.wegweiser && (
                                                            <div className='flex flex-col'>
                                                                <p className='font-semibold'>Wegweiser:</p>
                                                                <p>{renderDetailsWithLineBreaks(zuweisung.position?.wegweiser)}</p>
                                                            </div>
                                                        )}
                                                        {zuweisung.position?.details && (
                                                            <div className='flex flex-col'>
                                                                <p className='font-semibold'>Hinweis:</p>
                                                                <p>{renderDetailsWithLineBreaks(zuweisung.position?.details)}</p>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className='p-4 flex justify-end gap-2 flex-shrink-0'>
                                                        <button
                                                            type='button'
                                                            className='btn btn-secondary'
                                                            onClick={closeModal}>
                                                            Schließen
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <p>Keine Schichten zugewiesen.</p>
                    )}
                    <div className='card-actions mt-4 flex justify-end'>
                        <button
                            onClick={handleFavoriteClick}
                            className='btn btn-circle'
                            aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                        >
                            {isFavorite ? <HeartIcon/> : <HeartIconOutline/>}
                        </button>
                    </div>
                </div>
            </div>
    );
};

export default MitarbeiterCardUebersicht;
