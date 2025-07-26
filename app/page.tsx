'use client';

import React, {useCallback, useEffect, useState} from 'react';
import { MitarbeiterMitZuweisungen, Position, Teams as TeamType } from "@/app/lib/types";
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import getPosition from '@/app/lib/getPosition';
import {auth, db} from '@/app/lib/firebase';
import { collection, onSnapshot, query } from 'firebase/firestore';
import TeamFilter from "@/app/components/TeamFilter";
import MitarbeiterCardUebersicht from "@/app/components/MitarbeiterCardUebersicht";
import PositionenGruppe from "@/app/components/PositionenGruppe";
import SearchInput from "@/app/components/SearchInput";
import Pagination from "@/app/components/Pagination";
import Link from "next/link";
import {useRouter} from "next/navigation";

const initialMitarbeiterMitZuweisungen: MitarbeiterMitZuweisungen[] = [];
const initialPositionen: Position[] = [];
const initialTeams: TeamType[] = [];

const ITEMS_PER_PAGE = 24;
const FAVORITES_STORAGE_KEY = 'favoriteMitarbeiterIds';

export default function Home() {
    const [isAdmin, setIsAdmin] = useState(false);
    const [mitarbeiterListe, setMitarbeiterListe] = useState<MitarbeiterMitZuweisungen[]>(initialMitarbeiterMitZuweisungen);
    const [positionenListe, setPositionenListe] = useState<Position[]>(initialPositionen);
    const [teamsListe, setTeamsListe] = useState<TeamType[]>(initialTeams);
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
        const fetchAllData = async () => {
            getMitarbeiter((mitarbeiter) => {
                mitarbeiter.sort((a, b) => {
                    if (a.name < b.name) return -1;
                    if (a.name > b.name) return 1;
                    return 0;
                });
                setMitarbeiterListe(mitarbeiter as MitarbeiterMitZuweisungen[]);
                setDataLoaded(true);
            });

            getPosition((positionen) => {
                setPositionenListe(positionen);
            });

            const teamsCollectionRef = collection(db, 'team');
            const q = query(teamsCollectionRef);
            const unsubscribeTeams = onSnapshot(q, (snapshot) => {
                const fetchedTeams: TeamType[] = snapshot.docs.map((doc) => ({
                    teamId: doc.id,
                    team: doc.data().team || '',
                    link: doc.data().link || '',
                }));
                setTeamsListe(fetchedTeams);
            }, (err) => {
                console.error('Error fetching teams: ' + err.message);
            });

            const savedTeamFilter = sessionStorage.getItem('selectedTeam');
            if (savedTeamFilter) {
                setTeamFilterPositionen(savedTeamFilter);
            }
            return () => unsubscribeTeams();
        };

        fetchAllData().then();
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
        (!searchTermMitarbeiter ||
            mitarbeiter.name.toLowerCase().includes(searchTermMitarbeiter.toLowerCase()) ||
            mitarbeiter.freitagZuweisung1?.position.toLowerCase().includes(searchTermMitarbeiter.toLowerCase()) ||
            mitarbeiter.freitagZuweisung2?.position.toLowerCase().includes(searchTermMitarbeiter.toLowerCase()) ||
            mitarbeiter.freitagZuweisung3?.position.toLowerCase().includes(searchTermMitarbeiter.toLowerCase()) ||
            mitarbeiter.samstagZuweisung1?.position.toLowerCase().includes(searchTermMitarbeiter.toLowerCase()) ||
            mitarbeiter.samstagZuweisung2?.position.toLowerCase().includes(searchTermMitarbeiter.toLowerCase()) ||
            mitarbeiter.samstagZuweisung3?.position.toLowerCase().includes(searchTermMitarbeiter.toLowerCase()) ||
            mitarbeiter.sonntagZuweisung1?.position.toLowerCase().includes(searchTermMitarbeiter.toLowerCase()) ||
            mitarbeiter.sonntagZuweisung2?.position?.toLowerCase().includes(searchTermMitarbeiter.toLowerCase()) ||
            mitarbeiter.sonntagZuweisung3?.position?.toLowerCase().includes(searchTermMitarbeiter.toLowerCase())
        )
    ) : [];

    const favoritedMitarbeiter = filteredMitarbeiterBase.filter(mitarbeiter =>
        mitarbeiter.mitarbeiterId && favoriteMitarbeiterIds.includes(mitarbeiter.mitarbeiterId)
    );

    const nonFavoritedMitarbeiter = filteredMitarbeiterBase.filter(mitarbeiter =>
        mitarbeiter.mitarbeiterId && !favoriteMitarbeiterIds.includes(mitarbeiter.mitarbeiterId)
    );

    const teamsForLinks = teamsListe.filter(team =>
        !teamFilterPositionen || team.team === teamFilterPositionen
    );

    const indexOfLastMitarbeiter = currentPage * ITEMS_PER_PAGE;
    const indexOfFirstMitarbeiter = indexOfLastMitarbeiter - ITEMS_PER_PAGE;
    const currentNonFavoritedMitarbeiter = nonFavoritedMitarbeiter.slice(indexOfFirstMitarbeiter, indexOfLastMitarbeiter);

    const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

    const noopPosition = useCallback(() => {}, []);
    const noopPositionId = useCallback(() => {}, []);

    const handleToggleFavorite = useCallback((mitarbeiterId: string) => {
        setFavoriteMitarbeiterIds(prevFavorites => {
            if (prevFavorites.includes(mitarbeiterId)) {
                return prevFavorites.filter(id => id !== mitarbeiterId);
            } else {
                return [...prevFavorites, mitarbeiterId];
            }
        });
        setCurrentPage(1);
    }, []);

    if (!dataLoaded) {
        return (
            <div className='flex justify-center items-center h-screen'>
                <span className='loading loading-spinner loading-lg'></span>
                <p className='ml-2'>Daten werden geladen...</p>
            </div>
        );
    }

    return (
        <div className='p-4 bg-base-200'>
            <div className='flex flex-wrap gap-4 items-center mb-4'>
                {teamsForLinks.map((team) => (
                    team.link && (
                        <Link
                            key={team.teamId}
                            href={team.link}
                            target='_blank'
                            className='btn btn-outline btn-secondary'
                        >
                            <span>Infos Team {team.team}</span>
                        </Link>
                    )
                ))}
            </div>
            <div className='flex flex-wrap gap-4 items-center mb-4'>
                <TeamFilter
                    filterValue={teamFilterPositionen}
                    onChange={setTeamFilterPositionen}
                />
                <SearchInput
                    searchTerm={searchTermMitarbeiter}
                    setSearchTerm={setSearchTermMitarbeiter}
                    placeholder='Suchen ...'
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

            {/* FAVORITES SECTION */}
            {favoritedMitarbeiter.length > 0 && (
                <div className="mb-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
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
                {/* Angepasste Meldungen für leere Listen */}
                {currentNonFavoritedMitarbeiter.length === 0 && favoritedMitarbeiter.length === 0 && (
                    <p className="col-span-full text-center">Keine Mitarbeiter gefunden, die den Kriterien entsprechen.</p>
                )}
                {currentNonFavoritedMitarbeiter.length === 0 && favoritedMitarbeiter.length > 0 && (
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
    );
}
