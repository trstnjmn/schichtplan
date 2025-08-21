'use client';

import React, {useCallback, useEffect, useState} from 'react';
import { Mitarbeiter, Position, TimeSlot, AssignmentDetails } from "@/app/lib/types";
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import getPosition from '@/app/lib/getPosition';
import {auth} from '@/app/lib/firebase';
import TeamFilter from "@/app/components/TeamFilter";
import MitarbeiterCardUebersicht from "@/app/components/MitarbeiterCardUebersicht";
import PositionenGruppe from "@/app/components/PositionenGruppe";
import SearchInput from "@/app/components/SearchInput";
import Pagination from "@/app/components/Pagination";
import {useRouter} from "next/navigation";

const initialMitarbeiterListe: Mitarbeiter[] = [];
const initialPositionen: Position[] = [];

const ITEMS_PER_PAGE = 24;
const FAVORITES_STORAGE_KEY = 'favoriteMitarbeiterIds';
const NOTIFIED_SHIFTS_STORAGE_KEY = 'notifiedShiftKeys'; // Schlüssel für bereits gesendete Benachrichtigungen

// Helferfunktion, um den Wochentagsnamen aus einem Date-Objekt zu erhalten (Montag-Sonntag)
const getDayName = (date: Date): string => {
    const weekdaysOrdered = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
    return weekdaysOrdered[date.getDay()];
};

