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
import CurrentPositionenGruppe from "@/app/components/CurrentPositionenGruppe";

const initialMitarbeiterMitZuweisungen: MitarbeiterMitZuweisungen[] = [];
const initialPositionen: Position[] = [];

export default function Uebersicht() {
    const [isAdmin, setIsAdmin] = useState(false);
    const [mitarbeiterListe, setMitarbeiterListe] = useState<MitarbeiterMitZuweisungen[]>(initialMitarbeiterMitZuweisungen);
    const [positionenListe, setPositionenListe] = useState<Position[]>(initialPositionen);
    const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>('');
    const [searchTermPositionen, setSearchTermPositionen] = useState<string>('');
    const [openSchichten, setOpenSchichten] = useState(true);
    const [aktivSchichten, setAktivSchichten] = useState(false);
    const [openParkausweis, setOpenParkausweis] = useState(false);
    const [openRaeumung, setOpenRaeumung] = useState(false);
    const [showUnassignedOnly, setShowUnassignedOnly] = useState(false);
    const [openStats, setOpenStats] = useState(false);
    const [filterFunkPositionen, setFilterFunkPositionen] = useState(false);
    const [filterRaeumungspositionen, setFilterRaeumungspositionen] = useState(false);
    const [filterElderPositionen, setFilterElderPositionen] = useState(false);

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

    const handleAktivSchichten = () => {
        setOpenSchichten(false);
        setAktivSchichten(true);
        setOpenRaeumung(false);
        setOpenParkausweis(false);
        setOpenStats(false);
    };
    const handleOpenSchichten = () => {
        setOpenSchichten(true);
        setAktivSchichten(false);
        setOpenRaeumung(false);
        setOpenParkausweis(false);
        setOpenStats(false);
    };
    const handleOpenParkausweis = () => {
        setOpenSchichten(false);
        setAktivSchichten(false);
        setOpenRaeumung(false);
        setOpenParkausweis(true);
        setOpenStats(false);
    };

    const handleOpenRaeumung = () => {
        setOpenSchichten(false);
        setAktivSchichten(false);
        setOpenRaeumung(true);
        setOpenParkausweis(false);
        setOpenStats(false);
    };

    const handleOpenStats = () => {
        setOpenSchichten(false);
        setAktivSchichten(false);
        setOpenRaeumung(false);
        setOpenParkausweis(false);
        setOpenStats(true);
    };

    const handleShowUnassignedOnlyChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setShowUnassignedOnly(event.target.checked);
    };

    const noopPosition = useCallback(() => {}, []);
    const noopPositionId = useCallback(() => {}, []);

    const filteredMitarbeiterListe = mitarbeiterListe.filter(mitarbeiter =>
        mitarbeiter.name.toLowerCase().includes(searchTermPositionen.toLowerCase())
    );

    return (
        <div className='p-4 bg-base-200'>
            <div className='flex flex-wrap gap-4 items-center mb-4'>
                <button
                    className={`btn  ${openSchichten ? '' : 'btn-outline'}`}
                    onClick={() => handleOpenSchichten()}>
                    Positionen
                </button>
                <button
                    className={`btn  ${aktivSchichten ? '' : 'btn-outline'}`}
                    onClick={() => handleAktivSchichten()}>
                    aktive Positionen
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
                <button
                    className={`btn  ${openStats ? '' : 'btn-outline'}`}
                    onClick={() => handleOpenStats()}>
                    Statistik
                </button>
            </div>
            <div className='flex flex-wrap gap-4 items-center mb-4'>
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
                    <>
                        <label className='flex flex-row gap-1'>
                            <input
                                className='checkbox checkbox-error bg-white'
                                type='checkbox'
                                checked={showUnassignedOnly}
                                onChange={handleShowUnassignedOnlyChange}/>
                            Offene Schichten Anzeigen
                        </label>
                        <label className='flex items-center gap-1'>
                            <input
                                type='checkbox'
                                className='checkbox checkbox-success bg-white'
                                checked={filterFunkPositionen}
                                onChange={(e) => setFilterFunkPositionen(e.target.checked)}
                            />
                            Funkpositionen
                        </label>
                        <label className='flex items-center gap-1'>
                            <input
                                type='checkbox'
                                className='checkbox checkbox-warning bg-white'
                                checked={filterRaeumungspositionen}
                                onChange={(e) => setFilterRaeumungspositionen(e.target.checked)}
                            />
                            Räumungspositionen
                        </label>
                        {isAdmin && (
                            <label className='flex items-center gap-1'>
                                <input
                                    type='checkbox'
                                    className='checkbox checkbox-info bg-white'
                                    checked={filterElderPositionen}
                                    onChange={(e) => setFilterElderPositionen(e.target.checked)}
                                />
                                Ältester
                            </label>
                        )}
                    </>
                )}
            </div>


            {openSchichten && (
                <PositionenGruppe
                    type={showUnassignedOnly ? "unassigned" : "all"}
                    mitarbeiterListe={filteredMitarbeiterListe}
                    positionenListe={positionenListe}
                    teamFilterPositionen={teamFilterPositionen}
                    searchTerm={searchTermPositionen}
                    filterFunk={filterFunkPositionen}
                    filterRaeumungsposition={filterRaeumungspositionen}
                    filterElder={filterElderPositionen}
                    enableSelection={false}
                    onEditClick={noopPosition}
                    onCopyClick={noopPosition}
                    onDeleteClick={noopPositionId}
                />
            )}

            {aktivSchichten && (
                <CurrentPositionenGruppe
                    type={showUnassignedOnly ? "unassigned" : "all"}
                    mitarbeiterListe={filteredMitarbeiterListe}
                    positionenListe={positionenListe}
                    teamFilterPositionen={teamFilterPositionen}
                    searchTerm={searchTermPositionen}
                    filterFunk={filterFunkPositionen}
                    filterRaeumungsposition={filterRaeumungspositionen}
                    filterElder={filterElderPositionen}
                    enableSelection={false}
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

            {openRaeumung && isAdmin && (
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
