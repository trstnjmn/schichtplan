'use client';

import React, {useCallback, useEffect, useState} from 'react';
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

export default function HoDashboard() {
    const [mitarbeiterListe, setMitarbeiterListe] = useState<MitarbeiterMitZuweisungen[]>(initialMitarbeiterMitZuweisungen);
    const [positionenListe, setPositionenListe] = useState<Position[]>(initialPositionen);
    const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>('');
    const [searchTermPositionen, setSearchTermPositionen] = useState<string>('');
    const [openSchichten, setOpenSchichten] = useState(true);
    const [openRaeumung, setOpenRaeumung] = useState(false);
    const [openParkausweis, setOpenParkausweis] = useState(false);
    const [openStats, setOpenStats] = useState(false);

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
        setOpenRaeumung(false);
        setOpenParkausweis(false);
        setOpenStats(false);
    };
    const handleOpenParkausweis = () => {
        setOpenSchichten(false);
        setOpenRaeumung(false);
        setOpenParkausweis(!openParkausweis);
        setOpenStats(false);
    };
    const handleOpenRaeumung = () => {
        setOpenSchichten(false);
        setOpenRaeumung(!openRaeumung);
        setOpenParkausweis(false);
        setOpenStats(false);
    };

    const handleOpenStats = () => {
        setOpenSchichten(false);
        setOpenRaeumung(false);
        setOpenParkausweis(false);
        setOpenStats(!openStats);
    };

    // Leere/No-Op-Funktionen für die Props, die PositionenGruppe erwartet, aber hier nicht verwendet werden
    const noopPosition = useCallback(() => {}, []);
    const noopPositionId = useCallback(() => {}, []);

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
                <button
                    className="btn"
                    onClick={() => handleOpenRaeumung()}>
                    {openRaeumung ? 'Räumungspositionen schließen' : 'Räumungspositionen anzeigen'}
                </button>
                <button
                    className="btn"
                    onClick={() => handleOpenStats()}>
                    {openStats ? 'Statistik schließen' : 'Statistik anzeigen'}
                </button>
            </div>

            {openSchichten && (
                    <PositionenGruppe
                        type="all"
                        mitarbeiterListe={mitarbeiterListe}
                        positionenListe={positionenListe}
                        teamFilterPositionen={teamFilterPositionen}
                        searchTerm={searchTermPositionen}
                        enableSelection={false} // NEU: Auswahl hier deaktivieren
                        // Leere Funktionen für die erforderlichen Props
                        onEditClick={noopPosition}
                        onCopyClick={noopPosition}
                        onDeleteClick={noopPositionId}
                    />
            )}

            {openParkausweis && (
                    <Parkausweise
                        positionenListe={positionenListe}
                        mitarbeiterListe={mitarbeiterListe}
                        teamFilterPositionen={teamFilterPositionen}/>
            )}

            {openRaeumung && (
                    <RaeumungsPositionenTable
                        positionenListe={positionenListe}
                        mitarbeiterListe={mitarbeiterListe}/>

            )}

            {openStats && (
                    <MitarbeiterStatistik
                        mitarbeiterListe={mitarbeiterListe}
                        positionenListe={positionenListe}
                    />
            )}
        </div>
    );
}