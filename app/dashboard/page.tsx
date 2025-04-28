'use client';

import React, { useEffect, useState } from 'react';
import { MitarbeiterMitZuweisungen, Position } from "@/app/lib/types";
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import getPosition from '@/app/lib/getPosition';
import TeamFilter from "@/app/components/TeamFilter";
import PositionenGruppe from "@/app/components/PositionenGruppe";
import RaeumungsPositionenTable from "@/app/components/RaeumungsPositionenTable";
import SearchInput from "@/app/components/SearchInput";
import MitarbeiterStatistik from "@/app/components/MitarbeiterStatistik";
import Parkausweise from "@/app/components/Parkausweise";

const initialMitarbeiterMitZuweisungen: MitarbeiterMitZuweisungen[] = [];
const initialPositionen: Position[] = [];

export default function Dashboard() {
    const [mitarbeiterListe, setMitarbeiterListe] = useState<MitarbeiterMitZuweisungen[]>(initialMitarbeiterMitZuweisungen);
    const [positionenListe, setPositionenListe] = useState<Position[]>(initialPositionen);
    const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>('');
    const [searchTermPositionen, setSearchTermPositionen] = useState<string>('');
    const [openSchichten, setOpenSchichten] = useState(true);
    const [openParkausweis, setOpenParkausweis] = useState(false);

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

    const handleOpenSchichten = () => {
        setOpenSchichten(!openSchichten);
        setOpenParkausweis(false);
    };
    const handleOpenParkausweis = () => {
        setOpenSchichten(false);
        setOpenParkausweis(!openParkausweis);
    };

    return (
        <div className="p-4 bg-base-200">
            <div className="flex flex-col md:flex-row gap-4 md:items-center mb-2">
                <TeamFilter
                    filterValue={teamFilterPositionen}
                    onChange={setTeamFilterPositionen}
                />
                <SearchInput
                    searchTerm={searchTermPositionen}
                    setSearchTerm={setSearchTermPositionen}
                    placeholder="Suche"
                />
                <button
                    className="btn"
                    onClick={() => handleOpenSchichten()}>
                    {openSchichten ? 'Schichten schließen' : 'Schichten anzeigen'}
                </button>
                <button
                    className="btn"
                    onClick={() => handleOpenParkausweis()}>
                    {openParkausweis ? 'Parkausweise schließen' : 'Parkausweise anzeigen'}
                </button>
            </div>

            {openSchichten && (
                    <PositionenGruppe
                        type="all"
                        mitarbeiterListe={mitarbeiterListe}
                        positionenListe={positionenListe}
                        teamFilterPositionen={teamFilterPositionen}
                        searchTerm={searchTermPositionen}
                    />
            )}

            {openParkausweis && (
                    <Parkausweise
                        positionenListe={positionenListe}
                        mitarbeiterListe={mitarbeiterListe}
                        teamFilterPositionen={teamFilterPositionen}/>
            )}
        </div>
    );
}