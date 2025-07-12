import React, { useRef, useEffect } from 'react';
import { MitarbeiterMitZuweisungen, Position } from "@/app/lib/types";
import { FunkIcon, InfoIcon, RaeumungspositionIcon } from "@/app/components/Icons";
import { CardHeader } from "@/app/components/CardHeader";
// Assuming Dialog from 'next/dist/client/components/react-dev-overlay/ui/components/dialog'
// is intended for a specific Next.js overlay. For a generic modal,
// you might not need this import directly for the structure below,
// unless it provides specific components or utilities you wish to use.
// For this example, we'll build a simple modal using basic HTML/CSS.

interface MitarbeiterCardUebersichtProps {
    mitarbeiter: MitarbeiterMitZuweisungen;
    positionenListe: Position[];
}

const MitarbeiterCardUebersicht: React.FC<MitarbeiterCardUebersichtProps> = ({ mitarbeiter, positionenListe }) => {
    const zuweisungen: { tag: string; position: Position | undefined }[] = [];
    const [openModalIndex, setOpenModalIndex] = React.useState<number | null>(null); // State to track which modal is open

    const modalRef = useRef<HTMLDivElement>(null); // Ref for the currently open modal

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
    }, [openModalIndex]); // Re-run effect when openModalIndex changes

    return (
        <>
            <div className="card col-span-1 border hover:border-secondary">
                <div className="card-title mb-2.5">
                    <CardHeader item={mitarbeiter} />
                </div>

                <div className="card-body">
                    {zuweisungen.length > 0 ? (
                        <div className="flex flex-col">
                            {zuweisungen.map((zuweisung, index) => (
                                <div key={index}>
                                    <div
                                        className="flex flex-wrap items-center space-x-2 hover:bg-base-300/10 rounded-lg p-2"
                                        style={{ cursor: zuweisung.position?.details ? 'pointer' : 'default' }}
                                        onClick={() => openModal(index)}
                                    >
                                        <strong>{zuweisung.position?.position}:</strong>
                                        <span>
                                            {zuweisung.position?.schicht} {zuweisung.position?.von} - {zuweisung.position?.bis}
                                        </span>
                                        {zuweisung.position?.raeumungsposition && <RaeumungspositionIcon />}
                                        {zuweisung.position?.funk && <FunkIcon />}
                                        {zuweisung.position?.details && (
                                            <span className="icon-[tabler--info-circle] size-5" title="Info">
                                                <InfoIcon />
                                            </span>
                                        )}
                                    </div>

                                    {/* Modal Dialog */}
                                    {openModalIndex === index && (
                                        <div
                                            className="fixed inset-0 bg-base-300/60 bg-opacity-50 flex items-center justify-center z-50 p-4"
                                            onClick={closeModal}
                                        >
                                            <div
                                                className="bg-white rounded-xl shadow-xl max-w-sm w-full relative flex flex-col max-h-[90vh]" // <-- Key Changes Here: Removed h-full, added flex flex-col, and max-h-[90vh]
                                                onClick={(e) => e.stopPropagation()}
                                                ref={modalRef}
                                            >
                                                <div
                                                    className="p-4 flex justify-between items-center bg-base-300/10 rounded-t-xl flex-shrink-0">
                                                    <h3 className="text-lg font-bold">{zuweisung.position?.position}</h3>
                                                    <button
                                                        type="button"
                                                        className="text-gray-500 hover:text-gray-700"
                                                        aria-label="Close"
                                                        onClick={closeModal}
                                                    >
                                                        <span className="icon-[tabler--x] size-5"></span>
                                                    </button>
                                                </div>
                                                <div
                                                    className="p-4 flex flex-col gap-2 overflow-y-auto flex-grow"> {/* <-- This section remains the same, correctly handling inner scroll */}
                                                    {zuweisung.position?.raeumungsposition &&
                                                        <p className='flex items-center'>
                                                            <span
                                                                className='mr-1 font-semibold'>Räumungsposition:</span><RaeumungspositionIcon/>
                                                        </p>
                                                    }
                                                    {zuweisung.position?.funk &&
                                                        <p className='flex items-center'>
                                                            <span
                                                                className='mr-1 font-semibold'>Funkposition:</span><FunkIcon/>
                                                        </p>
                                                    }
                                                    <p><span
                                                        className='font-semibold'>Hinweis:</span> {zuweisung.position?.details}
                                                    </p>
                                                </div>
                                                <div className="p-4 flex justify-end gap-2 flex-shrink-0">
                                                    <button type="button" className="btn btn-secondary"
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
            </div>
        </>
    );
};

export default MitarbeiterCardUebersicht;