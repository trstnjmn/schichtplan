'use client';

import {ExtraSchichtIcon, FunkIcon, InfoIcon, RaeumungspositionIcon, TeamHeader} from "@/app/components/Icons";
import React, {useState, useRef, useEffect} from "react";

interface CardHeaderProbs {
    item: {
        position?: string;
        name?: string;
        team: string;
        extraschicht?: boolean;
        raeumungsposition?: boolean;
        funk?: boolean;
        details?: string;
        verfuegbareSchichten?: string;
    };
}

export const CardHeader = ({ item }: CardHeaderProbs) => {
    // We'll use a boolean state for simplicity, as there's only one potential tooltip/modal
    const [isModalOpen, setIsModalOpen] = useState(false);
    const modalRef = useRef<HTMLDivElement>(null); // Ref for the modal's content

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
            // Close if clicking outside the modal content, but not on the trigger itself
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
    }, [isModalOpen]); // Re-run effect when modal state changes

    return (
        <>
            <div className="relative">
                <div
                    className="flex flex-col bg-base-300/10 rounded-t-lg py-2 px-4 text-center items-center text-xl font-bold cursor-pointer"
                    onClick={handleModalToggle}
                >
                    <div className="flex flex-row gap-2 ">
                        <h2 className="">{item.name}{item.position}</h2>
                        <div className="flex justify-start items-center gap-2">
                            <TeamHeader teamHeader={item.team}/>
                            {item.extraschicht && (
                                <ExtraSchichtIcon/>
                            )}
                            {item.raeumungsposition && (
                                <RaeumungspositionIcon/>
                            )}
                            {item.funk && (
                                <FunkIcon/>
                            )}
                            {item.details && (
                                <InfoIcon/>
                            )}
                        </div>
                    </div>
                </div>

                {/* Modal Dialog */}
                {isModalOpen && (
                    <div
                        className="fixed inset-0 bg-base-300/60 bg-opacity-50 flex items-center justify-center z-50 p-"
                        onClick={closeModal} // Closes modal if clicking on the overlay
                    >
                        <div
                            className="bg-base-200 rounded-xl shadow-xl w-full m-2 md:m-16 relative flex flex-col max-h-[90vh]"
                            onClick={(e) => e.stopPropagation()} // Prevents closing when clicking inside the modal
                            ref={modalRef} // Assign ref to the modal content for outside click detection
                        >
                            {/* Modal Header */}
                            <div className="p-4 flex justify-between items-center bg-base-300/10 rounded-t-xl flex-shrink-0">
                                <h3 className="text-lg font-semibold">{item.name || item.position}</h3>
                                <button
                                    type="button"
                                    className="text-gray-500 hover:text-gray-700"
                                    aria-label="Close"
                                    onClick={closeModal}
                                >
                                    <span className="icon-[tabler--x] size-5"></span>
                                </button>
                            </div>

                            {/* Modal Body */}
                            <div className="p-4 flex flex-col gap-2 text-base flex-shrink-0">
                                {item.details &&
                                    <div className="flex flex-col">
                                        <p className="font-semibold">Info:</p>
                                        <p className="font-medium">{item.details}</p>
                                    </div>
                                }
                                {item.verfuegbareSchichten &&
                                    <div className="flex flex-col">
                                        <p className="font-semibold">Verfügbare Schichten:</p>
                                        <p className="font-medium">{item.verfuegbareSchichten}</p>
                                    </div>
                                }
                                {item.team && (
                                    <div className="flex items-center gap-2">
                                        <p><strong className="font-semibold">Team:</strong></p>
                                        <TeamHeader teamHeader={item.team}/>
                                    </div>
                                )}
                                {item.extraschicht && (
                                    <div className="flex items-center gap-2">
                                        <p><strong className="font-semibold">Extraschicht:</strong></p>
                                        <ExtraSchichtIcon/>
                                    </div>
                                )}
                                {item.raeumungsposition && (
                                    <div className="flex items-center gap-2">
                                        <p><strong className="font-semibold">Räumungshelfer:</strong></p>
                                        <RaeumungspositionIcon/>
                                    </div>
                                )}
                                {item.funk && (
                                    <div className="flex items-center gap-2">
                                        <p><strong className="font-semibold">Funkposition:</strong></p>
                                        <FunkIcon/>
                                    </div>
                                )}
                            </div>

                            {/* Modal Footer */}
                            <div className="p-4  flex justify-end">
                                <button type="button" className="btn btn-secondary" onClick={closeModal}>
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