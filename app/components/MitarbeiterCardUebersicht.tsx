import React, {useRef, useEffect} from 'react';
import { MitarbeiterMitZuweisungen, Position } from "@/app/lib/types";
import {FunkIcon, InfoIcon, RaeumungspositionIcon} from "@/app/components/Icons";
import {CardHeader} from "@/app/components/CardHeader";

interface MitarbeiterCardUebersichtProps {
    mitarbeiter: MitarbeiterMitZuweisungen;
    positionenListe: Position[];
}

const MitarbeiterCardUebersicht: React.FC<MitarbeiterCardUebersichtProps> = ({ mitarbeiter, positionenListe }) => {
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const zuweisungen: { tag: string; position: Position | undefined }[] = [];
    const [openHints, setOpenHints] = React.useState<Record<number, boolean>>({});

    // FIX: Allow null in the RefObject type for tooltipRefs
    const tooltipRefs = useRef<Record<number, React.RefObject<HTMLDivElement | null>>>({});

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

    const toggleHint = (index: number) => {
        setOpenHints(prevHints => ({
            ...prevHints,
            [index]: !prevHints[index]
        }));
    };

    useEffect(() => {
        zuweisungen.forEach((_, index) => {
            // Ensure you create the ref with the correct type: React.createRef<HTMLDivElement | null>()
            if (!tooltipRefs.current[index]) {
                tooltipRefs.current[index] = React.createRef<HTMLDivElement | null>();
            }
        });
    }, [zuweisungen]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            Object.keys(openHints).forEach(key => {
                const index = parseInt(key);
                if (openHints[index]) {
                    const tooltipRef = tooltipRefs.current[index]?.current;

                    // The null check for tooltipRef.current is already handled by optional chaining `?.`
                    // and the subsequent `if (tooltipRef)`
                    if (tooltipRef && !tooltipRef.contains(event.target as Node)) {
                        setOpenHints(prevHints => ({
                            ...prevHints,
                            [index]: false
                        }));
                    }
                }
            });
        };

        document.addEventListener('mousedown', handleClickOutside);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [openHints]);

    return (
        <>
            <div className="card col-span-1 border hover:border-secondary hover:bg-secondary-content">
                <div className="card-title mb-2.5">
                    <CardHeader item={mitarbeiter} />
                </div>

                <div className="card-body">
                    {zuweisungen.length > 0 ? (
                        <div className="flex flex-col gap-2 ">
                            {zuweisungen.map((zuweisung, index) => (
                                <div key={index}>
                                    <div
                                        className="flex flex-wrap items-center space-x-2"
                                        style={{ cursor: zuweisung.position?.details ? 'pointer' : 'default' }}
                                        onClick={zuweisung.position?.details ? () => toggleHint(index) : undefined}
                                    >
                                        <strong>{zuweisung.position?.position}:</strong>
                                        <span>
                                            {zuweisung.position?.schicht} {zuweisung.position?.von} - {zuweisung.position?.bis}
                                        </span>
                                        {zuweisung.position?.raeumungsposition &&
                                            <RaeumungspositionIcon/>}
                                        {zuweisung.position?.funk && <FunkIcon/>}
                                        {zuweisung.position?.details && (
                                            <span className="icon-[tabler--info-circle] size-5" title="Info">
                                                <InfoIcon/>
                                            </span>
                                        )}
                                    </div>
                                    {openHints[index] && (
                                        <div
                                            // Assign the specific ref for this tooltip
                                            ref={tooltipRefs.current[index]}
                                            className="tooltip tooltip-bottom tooltip-secondary absolute z-10 left-1/2 -translate-x-1/2 "
                                            data-tip={zuweisung.position?.details}
                                        >
                                            <div className="tooltip-open">
                                                <div className="" role="popover">
                                                    <div
                                                        className="tooltip-body tooltip-secondary max-w-xs rounded-lg p-4 text-start flex flex-col gap-1">
                                                        <strong><span className='mr-1'>Position:</span>{zuweisung.position?.position}:</strong>

                                                        {zuweisung.position?.raeumungsposition &&
                                                            <p className='flex flex-wrap items-center'><span className='mr-1'>Räumungspostion:</span><RaeumungspositionIcon/> </p>
                                                            }
                                                        {zuweisung.position?.funk &&
                                                            <p className='flex flex-wrap items-center'><span className='mr-1'>Funkposition:</span><FunkIcon/>
                                                            </p>
                                                        }
                                                        <p>Hinweis: {zuweisung.position?.details}</p>
                                                    </div>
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