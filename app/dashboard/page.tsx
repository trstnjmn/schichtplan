'use client';

import React, { useEffect, useState } from 'react';
import { MitarbeiterMitZuweisungen, Position } from "@/app/lib/types";
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import getPosition from '@/app/lib/getPosition';
import TeamFilter from "@/app/components/TeamFilter";
import PositionenGruppe from "@/app/components/PositionenGruppe";
import SearchInput from "@/app/components/SearchInput";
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
    const [showUnassignedOnly, setShowUnassignedOnly] = useState(false); // New state for the checkbox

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

    const handleShowUnassignedOnlyChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setShowUnassignedOnly(event.target.checked);
    };

    return (
        <div className="p-4 bg-base-200">
            <div className="flex flex-wrap gap-4 items-center mb-2">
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
                <label className="flex flex-row">
                    <input className="checkbox mr-2  bg-white" type="checkbox" checked={showUnassignedOnly}
                           onChange={handleShowUnassignedOnlyChange}/>
                    Nicht zugewiesene Anzeigen
                </label>
            </div>

            {openSchichten && (
                <PositionenGruppe
                    type={showUnassignedOnly ? "unassigned" : "all"} // Pass 'unassigned' based on checkbox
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