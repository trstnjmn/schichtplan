'use client';

import React, {useCallback, useEffect, useState} from 'react';
import {AppSettings, Mitarbeiter, Position, Teams} from "@/app/lib/types";
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import getPosition from '@/app/lib/getPosition';
import {auth} from '@/app/lib/firebase';
import TeamFilter from "@/app/components/TeamFilter";
import MitarbeiterCardUebersicht from "@/app/components/MitarbeiterCardUebersicht";
import PositionenGruppe from "@/app/components/PositionenGruppe";
import SearchInput from "@/app/components/SearchInput";
import Pagination from "@/app/components/Pagination";
import {useRouter} from "next/navigation";
import getAppSettings from "@/app/lib/getAppSettings";
import LanguageFilter from "@/app/components/LanguageFilter";
import getTeams from "@/app/lib/getTeams";

const ITEMS_PER_PAGE = 24;
const FAVORITES_STORAGE_KEY = 'favoriteMitarbeiterIds';
const LANGUAGE_FILTER_STORAGE_KEY = 'selectedLanguage';

export default function Home() {
    const [appSettings, setAppSettings] = useState<AppSettings[]>([]);
    const [isAdmin, setIsAdmin] = useState(false);
    const [mitarbeiterListe, setMitarbeiterListe] = useState<Mitarbeiter[]>([]);
    const [positionenListe, setPositionenListe] = useState<Position[]>([]);
    const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>('');
    const [searchTermMitarbeiter, setSearchTermMitarbeiter] = useState<string>('');
    const [openPositions, setOpenPositions] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [favoriteMitarbeiterIds, setFavoriteMitarbeiterIds] = useState<string[]>([]);
    const [dataLoaded, setDataLoaded] = useState(false);
    const [filterFunkMitarbeiter, setFilterFunkMitarbeiter] = useState(false);
    const [filterRaeumungspositionMitarbeiter, setFilterRaeumungspositionMitarbeiter] = useState(false);
    const [filterElderMitarbeiter, setFilterElderMitarbeiter] = useState(false);
    const [teams, setTeams] = useState<Teams[]>([]);

    const router = useRouter();

    const [languageFilter, setLanguageFilter] = useState<string>(() => {
        if (typeof window !== 'undefined') {
            const storedValue = sessionStorage.getItem(LANGUAGE_FILTER_STORAGE_KEY);
            return storedValue || '';
        }
        return '';
    });

    useEffect(() => {
        if (typeof window !== 'undefined') {
            sessionStorage.setItem(LANGUAGE_FILTER_STORAGE_KEY, languageFilter);
        }
    }, [languageFilter]);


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
        if (typeof window !== 'undefined') {
            const storedFavorites = localStorage.getItem(FAVORITES_STORAGE_KEY);
            if (storedFavorites) {
                try {
                    const parsedFavorites: string[] = JSON.parse(storedFavorites);
                    setFavoriteMitarbeiterIds(parsedFavorites);
                } catch (e) {
                    console.error('Failed to parse favorites from local storage', e);
                    setFavoriteMitarbeiterIds([]);
                }
            }
        }
    }, []);

    useEffect(() => {
        if (typeof window !== 'undefined' && dataLoaded) {
            localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteMitarbeiterIds));
        }
    }, [favoriteMitarbeiterIds, dataLoaded]);

    useEffect(() => {
        getMitarbeiter((mitarbeiter) => {
            mitarbeiter.sort((a, b) => {
                if (a.name < b.name) return -1;
                if (a.name > b.name) return 1;
                return 0;
            });
            setMitarbeiterListe(mitarbeiter);
            setDataLoaded(true);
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

    useEffect(() => {
        setCurrentPage(1);
    }, [teamFilterPositionen, searchTermMitarbeiter, filterFunkMitarbeiter, filterRaeumungspositionMitarbeiter, filterElderMitarbeiter]);

    const gefiltertePositionen = positionenListe.filter(position =>
        !teamFilterPositionen || position.team === teamFilterPositionen
    );

    const filteredMitarbeiterBase = dataLoaded ? mitarbeiterListe.filter(mitarbeiter =>
        (!teamFilterPositionen || mitarbeiter.team === teamFilterPositionen) &&
        (filterFunkMitarbeiter ? mitarbeiter.funk : true) &&
        (filterRaeumungspositionMitarbeiter ? mitarbeiter.raeumungsposition : true) &&
        (filterElderMitarbeiter ? mitarbeiter.elder : true) &&
        (!languageFilter || (mitarbeiter.languages && mitarbeiter.languages.includes(languageFilter))) &&
        (!searchTermMitarbeiter ||
            mitarbeiter.name.toLowerCase().includes(searchTermMitarbeiter.toLowerCase())
        )
    ) : [];

    const favoritedMitarbeiter = filteredMitarbeiterBase.filter(mitarbeiter =>
        mitarbeiter.mitarbeiterId && favoriteMitarbeiterIds.includes(mitarbeiter.mitarbeiterId)
    );

    const nonFavoritedMitarbeiter = filteredMitarbeiterBase.filter(mitarbeiter =>
        mitarbeiter.mitarbeiterId && !favoriteMitarbeiterIds.includes(mitarbeiter.mitarbeiterId)
    );

    const indexOfLastMitarbeiter = currentPage * ITEMS_PER_PAGE;
    const indexOfFirstMitarbeiter = indexOfLastMitarbeiter - ITEMS_PER_PAGE;
    const currentNonFavoritedMitarbeiter = nonFavoritedMitarbeiter.slice(indexOfFirstMitarbeiter, indexOfLastMitarbeiter);

    const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

    const handleToggleFavorite = useCallback((mitarbeiterId: string) => {
        setFavoriteMitarbeiterIds(prevFavorites => {
            if (prevFavorites[0] === mitarbeiterId) {
                return [];
            } else {
                return [mitarbeiterId];
            }
        });
        setCurrentPage(1);
    }, []);

    const isAppActive = appSettings.length > 0 && appSettings[0].active;

    if (!dataLoaded) {
        return (
            <div className='flex justify-center items-center h-screen'>
                <span className='loading loading-spinner loading-lg'></span>
                <p className='ml-2'>Daten werden geladen...</p>
            </div>
        );
    }

    return (
        <>
            {isAppActive || isAdmin ?
                <div className='p-4 bg-base-200'>
                    <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-4'>
                        <SearchInput
                            searchTerm={searchTermMitarbeiter}
                            setSearchTerm={setSearchTermMitarbeiter}
                            placeholder='Suchen ...'
                        />
                        <TeamFilter
                            filterValue={teamFilterPositionen}
                            onChange={setTeamFilterPositionen}
                        />
                        <LanguageFilter
                            filterValue={languageFilter}
                            onChange={setLanguageFilter}
                        />
                        <label className='flex items-center gap-1'>
                            <input
                                className='checkbox checkbox-error bg-base-100'
                                type='checkbox'
                                checked={openPositions}
                                onChange={() => setOpenPositions(!openPositions)}/>
                            Offene Schichten Anzeigen
                        </label>
                        {isAdmin && (
                            <label className='flex items-center gap-1'>
                                <input
                                    type='checkbox'
                                    className='checkbox checkbox-success bg-base-100'
                                    checked={filterFunkMitarbeiter}
                                    onChange={(e) => setFilterFunkMitarbeiter(e.target.checked)}
                                />
                                Funkpositionen
                            </label>
                        )}
                        {isAdmin && (
                            <label className='flex items-center gap-1'>
                                <input
                                    type='checkbox'
                                    className='checkbox checkbox-warning bg-base-100'
                                    checked={filterRaeumungspositionMitarbeiter}
                                    onChange={(e) => setFilterRaeumungspositionMitarbeiter(e.target.checked)}
                                />
                                Räumungshelfer
                            </label>
                        )}
                        {isAdmin && (
                            <label className='flex items-center gap-1'>
                                <input
                                    type='checkbox'
                                    className='checkbox checkbox-info bg-base-100'
                                    checked={filterElderMitarbeiter}
                                    onChange={(e) => setFilterElderMitarbeiter(e.target.checked)}
                                />
                                Älteste
                            </label>
                        )}

                    </div>
                    {favoritedMitarbeiter.length > 0 && (
                        <div className='mb-8'>
                            {favoritedMitarbeiter.map(mitarbeiter => (
                                <MitarbeiterCardUebersicht
                                    key={mitarbeiter.mitarbeiterId}
                                    mitarbeiter={mitarbeiter}
                                    positionenListe={positionenListe}
                                    isFavorite={true}
                                    onToggleFavorite={handleToggleFavorite}
                                    teams={teams}
                                />
                            ))}
                        </div>
                    )}
                    {openPositions && (
                        <div className="mb-4">
                            <PositionenGruppe
                                type="unassigned"
                                mitarbeiterListe={mitarbeiterListe}
                                positionenListe={gefiltertePositionen}
                                teamFilterPositionen={teamFilterPositionen}
                                teams={teams}
                            />
                        </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                        {currentNonFavoritedMitarbeiter.map(mitarbeiter => (
                            <MitarbeiterCardUebersicht
                                key={mitarbeiter.mitarbeiterId}
                                mitarbeiter={mitarbeiter}
                                positionenListe={positionenListe}
                                isFavorite={false}
                                onToggleFavorite={handleToggleFavorite}
                                teams={teams}
                            />
                        ))}
                        {currentNonFavoritedMitarbeiter.length === 0 && favoritedMitarbeiter.length === 0 && (
                            <p className="col-span-full text-center">Keine Mitarbeiter gefunden, die den Kriterien entsprechen.</p>
                        )}
                        {currentNonFavoritedMitarbeiter.length > 0 && favoritedMitarbeiter.length === 0 && (
                            <p className="col-span-full text-center">Keine weiteren Mitarbeiter gefunden, die den Kriterien entsprechen.</p>
                        )}
                    </div>
                    {nonFavoritedMitarbeiter.length > ITEMS_PER_PAGE && (
                        <div className="mt-4 flex justify-center">
                            <Pagination
                                itemsPerPage={ITEMS_PER_PAGE}
                                totalItems={nonFavoritedMitarbeiter.length}
                                paginate={paginate}
                                currentPage={currentPage}
                            />
                        </div>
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