'use client';

import {ExtraSchichtIcon, FunkIcon, RaeumungspositionIcon, TeamHeader, ElderIcon} from "@/app/components/Icons";
import React, {useState, useRef, useEffect} from "react";
// Importiere die benötigten Typen für verfuegbareSchichten
import { DayWithTimeSlots } from "@/app/lib/types";

interface CardHeaderProbs {
    item: {
        position?: string;
        name?: string;
        team: string;
        extraschicht?: boolean;
        raeumungsposition?: boolean;
        funk?: boolean;
        elder?: boolean;
        details?: string;
        // Typ von string zu DayWithTimeSlots[] geändert
        verfuegbareSchichten?: DayWithTimeSlots[];
    };
}

export const CardHeader = ({ item }: CardHeaderProbs) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const modalRef = useRef<HTMLDivElement>(null);

    const handleModalToggle = () => {
        setIsModalOpen(!isModalOpen);
    };

    const closeModal = () => {
        setIsModalOpen(false);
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

        if (isModalOpen) {
            document.addEventListener('keydown', handleEscape);
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isModalOpen]);

    // Hilfsfunktion, um verfuegbareSchichten als lesbaren Text zu rendern
    const renderVerfuegbareSchichten = (schichten?: DayWithTimeSlots[]) => {
        if (!schichten || schichten.length === 0) {
            return <p className='font-medium'>Keine verfügbaren Schichten angegeben.</p>;
        }

        // Sortiere Wochentage, um eine konsistente Reihenfolge zu gewährleisten
        const weekdaysOrder = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
        const sortedSchichten = [...schichten].sort((a, b) =>
            weekdaysOrder.indexOf(a.tag) - weekdaysOrder.indexOf(b.tag)
        );

        return (
            <div className="flex flex-col gap-1">
                {sortedSchichten.map((dayData, index) => (
                    <div key={index}>
                        <strong>{dayData.tag}: </strong>
                        {dayData.ganztagig ? (
                            <span>Ganztägig</span>
                        ) : (
                            dayData.timeSlots.map((ts, tsIndex) => (
                                <span key={tsIndex} className="ml-1">
                                    {ts.von}-{ts.bis}{tsIndex < dayData.timeSlots.length - 1 ? ',' : ''}
                                </span>
                            ))
                        )}
                    </div>
                ))}
            </div>
        );
    };

    return (
        <>
            <div className='relative'>
                <div
                    className='flex flex-col bg-base-300/10 rounded-t-lg py-2 px-4 text-center items-center text-xl font-bold cursor-pointer'
                    onClick={handleModalToggle}
                >
                    <div className='flex flex-row gap-2'>
                        <h2 className="">{item.name || item.position}</h2> {/* Zeigt entweder Name oder Position */}
                        <div className='flex justify-start items-center gap-2'>
                            <TeamHeader teamHeader={item.team}/>
                            {item.raeumungsposition && (
                                <RaeumungspositionIcon/>
                            )}
                            {item.funk && (
                                <FunkIcon/>
                            )}
                            {item.elder && (
                                <ElderIcon/>
                            )}
                        </div>
                    </div>
                </div>

                {/* Modal Dialog */}
                {isModalOpen && (
                    <div
                        className='fixed inset-0 bg-base-300/60 flex items-center justify-center z-50 p-4'
                        onClick={closeModal}
                    >
                        <div
                            className='bg-base-200 rounded-xl shadow-xl w-full m-2 md:m-16 relative flex flex-col max-h-[90vh]'
                            onClick={(e) => e.stopPropagation()}
                            ref={modalRef}
                        >
                            <h1 className='bg-base-300/10 rounded-t-lg p-4 text-xl font-bold'>{item.name || item.position}</h1>
                            <div className='p-4 flex flex-col gap-4 text-base'>
                                {item.details &&
                                    <div className='flex flex-col'>
                                        <p className='font-semibold'>Information:</p>
                                        <p className='font-medium'>{item.details}</p>
                                    </div>
                                }
                                {item.verfuegbareSchichten && item.verfuegbareSchichten.length > 0 &&
                                    <div className='flex flex-col'>
                                        <p className='font-semibold'>Verfügbare Schichten:</p>
                                        {/* Verwende die neue Rendering-Funktion */}
                                        {renderVerfuegbareSchichten(item.verfuegbareSchichten)}
                                    </div>
                                }
                                {item.team && (
                                    <div className='flex items-center gap-2'>
                                        <p><strong className='font-semibold'>Team:</strong></p>
                                        <TeamHeader teamHeader={item.team}/>
                                    </div>
                                )}
                                {item.extraschicht && (
                                    <div className='flex items-center gap-2'>
                                        <p><strong className='font-semibold'>Extraschicht:</strong></p>
                                        <ExtraSchichtIcon/>
                                    </div>
                                )}
                                {item.raeumungsposition && (
                                    <div className='flex items-center gap-2'>
                                        <p><strong className='font-semibold'>Räumungshelfer:</strong></p>
                                        <RaeumungspositionIcon/>
                                    </div>
                                )}
                                {item.funk && (
                                    <div className='flex items-center gap-2'>
                                        <p><strong className='font-semibold'>Funkposition:</strong></p>
                                        <FunkIcon/>
                                    </div>
                                )}
                                {item.elder && (
                                    <div className='flex items-center gap-2'>
                                        <p><strong className='font-semibold'>Ältester:</strong></p>
                                        <ElderIcon/>
                                    </div>
                                )}
                            </div>
                            <div className='p-4 flex justify-end gap-2'>
                                <button
                                    type='button'
                                    className='btn' onClick={closeModal}>
                                    Schließen
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
};
