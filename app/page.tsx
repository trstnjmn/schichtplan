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
const NOTIFIED_SHIFTS_STORAGE_KEY = 'notifiedShiftKeys';
const LANGUAGE_FILTER_STORAGE_KEY = 'selectedLanguage';

const getDayName = (date: Date): string => {
    const weekdaysOrdered = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
    return weekdaysOrdered[date.getDay()];
};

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
    const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');
    const [notifiedShiftKeys, setNotifiedShiftKeys] = useState<Set<string>>(new Set());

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

            const storedNotified = localStorage.getItem(NOTIFIED_SHIFTS_STORAGE_KEY);
            if (storedNotified) {
                try {
                    const parsedNotified: string[] = JSON.parse(storedNotified);
                    setNotifiedShiftKeys(new Set(parsedNotified));
                } catch (e) {
                    console.error('Failed to parse notified shifts from local storage', e);
                    setNotifiedShiftKeys(new Set());
                }
            }

            if ('Notification' in window) {
                setNotificationPermission(Notification.permission);
            }
        }
    }, []);

    useEffect(() => {
        if (typeof window !== 'undefined' && dataLoaded) {
            localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteMitarbeiterIds));
            localStorage.setItem(NOTIFIED_SHIFTS_STORAGE_KEY, JSON.stringify(Array.from(notifiedShiftKeys)));
        }
    }, [favoriteMitarbeiterIds, dataLoaded, notifiedShiftKeys]);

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
            if (prevFavorites.includes(mitarbeiterId)) {
                return prevFavorites.filter(id => id !== mitarbeiterId);
            } else {
                return [...prevFavorites, mitarbeiterId];
            }
        });
        setCurrentPage(1);
    }, []);

    const requestNotificationPermission = useCallback(async () => {
        if (!('Notification' in window)) {
            alert('Dieser Browser unterstützt keine Desktop-Benachrichtigungen.');
            return;
        }

        const permission = await Notification.requestPermission();
        setNotificationPermission(permission);
        if (permission === 'denied') {
            alert('Benachrichtigungen wurden blockiert. Bitte ändern Sie dies in den Browser-Einstellungen.');
        }
    }, []);

    const openNotificationSettingsHint = useCallback(() => {
        alert(
            'Um Benachrichtigungen zu deaktivieren oder zu verwalten, müssen Sie dies in den Einstellungen Ihres Browsers tun. ' +
            'Suchen Sie in den Browser-Einstellungen nach "Benachrichtigungen" oder "Website-Berechtigungen" und finden Sie diese Website, um die Berechtigung zu ändern.'
        );
    }, []);

    const isShiftApproachingNotificationTime = useCallback((shiftDay: string, shiftVon: string, notificationTimeWindowMinutes: number): boolean => {
        const now = new Date();
        const currentDayName = getDayName(now);

        if (shiftDay !== currentDayName) {
            return false;
        }

        const [shiftVonHours, shiftVonMinutes] = shiftVon.split(':').map(Number);
        const shiftStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), shiftVonHours, shiftVonMinutes, 0);

        const timeUntilShift = shiftStart.getTime() - now.getTime();
        const timeUntilShiftMinutes = timeUntilShift / (1000 * 60);

        return timeUntilShiftMinutes <= notificationTimeWindowMinutes && timeUntilShiftMinutes > 0;
    }, []);

    useEffect(() => {
        if (notificationPermission !== 'granted' || !dataLoaded) {
            return;
        }

        const checkAndSendNotifications = () => {
            favoritedMitarbeiter.forEach(favMitarbeiter => {
                positionenListe.forEach(pos => {
                    if (pos.assignments) {
                        Object.entries(pos.assignments).forEach(([timeSlotKey, assignedDetails]) => {
                            if (assignedDetails && typeof assignedDetails === 'object' && 'mitarbeiterId' in assignedDetails && assignedDetails.mitarbeiterId === favMitarbeiter.mitarbeiterId) {

                                const [dayTag, timeSlotIndexStr] = timeSlotKey.split('-');
                                const timeSlotIndex = parseInt(timeSlotIndexStr, 10);

                                const dayDetails = pos.tags?.find(tag => tag.tag === dayTag);
                                if (dayDetails && dayDetails.timeSlots && dayDetails.timeSlots[timeSlotIndex]) {
                                    const timeSlot = dayDetails.timeSlots[timeSlotIndex];

                                    const uniqueShiftKey = `${pos.positionsId}-${timeSlotKey}-${favMitarbeiter.mitarbeiterId}`;

                                    if (isShiftApproachingNotificationTime(dayTag, timeSlot.von, 15) && !notifiedShiftKeys.has(uniqueShiftKey)) {
                                        new Notification('Schicht-Erinnerung!', {
                                            body: `Lieber Bruder ${favMitarbeiter.name}, deine Schicht an Position ${pos.position} beginnt um ${timeSlot.von} Uhr.`,
                                            icon: 'app/icons/icon.svg'
                                        });

                                        setNotifiedShiftKeys(prev => new Set(prev).add(uniqueShiftKey));
                                    }
                                }
                            }
                        });
                    }
                });
            });
        };

        const notificationInterval = setInterval(checkAndSendNotifications, 30 * 1000);

        return () => clearInterval(notificationInterval);
    }, [notificationPermission, dataLoaded, favoritedMitarbeiter, positionenListe, isShiftApproachingNotificationTime, notifiedShiftKeys]);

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
            {/* NEU: Überprüfung, ob appSettings geladen sind und der aktive-Status korrekt ist */}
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
                        {'Notification' in window && (
                            <>
                                {notificationPermission === 'default' && (
                                    <button className="btn btn-infos" onClick={requestNotificationPermission}>
                                        Benachrichtigungen aktivieren
                                    </button>
                                )}
                                {notificationPermission === 'granted' && (
                                    <button className="btn btn-info" onClick={openNotificationSettingsHint}>
                                        Benachrichtigungen aktiv
                                    </button>
                                )}
                                {notificationPermission === 'denied' && (
                                    <button className="btn btn-error" onClick={openNotificationSettingsHint}>
                                        Benachrichtigungen blockiert
                                    </button>
                                )}
                            </>
                        )}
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
            }
        </>
    );
}