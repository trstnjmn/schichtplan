'use client';

import React, { useEffect, useState, useMemo } from 'react';
import {AppSettings, Mitarbeiter, Position, Teams} from "@/app/lib/types";
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import getPosition from '@/app/lib/getPosition';
import TeamFilter from "@/app/components/TeamFilter";
import PositionenGruppe from "@/app/components/PositionenGruppe";
import SearchInput from "@/app/components/SearchInput";
import Parkausweise from "@/app/components/Parkausweise";
import RaeumungsPositionenTable from "@/app/components/RaeumungsPositionenTable";
import MitarbeiterStatistik from "@/app/components/MitarbeiterStatistik";
import { useRouter } from "next/navigation";
import { auth } from "@/app/lib/firebase";
import LanguageFilter from "@/app/components/LanguageFilter";
import getAppSettings from "@/app/lib/getAppSettings";
import getTeams from "@/app/lib/getTeams";

const initialPositionen: Position[] = [];

export default function Uebersicht() {
    const [appSettings, setAppSettings] = useState<AppSettings[]>([]);
    const [isAdmin, setIsAdmin] = useState(false);
    const [mitarbeiterListe, setMitarbeiterListe] = useState<Mitarbeiter[]>([]);
    const [positionenListe, setPositionenListe] = useState<Position[]>(initialPositionen);
    const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>('');
    const [searchTermPositionen, setSearchTermPositionen] = useState<string>('');
    const [openSchichten, setOpenSchichten] = useState(true);
    const [openParkausweis, setOpenParkausweis] = useState(false);
    const [openRaeumung, setOpenRaeumung] = useState(false);
    const [showUnassignedOnly, setShowUnassignedOnly] = useState(false);
    const [openStats, setOpenStats] = useState(false);
    const [filterFunkPositionen, setFilterFunkPositionen] = useState(false);
    const [filterRaeumungspositionen, setFilterRaeumungspositionen] = useState(false);
    const [filterElderPositionen, setFilterElderPositionen] = useState(false);
    const [languageFilter, setLanguageFilter] = useState('');
    const [showActiveOnly, setShowActiveOnly] = useState(false);
    const [teams, setTeams] = useState<Teams[]>([]);
    const isAppActive = appSettings.length > 0 && appSettings[0].active;
    const router = useRouter();

    useEffect(() => {
        auth.onAuthStateChanged((user) => {
            if (user) {
                setIsAdmin(true);
            } else {
                setIsAdmin(false);
            }
        });

        return;
    }, [router]);

    useEffect(() => {
        getAppSettings((settings) => {
            setAppSettings(settings ? [settings] : []);
        });
    }, []);

    useEffect(() => {
        const savedLanguageFilter = sessionStorage.getItem('selectedLanguage');
        if (savedLanguageFilter) {
            setLanguageFilter(savedLanguageFilter);
        }
    }, []);

    useEffect(() => {
        getMitarbeiter((mitarbeiter) => {
            setMitarbeiterListe(mitarbeiter as Mitarbeiter[]);
        });
        getPosition((positionen) => {
            setPositionenListe(positionen);
        });
        getTeams((teams) => {
            setTeams(teams);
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

    const handleShowActiveOnlyChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setShowActiveOnly(event.target.checked);
        setShowUnassignedOnly(false);
    };


    const filteredMitarbeiterListe = mitarbeiterListe.filter(mitarbeiter =>
        mitarbeiter.name.toLowerCase().includes(searchTermPositionen.toLowerCase())
    );

    const filteredRaeumungsPositionen = useMemo(() => {
        return positionenListe.filter(position =>
            position.raeumungsposition &&
            (!teamFilterPositionen || position.team === teamFilterPositionen) &&
            (!languageFilter || position.language === languageFilter) &&
            (!searchTermPositionen || position.position.toLowerCase().includes(searchTermPositionen.toLowerCase()))
        );
    }, [positionenListe, teamFilterPositionen, languageFilter, searchTermPositionen]);


    return (
        <>
            {isAppActive || isAdmin ?
                <div className='p-4 bg-base-200'>
                    <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-4 mb-4'>
                        <button
                            className={`btn ${openSchichten ? '' : 'btn-outline'}`}
                            onClick={handleOpenSchichten}>
                            Schichten
                        </button>
                        <button
                            className={`btn ${openParkausweis ? '' : 'btn-outline'}`}
                            onClick={handleOpenParkausweis}>
                            Parkausweise
                        </button>
                        {isAdmin && (
                            <button
                                className={`btn ${openRaeumung ? '' : 'btn-outline'}`}
                                onClick={handleOpenRaeumung}>
                                Räumungshelfer
                            </button>
                        )}
                        <button
                            className={`btn ${openStats ? '' : 'btn-outline'}`}
                            onClick={handleOpenStats}>
                            Statistik
                        </button>
                        {!openStats && (
                            <>
                                <SearchInput
                                    searchTerm={searchTermPositionen}
                                    setSearchTerm={setSearchTermPositionen}
                                    placeholder="Suche"
                                />
                                <TeamFilter
                                    filterValue={teamFilterPositionen}
                                    onChange={setTeamFilterPositionen}
                                />
                                <LanguageFilter
                                    filterValue={languageFilter}
                                    onChange={setLanguageFilter}
                                />
                                {openSchichten && (
                                    <>
                                        <label className='flex flex-row gap-1 items-center'>
                                            <input
                                                className='checkbox checkbox-error bg-base-100'
                                                type='checkbox'
                                                checked={showUnassignedOnly}
                                                onChange={handleShowUnassignedOnlyChange}/>
                                            Offene Schichten Anzeigen
                                        </label>
                                        <label className='flex flex-row gap-1 items-center'>
                                            <input
                                                className='checkbox checkbox-success bg-base-100'
                                                type='checkbox'
                                                checked={showActiveOnly}
                                                onChange={handleShowActiveOnlyChange}/>
                                            Aktuelle Schichten Anzeigen
                                        </label>
                                        <label className='flex items-center gap-1'>
                                            <input
                                                type='checkbox'
                                                className='checkbox checkbox-success bg-base-100'
                                                checked={filterFunkPositionen}
                                                onChange={(e) => setFilterFunkPositionen(e.target.checked)}
                                            />
                                            Funkpositionen
                                        </label>
                                        <label className='flex items-center gap-1'>
                                            <input
                                                type='checkbox'
                                                className='checkbox checkbox-warning bg-base-100'
                                                checked={filterRaeumungspositionen}
                                                onChange={(e) => setFilterRaeumungspositionen(e.target.checked)}
                                            />
                                            Räumungspositionen
                                        </label>
                                        {isAdmin && (
                                            <label className='flex items-center gap-1'>
                                                <input
                                                    type='checkbox'
                                                    className='checkbox checkbox-info bg-base-100'
                                                    checked={filterElderPositionen}
                                                    onChange={(e) => setFilterElderPositionen(e.target.checked)}
                                                />
                                                Ältester
                                            </label>
                                        )}
                                    </>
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
                            languageFilter={languageFilter}
                            showActiveOnly={showActiveOnly}
                            teams={teams}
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
                            positionenListe={filteredRaeumungsPositionen}
                            mitarbeiterListe={mitarbeiterListe}
                        />
                    )}

                    {openStats && (
                        <MitarbeiterStatistik
                            mitarbeiterListe={mitarbeiterListe}
                            positionenListe={positionenListe}
                        />
                    )}
                </div>
                :
                <div className='flex justify-center items-center h-screen'>
                    <div className="alert alert-warning shadow-lg max-w-lg m-8">
                        <div className='text-center text-2xl p-8'>
                            <span>Der Schichtplan wurde noch nicht freigegeben</span>
                        </div>
                    </div>
                </div>
            }
        </>
    );
}
