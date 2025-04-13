import React from 'react';
import { MitarbeiterMitZuweisungen, Position } from "@/app/lib/types";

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
            <div className="card-body">
                <h2 className="card-title">{mitarbeiter.name}</h2>
                {zuweisungen.length > 0 ? (
                    <ul>
                        {zuweisungen.map((zuweisung, index) => (
                            <li key={index}>
                                {zuweisung.tag}: {zuweisung.position?.position} ({zuweisung.position?.schicht})
                                {zuweisung.position?.funk && <span className="ml-2 text-info">Funk</span>}
                                {zuweisung.position?.raeumungsposition && <span className="ml-2 text-warning">Räumung</span>}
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