'use client';

import React, { useEffect, useState } from 'react';
import { MitarbeiterMitZuweisungen, Position } from "@/app/lib/types";
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import getPosition from '@/app/lib/getPosition';
import TeamFilter from "@/app/components/TeamFilter";
import MitarbeiterCardUebersicht from "@/app/components/MitarbeiterCardUebersicht";
import PositionenGruppe from "@/app/components/PositionenGruppe";
import SearchInput from "@/app/components/SearchInput";

const initialMitarbeiterMitZuweisungen: MitarbeiterMitZuweisungen[] = [];
const initialPositionen: Position[] = [];


export default function Home() {
    const [mitarbeiterListe, setMitarbeiterListe] = useState<MitarbeiterMitZuweisungen[]>(initialMitarbeiterMitZuweisungen);
    const [positionenListe, setPositionenListe] = useState<Position[]>(initialPositionen);
    const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>('');
    const [searchTermPositionen, setSearchTermPositionen] = useState<string>('');
    const [searchTermMitarbeiter, setSearchTermMitarbeiter] = useState<string>('');
    const [openPositions, setOpenPositions] = useState(false);

    useEffect(() => {
        getMitarbeiter((mitarbeiter) => {
            setMitarbeiterListe(mitarbeiter as MitarbeiterMitZuweisungen[]);
        });
        getPosition((positionen) => {
            setPositionenListe(positionen);
        });
        const savedTeamFilter = sessionStorage.getItem('selectedTeam');
        if (savedTeamFilter) {
            setTeamFilterPositionen(savedTeamFilter);
        }
    }, []);

    mitarbeiterListe.sort((a, b) => {
        if (a.name < b.name) {
            return -1;
        }
        if (a.name > b.name) {
            return 1;
        }
        return 0;
    });

    const gefiltertePositionen = positionenListe.filter(position =>
        !teamFilterPositionen || position.team === teamFilterPositionen
    );

    const gefilterteMitarbeiter = mitarbeiterListe.filter(mitarbeiter =>
        (!teamFilterPositionen || mitarbeiter.team === teamFilterPositionen) &&
        (!searchTermMitarbeiter || mitarbeiter.name.toLowerCase().includes(searchTermMitarbeiter.toLowerCase()))
    );

    const gefilterteMitarbeiterNachTeam = mitarbeiterListe.filter(mitarbeiter =>
        !teamFilterPositionen || mitarbeiter.team === teamFilterPositionen
    );

    return (
        <div className="p-4 bg-base-200">
            <div className="mb-4">
                <div className="flex flex-col md:flex-row gap-4 md:items-center mb-4">
                    <TeamFilter
                        filterValue={teamFilterPositionen}
                        onChange={setTeamFilterPositionen}
                    />
                    <SearchInput
                        searchTerm={searchTermMitarbeiter}
                        setSearchTerm={setSearchTermMitarbeiter}
                        placeholder="Namen suchen ..."
                    />
                    <div className="hidden">
                        <SearchInput
                            searchTerm={searchTermPositionen}
                            setSearchTerm={setSearchTermPositionen}
                            placeholder="Suche"
                        />
                    </div>
                    <button
                        className="btn"
                        onClick={() => setOpenPositions(!openPositions)}>
                        {openPositions ? 'offene Schichten schließen' : 'offene Schichten anzeigen'}
                    </button>
                </div>
                {openPositions && (
                    <PositionenGruppe
                        type="unassigned"
                        mitarbeiterListe={mitarbeiterListe}
                        positionenListe={gefiltertePositionen}
                        teamFilterPositionen={teamFilterPositionen}
                        searchTerm={searchTermPositionen}
                    />
                )}
                <div className="grid grid-cols-1 md:grid-cols-4 lg:col-spans-6 gap-4">
                    {gefilterteMitarbeiterNachTeam.filter(m => !teamFilterPositionen || m.team === teamFilterPositionen).filter(mitarbeiter =>
                        !searchTermMitarbeiter || mitarbeiter.name.toLowerCase().includes(searchTermMitarbeiter.toLowerCase())
                    ).map(mitarbeiter => (
                        <MitarbeiterCardUebersicht key={mitarbeiter.mitarbeiterId} mitarbeiter={mitarbeiter}
                                                   positionenListe={positionenListe}/>
                    ))}
                    {gefilterteMitarbeiter.length === 0 && <p>Keine Mitarbeiter gefunden.</p>}
                </div>
            </div>
        </div>
    );
}