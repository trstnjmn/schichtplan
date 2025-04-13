'use client';

import React, { useEffect, useState } from 'react';
import { MitarbeiterMitZuweisungen, Position } from "@/app/lib/types";
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import getPosition from '@/app/lib/getPosition';
import CollapsibleSection from "@/app/components/CollapsibleSection";
import TeamFilter from "@/app/components/TeamFilter";
import PositionenGruppe from "@/app/components/PositionenGruppe";
import RaeumungsPositionenTable from "@/app/components/RaeumungsPositionenTable";
import SearchInput from "@/app/components/SearchInput"; // Importiere TeamFilter hier

const initialMitarbeiterMitZuweisungen: MitarbeiterMitZuweisungen[] = [];
const initialPositionen: Position[] = [];

export default function Page() {
    const [mitarbeiterListe, setMitarbeiterListe] = useState<MitarbeiterMitZuweisungen[]>(initialMitarbeiterMitZuweisungen);
    const [positionenListe, setPositionenListe] = useState<Position[]>(initialPositionen);
    const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>('');
    const [searchTermPositionen, setSearchTermPositionen] = useState<string>('');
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


    return (
        <div className="container mx-auto p-4">
            <h1 className="text-2xl font-bold mb-4">Übersicht</h1>

            <div className="mb-8">
                <div className="flex flex-row gap-4 items-center  mb-2">
                    <TeamFilter
                        teams={teams}
                        filterValue={teamFilterPositionen}
                        onChange={setTeamFilterPositionen}
                    />
                    <SearchInput
                        searchTerm={searchTermPositionen}
                        setSearchTerm={setSearchTermPositionen}
                        placeholder="Suche"
                    />
                </div>
            </div>


            <PositionenGruppe
                type="all"
                mitarbeiterListe={mitarbeiterListe}
                positionenListe={positionenListe} // Nutze die gefilterte Positionsliste
                teamFilterPositionen={teamFilterPositionen} // Nicht mehr benötigt in PositionenGruppe
                searchTerm={searchTermPositionen}
            />

            <div className="mb-8">
                <CollapsibleSection title="Räumungspositionen">
                    <RaeumungsPositionenTable positionenListe={positionenListe} mitarbeiterListe={mitarbeiterListe}/>
                </CollapsibleSection>
            </div>
        </div>
    );
}