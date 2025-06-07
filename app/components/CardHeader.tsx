'use client';

import {ExtraSchichtIcon, FunkIcon, InfoIcon, RaeumungspositionIcon, TeamHeader} from "@/app/components/Icons";
import {useState, useRef, useEffect} from "react";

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
    const [openTooltip, setOpenTooltip] = useState(false);
    const tooltipRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLDivElement>(null);

    const handleTooltipToggle = () => {
        setOpenTooltip(!openTooltip);
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (openTooltip && tooltipRef.current && triggerRef.current &&
                !tooltipRef.current.contains(event.target as Node) &&
                !triggerRef.current.contains(event.target as Node)
            ) {
                setOpenTooltip(false);
            }
        };

        if (openTooltip) {
            document.addEventListener('mousedown', handleClickOutside);
        } else {
            document.removeEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [openTooltip]);

    return (
        <>
            <div className="relative">
                <div
                    ref={triggerRef} // Ref for the trigger element
                    className="flex flex-col bg-base-300/10 rounded-t-lg py-2 px-4 text-center items-center text-xl font-bold cursor-pointer"
                    onClick={handleTooltipToggle}
                    data-tip={item.details} // Use DaisyUI's data-tip for tooltip content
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
                {/* Conditionally render the tooltip based on openTooltip state */}
                {openTooltip && (
                    <div ref={tooltipRef} className="tooltip tooltip-bottom tooltip-secondary absolute z-10" data-tip={item.details}>
                        <div className="tooltip-open">
                            <div className="" role="popover">
                                <div className="tooltip-body tooltip-secondary max-w-xs rounded-lg p-4 text-start flex flex-col gap-4">
                                    {item.details && (
                                        <p><strong>Info: </strong>{item.details}</p>
                                    )}
                                    {item.verfuegbareSchichten && (
                                        <p><strong>Verfügbare Schichten: </strong>{item.verfuegbareSchichten}</p>
                                    )}
                                    {item.team && (
                                        <div className="flex flex-row gap-4">
                                            <p><strong>Team:</strong></p>
                                            <TeamHeader teamHeader={item.team}/>
                                        </div>
                                    )}
                                    {item.extraschicht && (
                                        <div className="flex flex-row gap-4">
                                            <p><strong>Extraschicht:</strong></p>
                                            <ExtraSchichtIcon/>
                                        </div>
                                    )}
                                    {item.raeumungsposition && (
                                        <div className="flex flex-row gap-4">
                                            <p><strong>Räumungsposition:</strong></p>
                                            <RaeumungspositionIcon/>
                                        </div>
                                    )}
                                    {item.funk && (
                                        <div className="flex flex-row gap-4">
                                            <p><strong>Funkposition:</strong></p>
                                            <FunkIcon/>
                                        </div>
                                    )}

                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
};