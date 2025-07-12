'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { MitarbeiterMitZuweisungen, Position } from "@/app/lib/types";
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import getPosition from '@/app/lib/getPosition';
import TeamFilter from "@/app/components/TeamFilter";
import PositionenGruppe from "@/app/components/PositionenGruppe";
import SearchInput from "@/app/components/SearchInput";
import Parkausweise from "@/app/components/Parkausweise";
import RaeumungsPositionenTable from "@/app/components/RaeumungsPositionenTable";
import MitarbeiterStatistik from "@/app/components/MitarbeiterStatistik";
import {useRouter} from "next/navigation";
import {auth} from "@/app/lib/firebase";

const initialMitarbeiterMitZuweisungen: MitarbeiterMitZuweisungen[] = [];
const initialPositionen: Position[] = [];

export default function Uebersicht() {
    const [isAdmin, setIsAdmin] = useState(false);
    const [mitarbeiterListe, setMitarbeiterListe] = useState<MitarbeiterMitZuweisungen[]>(initialMitarbeiterMitZuweisungen);
    const [positionenListe, setPositionenListe] = useState<Position[]>(initialPositionen);
    const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>('');
    const [searchTermPositionen, setSearchTermPositionen] = useState<string>('');
    const [openSchichten, setOpenSchichten] = useState(true);
    const [openParkausweis, setOpenParkausweis] = useState(false);
    const [openRaeumung, setOpenRaeumung] = useState(false);
    const [showUnassignedOnly, setShowUnassignedOnly] = useState(false);
    const [openStats, setOpenStats] = useState(false);

    const router = useRouter();

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((user) => {
            if (user) {
                setIsAdmin(true);
            } else {
                setIsAdmin(false);
            }
        });

        return () => unsubscribe();
    }, [router]);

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
        setOpenSchichten(true);
        setOpenRaeumung(false);
        setOpenParkausweis(false);
        setOpenStats(false);
    };
    const handleOpenParkausweis = () => {
        setOpenSchichten(false);
        setOpenRaeumung(false);
        setOpenParkausweis(true);
        setOpenStats(false);
    };

    const handleOpenRaeumung = () => {
        setOpenSchichten(false);
        setOpenRaeumung(true);
        setOpenParkausweis(false);
        setOpenStats(false);
    };

    const handleOpenStats = () => {
        setOpenSchichten(false);
        setOpenRaeumung(false);
        setOpenParkausweis(false);
        setOpenStats(true);
    };

    const handleShowUnassignedOnlyChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setShowUnassignedOnly(event.target.checked);
    };

    // Leere/No-Op-Funktionen für die Props, die PositionenGruppe erwartet, aber hier nicht verwendet werden
    const noopPosition = useCallback(() => {}, []);
    const noopPositionId = useCallback(() => {}, []);


    return (
        <div className="p-4 bg-base-200">
            <div className="flex flex-wrap gap-4 items-center mb-2">
                <button
                    className={`btn  ${openSchichten ? '' : 'btn-outline'}`}
                    onClick={() => handleOpenSchichten()}>
                    Schichten
                </button>
                <button
                    className={`btn  ${openParkausweis ? '' : 'btn-outline'}`}
                    onClick={() => handleOpenParkausweis()}>
                    Parkausweise
                </button>
                {isAdmin && (
                    <button
                        className={`btn  ${openRaeumung ? '' : 'btn-outline'}`}
                        onClick={() => handleOpenRaeumung()}>
                        Räumungspositionen
                    </button>
                )}
                {isAdmin && (
                    <button
                        className={`btn  ${openStats ? '' : 'btn-outline'}`}
                        onClick={() => handleOpenStats()}>
                        Statistik
                    </button>
                )}
                <TeamFilter
                    filterValue={teamFilterPositionen}
                    onChange={setTeamFilterPositionen}
                />
                <SearchInput
                    searchTerm={searchTermPositionen}
                    setSearchTerm={setSearchTermPositionen}
                    placeholder="Suche"
                />
                {openSchichten && (
                    <label className="flex flex-row">
                        <input className="checkbox mr-2  bg-white" type="checkbox" checked={showUnassignedOnly}
                               onChange={handleShowUnassignedOnlyChange}/>
                        Offene Schichten Anzeigen
                    </label>
                )}
            </div>

            {openSchichten && (
                <PositionenGruppe
                    type={showUnassignedOnly ? "unassigned" : "all"}
                    mitarbeiterListe={mitarbeiterListe}
                    positionenListe={positionenListe}
                    teamFilterPositionen={teamFilterPositionen}
                    searchTerm={searchTermPositionen}
                    enableSelection={false} // NEU: Auswahl hier deaktivieren
                    // Leere Funktionen für die erforderlichen Props
                    onEditClick={noopPosition}
                    onCopyClick={noopPosition}
                    onDeleteClick={noopPositionId}
                    // onBulkEditClick muss nicht übergeben werden, da es optional ist
                />
            )}

            {openParkausweis && (
                <Parkausweise
                    positionenListe={positionenListe}
                    mitarbeiterListe={mitarbeiterListe}
                    teamFilterPositionen={teamFilterPositionen}/>
            )}

            {openRaeumung && isAdmin && (
                <RaeumungsPositionenTable
                    positionenListe={positionenListe}
                    mitarbeiterListe={mitarbeiterListe}/>

            )}

            {openStats && isAdmin && (
                <MitarbeiterStatistik
                    mitarbeiterListe={mitarbeiterListe}
                    positionenListe={positionenListe}
                />
            )}
        </div>
    );
}
