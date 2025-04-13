'use client';

import React, { useEffect, useState } from 'react';
import { MitarbeiterMitZuweisungen, Position } from "@/app/lib/types";
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import getPosition from '@/app/lib/getPosition';
import CollapsibleSection from "@/app/components/CollapsibleSection";
import TeamFilter from "@/app/components/TeamFilter";
import MitarbeiterCardUebersicht from "@/app/components/MitarbeiterCardUebersicht";
import PositionenGruppe from "@/app/components/PositionenGruppe";
import SearchInput from "@/app/components/SearchInput";

const initialMitarbeiterMitZuweisungen: MitarbeiterMitZuweisungen[] = [];
const initialPositionen: Position[] = [];

const TEAM_FILTER_STORAGE_KEY = 'teamFilterPositionen';

export default function Home() {
    const [mitarbeiterListe, setMitarbeiterListe] = useState<MitarbeiterMitZuweisungen[]>(initialMitarbeiterMitZuweisungen);
    const [positionenListe, setPositionenListe] = useState<Position[]>(initialPositionen);
    const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>(() => {
        // Initialize from sessionStorage if available
        if (typeof window !== 'undefined') {
            return sessionStorage.getItem(TEAM_FILTER_STORAGE_KEY) || '';
        }
        return '';
    });
    const [searchTermPositionen, setSearchTermPositionen] = useState<string>('');
    const [searchTermMitarbeiter, setSearchTermMitarbeiter] = useState<string>('');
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

    useEffect(() => {
        // Update sessionStorage whenever teamFilterPositionen changes
        if (typeof window !== 'undefined') {
            sessionStorage.setItem(TEAM_FILTER_STORAGE_KEY, teamFilterPositionen);
        }
        console.log(teamFilterPositionen);
    }, [teamFilterPositionen]);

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
                <div className="flex flex-row gap-4 items-center  mb-2">
                    <TeamFilter // TeamFilter oben auf der Seite
                        teams={teams}
                        filterValue={teamFilterPositionen}
                        onChange={setTeamFilterPositionen}
                    />
                    <SearchInput
                        searchTerm={searchTermMitarbeiter}
                        setSearchTerm={setSearchTermMitarbeiter}
                        placeholder="Namen eingeben"
                    />
                    <SearchInput
                        searchTerm={searchTermPositionen}
                        setSearchTerm={setSearchTermPositionen}
                        placeholder="Suche"
                    />
                </div>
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


            <CollapsibleSection title="Liste offener Positionen">
                <PositionenGruppe
                    type="unassigned"
                    mitarbeiterListe={mitarbeiterListe}
                    positionenListe={gefiltertePositionen}
                    teamFilterPositionen={teamFilterPositionen}
                    searchTerm={searchTermPositionen}
                />
            </CollapsibleSection>
        </div>
    );
}