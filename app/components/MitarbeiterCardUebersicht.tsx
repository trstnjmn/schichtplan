import React from 'react';
import { MitarbeiterMitZuweisungen, Position } from "@/app/lib/types";
import { FunkIcon, RaeumungspositionIcon} from "@/app/components/Icons";
import {CardHeader} from "@/app/components/CardHeader";

interface MitarbeiterCardUebersichtProps {
    mitarbeiter: MitarbeiterMitZuweisungen;
    positionenListe: Position[];
}

const MitarbeiterCardUebersicht: React.FC<MitarbeiterCardUebersichtProps> = ({ mitarbeiter, positionenListe }) => {
    const zuweisungen: { tag: string; position: Position | undefined }[] = [];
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

    return (
        <div className="card col-span-1 border hover:border-secondary hover:bg-secondary-content">
            <div className="card-title mb-2.5">
                <CardHeader item={mitarbeiter} />
            </div>

            <div className="card-body">
                {zuweisungen.length > 0 ? (
                    <div className="flex flex-col gap-2 ">
                        {zuweisungen.map((zuweisung, index) => (
                            <div key={index} className="items-center space-x-2">
                                    <strong>{zuweisung.position?.position}:</strong>
                                    <span>
                                        {zuweisung.position?.schicht} {zuweisung.position?.von} - {zuweisung.position?.bis}
                                    </span>
                                {zuweisung.position?.raeumungsposition &&
                                    <RaeumungspositionIcon/>}
                                {zuweisung.position?.funk && <FunkIcon/>}
                            </div>
                        ))}
                    </div>
                ) : (
                    <p>Keine Schichten zugewiesen.</p>
                )}
            </div>
        </div>
    );
};

export default MitarbeiterCardUebersicht;