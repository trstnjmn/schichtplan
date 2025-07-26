// app/components/MitarbeiterCardUebersicht.tsx
'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { MitarbeiterMitZuweisungen, Position } from "@/app/lib/types";
import {ElderIcon, FunkIcon, InfoIcon, RaeumungspositionIcon} from "@/app/components/Icons";
import { CardHeader } from "@/app/components/CardHeader";
import {HeartIcon, HeartIconOutline} from "@/app/components/Icons";

interface MitarbeiterCardUebersichtProps {
    mitarbeiter: MitarbeiterMitZuweisungen;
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
    const zuweisungen: { tag: string; position: Position | undefined }[] = [];
    const [openModalIndex, setOpenModalIndex] = useState<number | null>(null);
    const modalRef = useRef<HTMLDivElement>(null);

    const tage = ['Freitag', 'Samstag', 'Sonntag'];

    for (const tag of tage) {
        for (let i = 1; i <= (mitarbeiter.extraschicht ? 3 : 1); i++) {
            const zuweisungsFeld = `${tag.toLowerCase()}Zuweisung${i}`;
            const zuweisung = mitarbeiter[zuweisungsFeld] as Position | null;
            if (zuweisung) {
                const positionDetails = positionenListe.find(p => p.positionsId === zuweisung.positionsId);
                zuweisungen.push({ tag, position: positionDetails });
            }
        }
    }

    zuweisungen.sort((a, b) => {
        const schichtA = a.position?.schicht || '';
        const schichtB = b.position?.schicht || '';
        if (schichtA < schichtB) {
            return -1;
        }
        if (schichtA > schichtB) {
            return 1;
        }
        const vonA = a.position?.von || '';
        const vonB = b.position?.von || '';
        if (vonA < vonB) {
            return -1;
        }
        if (vonA > vonB) {
            return 1;
        }
        return 0;
    });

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

    // Handler for favorite button click
    const handleFavoriteClick = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        onToggleFavorite(mitarbeiter.mitarbeiterId!);
    }, [mitarbeiter.mitarbeiterId, onToggleFavorite]);

    return (
        <>
            <div className='card col-span-1 border hover:border-secondary relative'>
                <div className='card-title'>
                    <CardHeader item={mitarbeiter} />
                </div>
                <div className='card-body'>
                    {zuweisungen.length > 0 ? (
                        <div className='flex flex-col'>
                            {zuweisungen.map((zuweisung, index) => (
                                <div key={index}>
                                    <div
                                        className='flex flex-wrap items-center space-x-2 hover:bg-base-300/10 rounded-lg p-2'
                                        style={{ cursor: zuweisung.position?.details ? 'pointer' : 'default' }}
                                        onClick={() => openModal(index)}
                                    >
                                        <strong>{zuweisung.position?.position}:</strong>
                                        <span>
                                            {zuweisung.position?.schicht} {zuweisung.position?.von} - {zuweisung.position?.bis}
                                        </span>
                                        {zuweisung.position?.raeumungsposition && <RaeumungspositionIcon />}
                                        {zuweisung.position?.funk && <FunkIcon />}
                                        {zuweisung.position?.details && <InfoIcon />}
                                    </div>

                                    {openModalIndex === index && (
                                        <div
                                            className='fixed inset-0 bg-base-300/60 bg-opacity-50 flex items-center justify-center z-50 p-4'
                                            onClick={closeModal}
                                        >
                                            <div
                                                className='bg-base-200 rounded-xl shadow-xl w-full m-2 md:m-16 relative flex flex-col max-h-[90vh]'
                                                onClick={(e) => e.stopPropagation()}
                                                ref={modalRef}
                                            >
                                                <div
                                                    className='p-4 flex justify-between items-center bg-base-300/10 rounded-t-xl flex-shrink-0'>
                                                    <h3 className='text-lg font-bold'>{zuweisung.position?.position}</h3>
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
                                                    className='p-4 flex flex-col gap-2 overflow-y-auto flex-grow'>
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
                            ))}
                        </div>
                    ) : (
                        <p>Keine Schichten zugewiesen.</p>
                    )}
                </div>

                <button
                    onClick={handleFavoriteClick}
                    className='btn btn-ghost btn-circle absolute bottom-2 right-2 z-10'
                    aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                >
                    {isFavorite ? <HeartIcon /> : <HeartIconOutline />}
                </button>
            </div>
        </>
    );
};

export default MitarbeiterCardUebersicht;