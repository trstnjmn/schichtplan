'use client';

import React, {useCallback, useEffect, useState} from 'react';
import {AppSettings, Mitarbeiter, Position} from "@/app/lib/types";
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

    const noopPosition = useCallback(() => {}, []);
    const noopPositionId = useCallback(() => {}, []);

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
            {!isAppActive ?
                <div className='flex justify-center items-center h-screen'>
                    <div className="alert alert-warning shadow-lg max-w-lg mx-auto">
                        <div>
                            <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current flex-shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                            <span>Der Schichtplan wurde noch nicht freigegeben. Bitte warten Sie, bis die Administration ihn aktiviert hat.</span>
                        </div>
                    </div>
                </div>
                :
                <div className='p-4 bg-base-200'>
                    <div className='flex flex-wrap gap-4 items-center mb-4'>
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
                        <label className='flex flex-row gap-1'>
                            <input
                                className='checkbox checkbox-error bg-white'
                                type='checkbox'
                                checked={openPositions}
                                onChange={() => setOpenPositions(!openPositions)}/>
                            Offene Schichten Anzeigen
                        </label>
                        {isAdmin && (
                            <label className='flex items-center gap-1'>
                                <input
                                    type='checkbox'
                                    className='checkbox checkbox-success bg-white'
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
                                    className='checkbox checkbox-warning bg-white'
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
                                    className='checkbox checkbox-info bg-white'
                                    checked={filterElderMitarbeiter}
                                    onChange={(e) => setFilterElderMitarbeiter(e.target.checked)}
                                />
                                Älteste
                            </label>
                        )}

                    </div>
                    {favoritedMitarbeiter.length > 0 && (
                        <div className='mb-16'>
                            {favoritedMitarbeiter.map(mitarbeiter => (
                                <MitarbeiterCardUebersicht
                                    key={mitarbeiter.mitarbeiterId}
                                    mitarbeiter={mitarbeiter}
                                    positionenListe={positionenListe}
                                    isFavorite={true}
                                    onToggleFavorite={handleToggleFavorite}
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
                                enableSelection={false}
                                onEditClick={noopPosition}
                                onCopyClick={noopPosition}
                                onDeleteClick={noopPositionId}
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
            }
        </>
    );
}