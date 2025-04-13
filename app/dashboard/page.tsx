'use client';

import React, { useEffect, useState } from 'react';
import { MitarbeiterMitZuweisungen, Position } from "@/app/lib/types";
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import getPosition from '@/app/lib/getPosition';
import CollapsibleSection from "@/app/components/CollapsibleSection";
import TeamFilter from "@/app/components/TeamFilter";
import PositionenGruppe from "@/app/components/PositionenGruppe";
import RaeumungsPositionenTable from "@/app/components/RaeumungsPositionenTable";
import SearchInput from "@/app/components/SearchInput";
import MitarbeiterStatistik from "@/app/components/MitarbeiterStatistik"; // Importiere die neue Komponente

const initialMitarbeiterMitZuweisungen: MitarbeiterMitZuweisungen[] = [];
const initialPositionen: Position[] = [];

export default function Dashboard() {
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

    useEffect(() => {
        console.log('mitarbeiterListe', mitarbeiterListe);
        console.log('positionenListe', positionenListe);
        console.log('teams', teams);
    }, [teams, positionenListe, mitarbeiterListe]);

    return (
        <div className="p-4 bg-base-200">
            <div className="flex flex-col md:flex-row gap-4 md:items-center mb-2">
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

            <CollapsibleSection title="Schichten" initialState={false}>
                <PositionenGruppe
                    type="all"
                    mitarbeiterListe={mitarbeiterListe}
                    positionenListe={positionenListe} // Nutze die gefilterte Positionsliste
                    teamFilterPositionen={teamFilterPositionen} // Nicht mehr benötigt in PositionenGruppe
                    searchTerm={searchTermPositionen}
                />
            </CollapsibleSection>

            <CollapsibleSection title="Räumungspositionen">
                <RaeumungsPositionenTable positionenListe={positionenListe} mitarbeiterListe={mitarbeiterListe}/>
            </CollapsibleSection>

            <h3 className="text-base-content text-2xl">Statistiken:</h3>
            <MitarbeiterStatistik
                mitarbeiterListe={mitarbeiterListe}
                positionenListe={positionenListe} // Übergebe die Positionenliste
            />
        </div>
    );
}