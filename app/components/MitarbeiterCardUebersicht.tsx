import React from 'react';
import { MitarbeiterMitZuweisungen, Position } from "@/app/lib/types";
import {FunkIcon, RaeumungspositionIcon, TeamIcon} from "@/app/components/Icons";

interface MitarbeiterCardUebersichtProps {
    mitarbeiter: MitarbeiterMitZuweisungen;
    positionenListe: Position[];
}

const MitarbeiterCardUebersicht: React.FC<MitarbeiterCardUebersichtProps> = ({ mitarbeiter, positionenListe }) => {
    const zuweisungen = [];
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

    return (
        <div className="card bg-base-100 shadow-md">
            <div className="flex justify-between items-center bg-base-300/10 rounded-t-lg px-4 py-2 text-xl font-bold">
                <h2 className="card-title">{mitarbeiter.name}</h2>
                <div className="card-actions justify-end items-center">
                    <TeamIcon team={mitarbeiter.team}/>
                </div>
            </div>
            <div className="card-body">
                {zuweisungen.length > 0 ? (
                    <ul>
                        {zuweisungen.map((zuweisung, index) => (
                            <li key={index} className="flex items-center gap-4">
                                {zuweisung.tag}: {zuweisung.position?.position} ({zuweisung.position?.schicht})
                                {zuweisung.position?.raeumungsposition && <RaeumungspositionIcon/>}
                                {zuweisung.position?.funk && <FunkIcon/>}
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p>Keine Schichten zugewiesen.</p>
                )}
            </div>
        </div>
    );
};

export default MitarbeiterCardUebersicht;