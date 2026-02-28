import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { Mitarbeiter, Position, TimeSlot, AssignmentDetails, Teams } from "@/app/lib/types"; // Import Teams
import {ElderIcon, FunkIcon, RaeumungspositionIcon} from "@/app/components/Icons";
import { CardHeader } from "@/app/components/CardHeader";
import {HeartIcon, HeartIconOutline} from "@/app/components/Icons";
import RichTextContent from "@/app/components/RichTextContent";

const weekdays = [ 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag', 'Montag' ];

interface MitarbeiterCardUebersichtProps {
    mitarbeiter: Mitarbeiter;
    positionenListe: Position[];
    isFavorite: boolean;
    onToggleFavorite: (mitarbeiterId: string) => void;
    teams: Teams[];
}

const MitarbeiterCardUebersicht: React.FC<MitarbeiterCardUebersichtProps> = ({
                                                                                 mitarbeiter,
                                                                                 positionenListe,
                                                                                 isFavorite,
                                                                                 onToggleFavorite,
                                                                                 teams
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

    const getDayName = (date: Date): string => {
        const dayIndex = date.getDay();
        const newIndex = (dayIndex + 5) % 7;
        return weekdays[newIndex];
    };

    const employeeTeam = teams.find(t => t.team === mitarbeiter.team);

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

    const getMinutesUntilNextShift = useCallback(() => {
        const now = new Date();
        let closestShiftTimeInMinutes: number | null = null;
        let foundNextShift = false;
        let nextPositionName: string | null = null;

        collectedZuweisungen.forEach(zuweisung => {
            const dayIndex = weekdays.indexOf(zuweisung.tag);
            const todayIndex = weekdays.indexOf(getDayName(now));

            let daysUntilShift = dayIndex - todayIndex;
            if (daysUntilShift < 0) {
                daysUntilShift += 7;
            }

            if (daysUntilShift === 0) {
                const [shiftVonHours, shiftVonMinutes] = zuweisung.timeSlot.von.split(':').map(Number);
                const shiftStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), shiftVonHours, shiftVonMinutes);
                const timeUntilShift = shiftStart.getTime() - now.getTime();
                const minutesUntilShift = Math.floor(timeUntilShift / (1000 * 60));

                if (minutesUntilShift > 0) {
                    if (closestShiftTimeInMinutes === null || minutesUntilShift < closestShiftTimeInMinutes) {
                        closestShiftTimeInMinutes = minutesUntilShift;
                        nextPositionName = zuweisung.position.position;
                        foundNextShift = true;
                    }
                }
            } else if (daysUntilShift > 0) {
                const [shiftVonHours, shiftVonMinutes] = zuweisung.timeSlot.von.split(':').map(Number);
                const shiftStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysUntilShift, shiftVonHours, shiftVonMinutes);
                const timeUntilShift = shiftStart.getTime() - now.getTime();
                const minutesUntilShift = Math.floor(timeUntilShift / (1000 * 60));

                if (closestShiftTimeInMinutes === null || minutesUntilShift < closestShiftTimeInMinutes) {
                    closestShiftTimeInMinutes = minutesUntilShift;
                    nextPositionName = zuweisung.position.position;
                    foundNextShift = true;
                }
            }
        });
        return { minutes: closestShiftTimeInMinutes, found: foundNextShift, positionName: nextPositionName };
    }, [collectedZuweisungen]);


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
        if (text.includes('<')) {
            // If the text contains HTML tags, use RichTextContent
            return <RichTextContent content={text} />;
        }
        // For plain text, preserve existing behavior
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
        const currentDayName = getDayName(time);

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

    const nextShiftData = getMinutesUntilNextShift();
    const minutesUntilNextShift = nextShiftData.minutes;
    const foundNextShift = nextShiftData.found;
    const nextPositionName = nextShiftData.positionName;

    const currentActiveShift = useMemo(() => {
        return collectedZuweisungen.find(zuweisung => isCurrentTimeSlotActive(zuweisung, currentTime));
    }, [collectedZuweisungen, currentTime, isCurrentTimeSlotActive]);

    return (
        <div className='card w-full shadow-xl bg-base-100 p-4'>
            <div className='card-header p-0'>
                <div className='card-title'>
                    <div className='flex justify-between mb-2'>
                        <h2 className='card-title'>{mitarbeiter.name}</h2>   
                        <div className='card-actions flex justify-end'>
                            <button
                                onClick={handleFavoriteClick}
                                className='btn btn-circle h-8 w-8'
                                aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                            >
                                {isFavorite ? <HeartIcon/> : <HeartIconOutline/>}
                            </button>
                        </div>
                    </div>
                    <div className='flex justify-between mb-2'>
                        <span>Team: {mitarbeiter.team}</span>
                        <div className='flex gap-2 items-center'>
                            {mitarbeiter.raeumungsposition && <RaeumungspositionIcon/>}
                            {mitarbeiter.funk && <FunkIcon/>}
                            {mitarbeiter.elder && <ElderIcon/>}
                        </div>
                    </div>
                    <div className="w-full h-1 rounded-lg mb-4" style={{ backgroundColor:  employeeTeam?.color || '#000000' }}></div>
                </div>
            </div>
            <div className='card-body p-0'>
                {isFavorite && currentActiveShift && (
                    <div className='alert alert-success text-xl mb-4' role="alert">
                        Deine aktuelle Schicht <span
                        className='font-bold'>{currentActiveShift.position.position}</span> ist jetzt von <span
                        className='font-bold'>{currentActiveShift.timeSlot.von} - {currentActiveShift.timeSlot.bis}</span> Uhr
                    </div>
                )}
                {isFavorite && foundNextShift && minutesUntilNextShift !== null && minutesUntilNextShift <= 60 && (
                    <div className='alert alert-soft alert-primary mb-4' role="alert">
                        Deine nächste Schicht <span className='font-bold'>{nextPositionName}</span> beginnt in <span
                        className='font-bold'>{minutesUntilNextShift} Minuten.</span>
                    </div>
                )}

                <div className='grid grid-cols-1 md:grid-cols-2 md:gap-4'>
                {collectedZuweisungen.length > 0 ? (
                    <div className={`flex flex-col ${isFavorite ? 'col-span-1':'col-span-2'}`}>
                        {collectedZuweisungen.map((zuweisung, index) => {
                            const isActive = isCurrentTimeSlotActive(zuweisung, currentTime);

                            return (
                                <div key={index}>
                                    <div
                                        className={`flex flex-wrap bg-base-200 items-center p-2 mb-2 rounded-lg ${isActive ? 'bg-green-200' : 'hover:bg-base-300/10'} ${isFavorite ? ' ' : 'justify-between'}`}
                                        style={{cursor: zuweisung.position?.details ? 'pointer' : 'default'}}
                                        onClick={() => openModal(index)}
                                    >
                                        <span className='font-bold ml-2'>{zuweisung.position?.position}</span>
                                        <span
                                            className='ml-2'>{zuweisung.tag} {zuweisung.timeSlot.von} - {zuweisung.timeSlot.bis}</span>
                                        <span className='flex flex-row gap-1 ml-2'>
                                            {zuweisung.position?.raeumungsposition && <RaeumungspositionIcon/>}
                                            {zuweisung.position?.funk && <FunkIcon/>}
                                            {zuweisung.position?.elder && (<ElderIcon/>)}
                                        </span>
                                        {isFavorite && (
                                            <span className='ml-2'>{zuweisung.position?.wegweiser}</span>
                                        )}
                                    </div>
                                    {openModalIndex === index && (
                                        <div
                                            className='fixed inset-0 bg-base-300/60 flex items-center justify-center z-50 p-4'
                                            onClick={closeModal}
                                        >
                                            <div
                                                className='modal-content'
                                                onClick={(e) => e.stopPropagation()}
                                                ref={modalRef}
                                            >
                                                <div className='modal-header'>
                                                    <h1 className='modal-title'>
                                                        <span>{zuweisung.position?.position}</span><span
                                                        className='ml-4 font-light text-base'>{zuweisung.tag} {zuweisung.timeSlot.von} - {zuweisung.timeSlot.bis} Uhr</span>
                                                    </h1>
                                                    <button type="button"
                                                            className="btn btn-text btn-circle btn-sm absolute end-3 top-3"
                                                            aria-label="Close" data-overlay="#slide-up-animated-modal"
                                                            onClick={closeModal}>
                                                        <span className="icon-[tabler--x] size-4"></span>
                                                    </button>
                                                </div>
                                                <div
                                                    className='modal-body flex flex-col gap-2'>
                                                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                                                        <div className='flex flex-col justify-start gap-2'>
                                                            {zuweisung.position?.position && (
                                                                <p><span className='font-bold'>Position: </span>{zuweisung.position.position}</p>
                                                            )}
                                                            {zuweisung.timeSlot.von && (
                                                                <p><span className='font-bold'>Zeit: </span>{zuweisung.timeSlot.von} - {zuweisung.timeSlot.bis} Uhr</p>
                                                            )}
                                                            {zuweisung.position?.raeumungsposition &&
                                                                <p className='flex gap-1'>
                                                                <span
                                                                    className='font-semibold'>Räumungsposition:</span><RaeumungspositionIcon/>
                                                                </p>
                                                            }
                                                            {zuweisung.position?.funk &&
                                                                <p className='flex gap-1'>
                                                                <span
                                                                    className='font-semibold'>Funkposition:</span><FunkIcon/>
                                                                </p>
                                                            }
                                                            {zuweisung.position?.elder &&
                                                                <p className='flex gap-1'>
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
                                                            {zuweisung.position?.team && teams.length > 0 && (
                                                                <div className='hidden md:flex flex-col mt-4'>
                                                                    <p className='font-semibold'>Wichtige Links:</p>
                                                                    <div className="flex flex-col gap-2">
                                                                        {teams.map((team, teamIndex) => (
                                                                            team.links.map((link, linkIndex) => (
                                                                                <a
                                                                                    key={`${teamIndex}-${linkIndex}`}
                                                                                    href={link.link}
                                                                                    target="_blank"
                                                                                    rel="noopener noreferrer"
                                                                                    className="link link-primary"
                                                                                >
                                                                                    {link.title}
                                                                                </a>
                                                                            ))
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div>
                                                            {zuweisung.position?.team && teams.length > 0 && (
                                                                <div className='md:hidden flex flex-col mt-4'>
                                                                    <p className='font-semibold'>Wichtige Links:</p>
                                                                    <div className="flex flex-col gap-2">
                                                                        {teams.map((team, teamIndex) => (
                                                                            team.links.map((link, linkIndex) => (
                                                                                <a
                                                                                    key={`${teamIndex}-${linkIndex}`}
                                                                                    href={link.link}
                                                                                    target="_blank"
                                                                                    rel="noopener noreferrer"
                                                                                    className="link link-primary"
                                                                                >
                                                                                    {link.title}
                                                                                </a>
                                                                            ))
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                    {zuweisung.position?.details && (
                                                        <div className='flex flex-col'>
                                                            <p className='font-semibold'>Hinweis:</p>
                                                            <RichTextContent content={zuweisung.position?.details || ''} />
                                                        </div>
                                                    )}

                                                </div>
                                                <div className='p-4 flex justify-end gap-2 shrink-0'>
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
                <div>
                    {isFavorite && employeeTeam && employeeTeam.links && (
                        <div className='flex flex-col'>
                            <p className='font-semibold'>Wichtige Links:</p>
                            <div className="flex flex-col gap-2">
                                {employeeTeam.links.map((link, linkIndex) => (
                                    <a
                                        key={linkIndex}
                                        href={link.link}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="link link-primary"
                                    >
                                        {link.title}
                                    </a>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
                </div>

            </div>
        </div>
    );
};

export default MitarbeiterCardUebersicht;