export default function Home() {
    const [isAdmin, setIsAdmin] = useState(false);
    const [mitarbeiterListe, setMitarbeiterListe] = useState<Mitarbeiter[]>(initialMitarbeiterListe);
    const [positionenListe, setPositionenListe] = useState<Position[]>(initialPositionen);
    const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>('');
    const [searchTermMitarbeiter, setSearchTermMitarbeiter] = useState<string>('');
    const [openPositions, setOpenPositions] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [favoriteMitarbeiterIds, setFavoriteMitarbeiterIds] = useState<string[]>([]);
    const [dataLoaded, setDataLoaded] = useState(false);
    const [filterFunkMitarbeiter, setFilterFunkMitarbeiter] = useState(false);
    const [filterRaeumungspositionMitarbeiter, setFilterRaeumungspositionMitarbeiter] = useState(false);
    const [filterElderMitarbeiter, setFilterElderMitarbeiter] = useState(false);

    // States für Benachrichtigungen
    const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');
    const [notifiedShiftKeys, setNotifiedShiftKeys] = useState<Set<string>>(new Set()); // Speichert einzigartige Keys der benachrichtigten Schichten

    const router = useRouter();

    // Authentifizierungs-Check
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

    // Laden der Favoriten und bereits benachrichtigten Schichten aus dem Local Storage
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

            // Initialen Benachrichtigungsstatus abfragen
            if ('Notification' in window) {
                setNotificationPermission(Notification.permission);
            }
        }
    }, []);

    // Speichern der Favoriten und bereits benachrichtigten Schichten im Local Storage
    useEffect(() => {
        if (typeof window !== 'undefined' && dataLoaded) {
            localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteMitarbeiterIds));
            localStorage.setItem(NOTIFIED_SHIFTS_STORAGE_KEY, JSON.stringify(Array.from(notifiedShiftKeys)));
        }
    }, [favoriteMitarbeiterIds, dataLoaded, notifiedShiftKeys]);

    // Daten aus Firestore laden
    useEffect(() => {
        const fetchAllData = async () => {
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
        };

        fetchAllData().then();
    }, []);

    // Paginierung zurücksetzen, wenn Filter sich ändern
    useEffect(() => {
        setCurrentPage(1);
    }, [teamFilterPositionen, searchTermMitarbeiter, filterFunkMitarbeiter, filterRaeumungspositionMitarbeiter, filterElderMitarbeiter]);


    // Filterlogik für Positionen und Mitarbeiter (unverändert)
    const gefiltertePositionen = positionenListe.filter(position =>
        !teamFilterPositionen || position.team === teamFilterPositionen
    );

    const filteredMitarbeiterBase = dataLoaded ? mitarbeiterListe.filter(mitarbeiter =>
        (!teamFilterPositionen || mitarbeiter.team === teamFilterPositionen) &&
        (filterFunkMitarbeiter ? mitarbeiter.funk : true) &&
        (filterRaeumungspositionMitarbeiter ? mitarbeiter.raeumungsposition : true) &&
        (filterElderMitarbeiter ? mitarbeiter.elder : true) &&
        (!searchTermMitarbeiter ||
            mitarbeiter.name.toLowerCase().includes(searchTermMitarbeiter.toLowerCase())
            // Alte Zuweisungsfelder sind nicht mehr direkt im Mitarbeiter-Objekt,
            // daher diese Suchlogik hier entfernt oder müsste angepasst werden,
            // um durch die Positionen und ihre Zuweisungen zu suchen.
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

    // Benachrichtigungslogik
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

    // Funktion, um den Benutzer zu den Browsereinstellungen zu leiten (hinweisend)
    const openNotificationSettingsHint = useCallback(() => {
        alert(
            'Um Benachrichtigungen zu deaktivieren oder zu verwalten, müssen Sie dies in den Einstellungen Ihres Browsers tun. ' +
            'Suchen Sie in den Browser-Einstellungen nach "Benachrichtigungen" oder "Website-Berechtigungen" und finden Sie diese Website, um die Berechtigung zu ändern.'
        );
    }, []);


    // Überprüft, ob eine Schicht in den nächsten 15 Minuten beginnt
    const isShiftApproachingNotificationTime = useCallback((shiftDay: string, shiftVon: string, notificationTimeWindowMinutes: number): boolean => {
        const now = new Date();
        const currentDayName = getDayName(now);

        // Prüfen, ob der Wochentag übereinstimmt
        if (shiftDay !== currentDayName) {
            return false;
        }

        const [shiftVonHours, shiftVonMinutes] = shiftVon.split(':').map(Number);
        const shiftStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), shiftVonHours, shiftVonMinutes, 0);

        const timeUntilShift = shiftStart.getTime() - now.getTime(); // Zeit in Millisekunden
        const timeUntilShiftMinutes = timeUntilShift / (1000 * 60); // Zeit in Minuten

        // Schicht beginnt in den nächsten 'notificationTimeWindowMinutes' Minuten, aber nicht in der Vergangenheit
        return timeUntilShiftMinutes <= notificationTimeWindowMinutes && timeUntilShiftMinutes > 0;
    }, []);

    // Effekt zur Überprüfung und zum Senden von Benachrichtigungen
    useEffect(() => {
        if (notificationPermission !== 'granted' || !dataLoaded) {
            return;
        }

        const checkAndSendNotifications = () => {
            // Alle favorisierten Mitarbeiter durchgehen
            favoritedMitarbeiter.forEach(favMitarbeiter => {
                // Für jeden favorisierten Mitarbeiter, alle zugewiesenen Positionen durchgehen
                positionenListe.forEach(pos => {
                    if (pos.assignments) {
                        Object.entries(pos.assignments).forEach(([timeSlotKey, assignedDetails]) => {
                            // Prüfen, ob die Zuweisung dem favorisierten Mitarbeiter gehört
                            if (assignedDetails && typeof assignedDetails === 'object' && 'mitarbeiterId' in assignedDetails && assignedDetails.mitarbeiterId === favMitarbeiter.mitarbeiterId) {

                                const [dayTag, timeSlotIndexStr] = timeSlotKey.split('-');
                                const timeSlotIndex = parseInt(timeSlotIndexStr, 10);

                                const dayDetails = pos.tags?.find(tag => tag.tag === dayTag);
                                if (dayDetails && dayDetails.timeSlots && dayDetails.timeSlots[timeSlotIndex]) {
                                    const timeSlot = dayDetails.timeSlots[timeSlotIndex];

                                    // Einzigartiger Schlüssel für diese spezifische Zuweisung, um Doppel-Benachrichtigungen zu vermeiden
                                    const uniqueShiftKey = `${pos.positionsId}-${timeSlotKey}-${favMitarbeiter.mitarbeiterId}`;

                                    if (isShiftApproachingNotificationTime(dayTag, timeSlot.von, 15) && !notifiedShiftKeys.has(uniqueShiftKey)) {
                                        // Benachrichtigung senden
                                        new Notification('Schicht-Erinnerung!', {
                                            body: `Lieber Bruder ${favMitarbeiter.name}, deine Schicht an Position ${pos.position} beginnt um ${timeSlot.von} Uhr.`,
                                            icon: '/path/to/your/icon.png' // Optional: Pfad zu einem App-Icon
                                        });

                                        // Schlüssel zur Liste der benachrichtigten Schichten hinzufügen
                                        setNotifiedShiftKeys(prev => new Set(prev).add(uniqueShiftKey));
                                    }
                                }
                            }
                        });
                    }
                });
            });
        };

        // Überprüfe alle 30 Sekunden auf anstehende Schichten
        const notificationInterval = setInterval(checkAndSendNotifications, 30 * 1000);

        return () => clearInterval(notificationInterval);
    }, [notificationPermission, dataLoaded, favoritedMitarbeiter, positionenListe, isShiftApproachingNotificationTime, notifiedShiftKeys]);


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
                {/* NEU: Benachrichtigungs-UI basierend auf dem Status */}
                {'Notification' in window && (
                    <>
                        {notificationPermission === 'default' && (
                            <button className="btn btn-secondary" onClick={requestNotificationPermission}>
                                Benachrichtigungen aktivieren
                            </button>
                        )}
                        {notificationPermission === 'granted' && (
                            <button className="btn btn-success" onClick={openNotificationSettingsHint}>
                                Benachrichtigungen aktiv (Verwalten)
                            </button>
                        )}
                        {notificationPermission === 'denied' && (
                            <button className="btn btn-error" onClick={openNotificationSettingsHint}>
                                Benachrichtigungen blockiert (Verwalten)
                            </button>
                        )}
                    </>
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
