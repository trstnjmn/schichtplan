'use client';

import React, { useEffect, useState } from 'react';
import { Position, MitarbeiterMitZuweisungen } from "@/app/lib/types";
import PositionCardUebersicht from "@/app/components/PositionCardUebersicht";
import getMitarbeiter from '@/app/lib/getMitarbeiter';

interface PositionenGruppeProps {
    mitarbeiterListe: MitarbeiterMitZuweisungen[];
    positionenListe: Position[];
    teamFilterPositionen: string;
    searchTerm: string;
    type: 'unassigned' | 'assigned' | 'all';
}

const PositionenGruppe: React.FC<PositionenGruppeProps> = ({
                                                               mitarbeiterListe: initialMitarbeiterListe,
                                                               positionenListe: initialPositionenListe,
                                                               teamFilterPositionen,
                                                               searchTerm,
                                                               type,
                                                           }) => {
    const [mitarbeiterListe, setMitarbeiterListe] = useState<MitarbeiterMitZuweisungen[]>(initialMitarbeiterListe);

    useEffect(() => {
        getMitarbeiter((mitarbeiter) => {
            setMitarbeiterListe(mitarbeiter as MitarbeiterMitZuweisungen[]);
        });
    }, []);

    const gefiltertePositionenNachTeam = initialPositionenListe.filter(position =>
        !teamFilterPositionen || position.team === teamFilterPositionen
    );

    const gefiltertePositionenNachSuche = gefiltertePositionenNachTeam.filter(position =>
        !searchTerm ||
        position.position.toLowerCase().includes(searchTerm.toLowerCase()) ||
        position.schicht.toLowerCase().includes(searchTerm.toLowerCase()) ||
        position.von.toLowerCase().includes(searchTerm.toLowerCase()) ||
        position.bis.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const unzugewiesenePositionen = gefiltertePositionenNachSuche.filter(position => {
        return !mitarbeiterListe.some(mitarbeiter => {
            const tage = ['Freitag', 'Samstag', 'Sonntag'];
            for (const tag of tage) {
                for (let i = 1; i <= (mitarbeiter.extraschicht ? 3 : 1); i++) {
                    const zuweisungsFeld = `${tag.toLowerCase()}Zuweisung${i}`;
                    const zuweisung = mitarbeiter[zuweisungsFeld] as Position | null;
                    if (zuweisung && zuweisung.positionsId === position.positionsId) {
                        return true;
                    }
                }
            }
            return false;
        });
    });

    const zugewiesenePositionen = gefiltertePositionenNachSuche.filter(position => !unzugewiesenePositionen.includes(position));

    let positionenToShow: Position[];
    if (type === 'unassigned') {
        positionenToShow = unzugewiesenePositionen;
    } else if (type === 'assigned') {
        positionenToShow = zugewiesenePositionen;
    } else {
        positionenToShow = gefiltertePositionenNachSuche; // Zeige alle gefilterten Positionen
    }

    // Gruppieren und Sortieren der Positionen
    const positionenGruppiert = positionenToShow.reduce((acc, position) => {
        acc[position.position] = acc[position.position] || [];
        acc[position.position].push(position);
        return acc;
    }, {} as Record<string, Position[]>);

    const sortiertePositionenGruppen = Object.entries(positionenGruppiert)
        .sort(([posA], [posB]) => posA.localeCompare(posB))
        .map(([positionName, positionen]) => ({
            positionName,
            positionen: [...positionen].sort((a, b) => {
                const schichtVergleich = a.schicht.localeCompare(b.schicht);
                if (schichtVergleich !== 0) {
                    return schichtVergleich;
                }
                return a.von.localeCompare(b.von);
            }),
        }));

    return (
            <div>
                {sortiertePositionenGruppen.map((gruppe) => (
                    <div key={gruppe.positionName} className="mb-4">
                        <div className={`grid grid-cols-1 md:grid-cols-4 lg:col-spans-6 gap-4 mb-4`}>
                            {gruppe.positionen.map(position => {
                                const zugewiesenAnName = (type === 'assigned' || type === 'all') ? mitarbeiterListe.find(mitarbeiter => {
                                    const tage = ['Freitag', 'Samstag', 'Sonntag'];
                                    for (const tag of tage) {
                                        for (let i = 1; i <= (mitarbeiter.extraschicht ? 3 : 1); i++) {
                                            const zuweisungsFeld = `${tag.toLowerCase()}Zuweisung${i}`;
                                            const zuweisung = mitarbeiter[zuweisungsFeld] as Position | null;
                                            if (zuweisung && zuweisung.positionsId === position.positionsId) {
                                                return true;
                                            }
                                        }
                                    }
                                    return false;
                                })?.name : null;

                                return (
                                    <PositionCardUebersicht
                                        key={position.positionsId}
                                        position={position}
                                        zugewiesenAn={zugewiesenAnName || ''}
                                    />
                                );
                            })}
                        </div>
                    </div>
                ))}
                {sortiertePositionenGruppen.length === 0 && (
                    <p>{`Keine ${type === 'unassigned' ? 'nicht zugewiesenen' : type === 'assigned' ? 'zugewiesenen' : 'Positionen'} in diesem Filter.`}</p>
                )}
            </div>
    );
};

export default PositionenGruppe;