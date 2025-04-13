'use client';

import React, { useEffect, useState } from 'react';
import { MitarbeiterMitZuweisungen, Position } from "@/app/lib/types";
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import getPosition from '@/app/lib/getPosition';
import MitarbeiterCardUebersicht from "@/app/uebersicht/MitarbeiterCardUebersicht";
import RaeumungsPositionenTable from "@/app/uebersicht/RaeumungsPositionenTable";
import PositionenGruppe from "./PositionenGruppe";
import CollapsibleSection from "@/app/components/CollapsibleSection";

const initialMitarbeiterMitZuweisungen: MitarbeiterMitZuweisungen[] = [];
const initialPositionen: Position[] = [];

export default function PageZwei() {
    const [mitarbeiterListe, setMitarbeiterListe] = useState<MitarbeiterMitZuweisungen[]>(initialMitarbeiterMitZuweisungen);
    const [positionenListe, setPositionenListe] = useState<Position[]>(initialPositionen);
    const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>('');
    const [teamFilterMitarbeiter, setTeamFilterMitarbeiter] = useState<string>('');
    const [searchTerm, setSearchTerm] = useState<string>('');
    const [teams, setTeams] = useState<string[]>([]);


    useEffect(() => {
        getMitarbeiter((mitarbeiter) => {
            setMitarbeiterListe(mitarbeiter as MitarbeiterMitZuweisungen[]);
            const allTeams = [...new Set(mitarbeiter.map(m => m.team))];
            setTeams(allTeams);
        });
        getPosition((positionen) => {
            setPositionenListe(positionen);
        });
    }, []);

    const gefiltertePositionen = positionenListe.filter(position =>
        !teamFilterPositionen || position.team === teamFilterPositionen
    );

    const unzugewiesenePositionen = gefiltertePositionen.filter(position => {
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

    const zugewiesenePositionen = gefiltertePositionen.filter(position => !unzugewiesenePositionen.includes(position));

    // Gruppieren und Sortieren der unzugewiesenen Positionen
    const unzugewiesenePositionenGruppiert = unzugewiesenePositionen.reduce((acc, position) => {
        acc[position.position] = acc[position.position] || [];
        acc[position.position].push(position);
        return acc;
    }, {} as Record<string, Position[]>);

    const sortierteUnzugewiesenePositionenGruppen = Object.entries(unzugewiesenePositionenGruppiert)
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

    // Gruppieren und Sortieren der zugewiesenen Positionen
    const zugewiesenePositionenGruppiert = zugewiesenePositionen.reduce((acc, position) => {
        acc[position.position] = acc[position.position] || [];
        acc[position.position].push(position);
        return acc;
    }, {} as Record<string, Position[]>);

    const sortierteZugewiesenePositionenGruppen = Object.entries(zugewiesenePositionenGruppiert)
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

    const gefilterteMitarbeiter = mitarbeiterListe.filter(mitarbeiter =>
        (!teamFilterMitarbeiter || mitarbeiter.team === teamFilterMitarbeiter) &&
        (!searchTerm || mitarbeiter.name.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    return (
        <div className="container mx-auto p-4">
            <h1 className="text-2xl font-bold mb-4">Übersicht</h1>

            <CollapsibleSection title="Positionen">
                <PositionenGruppe
                    title="Nicht zugewiesene Positionen"
                    positionenGruppen={sortierteUnzugewiesenePositionenGruppen}
                    mitarbeiterListe={mitarbeiterListe}
                    teams={teams}
                    teamFilterPositionen={teamFilterPositionen}
                    setTeamFilterPositionen={setTeamFilterPositionen}
                />
            </CollapsibleSection>
            <CollapsibleSection title="Positionen">
                <PositionenGruppe
                    title="Zugewiesene Positionen"
                    positionenGruppen={sortierteZugewiesenePositionenGruppen}
                    mitarbeiterListe={mitarbeiterListe}
                    teams={teams}
                    teamFilterPositionen={teamFilterPositionen}
                    setTeamFilterPositionen={setTeamFilterPositionen}
                />
            </CollapsibleSection>

            <div className="mb-8">
                <CollapsibleSection title="Mitarbeiter">
                    <div className="flex items-center mb-2">
                        <label htmlFor="teamFilterMitarbeiter" className="mr-2">Team filtern:</label>
                        <select
                            id="teamFilterMitarbeiter"
                            className="select select-bordered w-full max-w-xs"
                            value={teamFilterMitarbeiter}
                            onChange={(e) => setTeamFilterMitarbeiter(e.target.value)}
                        >
                            <option value="">Alle Teams</option>
                            {teams.map(team => (
                                <option key={team} value={team}>{team}</option>
                            ))}
                        </select>
                    </div>
                    <div className="flex items-center mb-2">
                        <label htmlFor="searchTerm" className="mr-2">Mitarbeiter suchen:</label>
                        <input
                            type="text"
                            id="searchTerm"
                            placeholder="Namen eingeben"
                            className="input input-bordered w-full max-w-xs"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {gefilterteMitarbeiter.map(mitarbeiter => (
                            <MitarbeiterCardUebersicht key={mitarbeiter.mitarbeiterId} mitarbeiter={mitarbeiter}
                                                       positionenListe={positionenListe}/>
                        ))}
                        {gefilterteMitarbeiter.length === 0 && <p>Keine Mitarbeiter gefunden.</p>}
                    </div>
                </CollapsibleSection>
            </div>
            <div className="mb-8">
                <CollapsibleSection title="Räumungspositionen">
                    <RaeumungsPositionenTable positionenListe={positionenListe} mitarbeiterListe={mitarbeiterListe} />
                </CollapsibleSection>
            </div>
        </div>
    );
}