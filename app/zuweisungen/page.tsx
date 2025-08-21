'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { doc, writeBatch, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/app/lib/firebase';
import { Position, Mitarbeiter, AssignmentDetails, TimeSlot } from '@/app/lib/types'; // Alle benötigten Interfaces importieren
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import getPositions from '@/app/lib/getPositions';
import AddPosition from "@/app/components/AddPosition";
import TeamFilter from "@/app/components/TeamFilter";
import SearchInput from "@/app/components/SearchInput";
import Pagination from "@/app/components/Pagination";
import {
    FunkIcon,
    RaeumungspositionIcon,
    ElderIcon,
    EditIcon,
    TrashIcon, ClipboardIcon
} from "@/app/components/Icons";
import LanguageFilter from "@/app/components/LanguageFilter";

const weekdays = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const ITEMS_PER_PAGE = 8;

export default function ZuweisungsSeite() {
    const [mitarbeiterListe, setMitarbeiterListe] = useState<Mitarbeiter[]>([]);
    const [positionen, setPositionen] = useState<Position[]>([]);
    // NEU: assignments State speichert nun AssignmentDetails-Objekte
    const [assignments, setAssignments] = useState<Record<string, Record<string, AssignmentDetails>>>({});
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [positionToEdit, setPositionToEdit] = useState<Position | null>(null);
    const [filter, setFilter] = useState<string>('');
    const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>('');
    const [filterFunkPositionen, setFilterFunkPositionen] = useState(false);
    const [filterRaeumungspositionen, setFilterRaeumungspositionen] = useState(false);
    const [filterElderPositionen, setFilterElderPositionen] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [languageFilter, setLanguageFilter] = useState<string>('');

    // NEU: States für das benutzerdefinierte Alert-Modal
    const [isAlertModalOpen, setIsAlertModalOpen] = useState(false);
    const [alertMessage, setAlertMessage] = useState('');

    const handleOpenAlertModal = useCallback((message: string) => {
        setAlertMessage(message);
        setIsAlertModalOpen(true);
    }, []);

    const handleCloseAlertModal = useCallback(() => {
        setIsAlertModalOpen(false);
        setAlertMessage('');
    }, []);


    useEffect(() => {
        // Lädt die gespeicherten Filter aus sessionStorage
        const savedLanguageFilter = sessionStorage.getItem('selectedLanguage');
        if (savedLanguageFilter) {
            setLanguageFilter(savedLanguageFilter);
        }
    }, []); // Läuft nur einmal beim Mounten

    useEffect(() => {
        getMitarbeiter(setMitarbeiterListe);
        getPositions(fetchedPositions => {
            setPositionen(fetchedPositions);
            // NEU: Initialisiere assignments mit AssignmentDetails-Objekten
            const initialAssignments: Record<string, Record<string, AssignmentDetails>> = {};
            fetchedPositions.forEach(p => {
                if (p.positionsId) { // Sicherstellen, dass positionsId existiert
                    const positionAssignments: Record<string, AssignmentDetails> = {};
                    if (p.assignments) { // p.assignments ist bereits Record<string, AssignmentDetails>
                        Object.entries(p.assignments).forEach(([timeSlotKey, details]) => {
                            // Stellen Sie sicher, dass details ein Objekt ist und mitarbeiterId hat, bevor es verwendet wird
                            if (details && typeof details === 'object' && 'mitarbeiterId' in details && details.mitarbeiterId) {
                                positionAssignments[timeSlotKey] = {
                                    mitarbeiterId: details.mitarbeiterId,
                                    parkausweisAbgegeben: details.parkausweisAbgegeben || false,
                                    parkausweisErhalten: details.parkausweisErhalten || false
                                };
                            }
                        });
                    }
                    // Nur hinzufügen, wenn es tatsächlich Zuweisungen gibt, um unnötige Einträge zu vermeiden
                    if (Object.keys(positionAssignments).length > 0) {
                        initialAssignments[p.positionsId] = positionAssignments;
                    }
                }
            });
            setAssignments(initialAssignments);
            setLoading(false);
        });

        return;
    }, []);

    const filteredPositionen = useMemo(() => {
        const searchTerm = filter.toLowerCase();
        return positionen.filter(pos => {
            const textMatch = pos.position?.toLowerCase().includes(searchTerm) || false;
            const teamMatch = !teamFilterPositionen || teamFilterPositionen === 'all' || (pos.team && pos.team === teamFilterPositionen);
            const funkMatch = filterFunkPositionen ? pos.funk : true;
            const raeumungMatch = filterRaeumungspositionen ? pos.raeumungsposition : true;
            const elderMatch = filterElderPositionen ? pos.elder : true;
            const languageMatch = !languageFilter || (pos.language === languageFilter);

            return textMatch && teamMatch && funkMatch && raeumungMatch && elderMatch && languageMatch;
        }).sort((a, b) => (a.position || '').localeCompare(b.position || ''));
    }, [positionen, filter, teamFilterPositionen, filterFunkPositionen, filterRaeumungspositionen, filterElderPositionen, languageFilter]);

    const totalPositions = filteredPositionen.length;
    const indexOfLastPosition = currentPage * ITEMS_PER_PAGE;
    const indexOfFirstPosition = indexOfLastPosition - ITEMS_PER_PAGE;
    const currentPositions = filteredPositionen.slice(indexOfFirstPosition, indexOfLastPosition);

    const paginate = (pageNumber: number) => {
        setCurrentPage(pageNumber);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    useEffect(() => {
        setCurrentPage(1);
    }, [filter, teamFilterPositionen, filterFunkPositionen, filterRaeumungspositionen, filterElderPositionen, languageFilter]);

    const getAvailableMitarbeiter = useCallback((
        position: Position,
        currentDay: string,
        // NEU: currentAssignments ist jetzt Record<string, Record<string, AssignmentDetails>>
        currentAssignments: Record<string, Record<string, AssignmentDetails>>,
        positionTimeSlot: TimeSlot // Typ TimeSlot
    ): { mitarbeiter: Mitarbeiter, languageMismatch: boolean, assignedShiftsCount: number }[] => {

        const filtered = mitarbeiterListe.filter(mitarbeiter => {
            const matchesCriteria =
                (!position.team || mitarbeiter.team === position.team) &&
                (!position.funk || mitarbeiter.funk) &&
                (!position.raeumungsposition || mitarbeiter.raeumungsposition) &&
                (!position.elder || mitarbeiter.elder);

            const mitarbeiterAvailabilityForDay = mitarbeiter.verfuegbareSchichten?.find(
                verfuegbarkeit => verfuegbarkeit.tag === currentDay
            );

            const isTimeSlotAvailable = mitarbeiterAvailabilityForDay?.timeSlots?.some(
                mitarbeiterTimeSlot => {
                    const positionStartMinutes = parseInt(positionTimeSlot.von.split(':')[0]) * 60 + parseInt(positionTimeSlot.von.split(':')[1]);
                    const positionEndMinutes = parseInt(positionTimeSlot.bis.split(':')[0]) * 60 + parseInt(positionTimeSlot.bis.split(':')[1]);
                    const mitarbeiterStartMinutes = parseInt(mitarbeiterTimeSlot.von.split(':')[0]) * 60 + parseInt(mitarbeiterTimeSlot.von.split(':')[1]);
                    const mitarbeiterEndMinutes = parseInt(mitarbeiterTimeSlot.bis.split(':')[0]) * 60 + parseInt(mitarbeiterTimeSlot.bis.split(':')[1]);

                    return positionStartMinutes >= mitarbeiterStartMinutes && positionEndMinutes <= mitarbeiterEndMinutes;
                }
            );

            let isAssignedToOverlappingSlot = false;
            // Iteriere über ALLE Positionen, um überlappende Zuweisungen für DIESEN Mitarbeiter zu prüfen
            positionen.forEach(p => {
                // Die aktuelle Position, die geprüft wird, ausschließen
                if (p.positionsId !== position.positionsId && p.positionsId && p.assignments) { // Zusätzliche Prüfung für positionsId
                    Object.entries(p.assignments).forEach(([otherTimeSlotKey, assignedDetails]) => {
                        // NEU: Zugriff auf mitarbeiterId innerhalb von AssignmentDetails
                        const assignedMitarbeiterId = assignedDetails?.mitarbeiterId; // Null-Check hinzugefügt
                        if (assignedMitarbeiterId === mitarbeiter.mitarbeiterId && otherTimeSlotKey.startsWith(currentDay)) {
                            const otherAssignedPosition = positionen.find(p_ => p_.positionsId === p.positionsId);
                            // Korrigierter Zugriff auf timeSlotIndex
                            const otherAssignedTimeSlot = otherAssignedPosition?.tags?.find(t => t.tag === currentDay)?.timeSlots?.[parseInt(otherTimeSlotKey.split('-')[1])];

                            if (otherAssignedTimeSlot) {
                                const posStartMin = parseInt(positionTimeSlot.von.split(':')[0]) * 60 + parseInt(positionTimeSlot.von.split(':')[1]);
                                const posEndMin = parseInt(positionTimeSlot.bis.split(':')[0]) * 60 + parseInt(positionTimeSlot.bis.split(':')[1]);
                                const otherStartMin = parseInt(otherAssignedTimeSlot.von.split(':')[0]) * 60 + parseInt(otherAssignedTimeSlot.von.split(':')[1]);
                                const otherEndMin = parseInt(otherAssignedTimeSlot.bis.split(':')[0]) * 60 + parseInt(otherAssignedTimeSlot.bis.split(':')[1]);

                                const overlaps = otherEndMin > posStartMin && otherStartMin < posEndMin;
                                if (overlaps) {
                                    isAssignedToOverlappingSlot = true;
                                }
                            }
                        }
                    });
                }
            });

            return matchesCriteria && isTimeSlotAvailable && !isAssignedToOverlappingSlot;
        });

        return filtered.map(mitarbeiter => {
            const languageMismatch = position.language && !mitarbeiter.languages?.includes(position.language);
            let assignedShiftsCount = 0;
            positionen.forEach(pos_ => {
                if (pos_.assignments && pos_.positionsId) { // Zusätzliche Prüfung für positionsId
                    Object.entries(pos_.assignments).forEach(([timeSlotKey_, assignedDetails_]) => {
                        // NEU: Zugriff auf mitarbeiterId innerhalb von AssignmentDetails
                        const assignedMitarbeiterId_ = assignedDetails_?.mitarbeiterId; // Null-Check hinzugefügt
                        if (assignedMitarbeiterId_ === mitarbeiter.mitarbeiterId && timeSlotKey_.startsWith(currentDay)) {
                            assignedShiftsCount++;
                        }
                    });
                }
            });
            return { mitarbeiter, languageMismatch: !!languageMismatch, assignedShiftsCount };
        });
    }, [mitarbeiterListe, positionen]);

    // NEU: handleAssignmentChange speichert jetzt AssignmentDetails-Objekte
    const handleAssignmentChange = async (positionsId: string, timeSlotKey: string, mitarbeiterId: string) => {
        try {
            const batch = writeBatch(db);
            const positionDocRef = doc(db, 'position', positionsId);

            // Holen der aktuellen AssignmentDetails für diesen Slot, falls vorhanden
            const existingDetails = assignments[positionsId]?.[timeSlotKey];

            let newAssignmentDetails: AssignmentDetails;
            if (mitarbeiterId === 'none' || mitarbeiterId === '') { // Auch bei leerem String als "none" behandeln
                newAssignmentDetails = { mitarbeiterId: '' }; // Zuweisung löschen
            } else {
                newAssignmentDetails = {
                    mitarbeiterId: mitarbeiterId,
                    // Vorhandene parkausweis-Status beibehalten, sonst auf false setzen
                    parkausweisAbgegeben: existingDetails?.parkausweisAbgegeben || false,
                    parkausweisErhalten: existingDetails?.parkausweisErhalten || false
                };
            }

            // Sicherstellen, dass die Zuweisungs-Map korrekt aktualisiert wird
            const newAssignmentsForPosition = {
                ...(assignments[positionsId] || {}), // Bestehende Zuweisungen dieser Position beibehalten
                [timeSlotKey]: newAssignmentDetails // Nur diesen spezifischen Slot aktualisieren
            };

            // Firebase akzeptiert keine leeren Objekte in Maps direkt, wenn AssignmentDetails komplett leer ist
            // Also, wenn mitarbeiterId leer ist, löschen wir den Key aus der Map, anstatt { mitarbeiterId: '' } zu speichern
            if (newAssignmentDetails.mitarbeiterId === '') {
                delete newAssignmentsForPosition[timeSlotKey];
            }


            batch.update(positionDocRef, { assignments: newAssignmentsForPosition });
            await batch.commit();

            // Aktualisiere den lokalen State
            setAssignments(prev => ({
                ...prev,
                [positionsId]: newAssignmentsForPosition,
            }));
        } catch (error) {
            console.error('Fehler beim Speichern der Zuweisung:', error);
            handleOpenAlertModal('Fehler beim Speichern der Zuweisung.');
        }
    };

    // NEU: Funktion zur zufälligen Zuweisung für alle Mitarbeiter (batch-weise)
    const handleRandomAssignment = useCallback(async () => {
        // Zwischenspeicher für alle potenziellen Zuweisungen in dieser Runde
        const assignmentsToAttempt: {
            position: Position;
            timeSlotKey: string;
            mitarbeiter: Mitarbeiter;
        }[] = [];

        // Map, um zu verfolgen, welchen Mitarbeiter an welchem Tag bereits eine Schicht in dieser Batch-Runde erhalten hat
        const assignedMitarbeiterDailyTracker = new Map<string, Set<string>>();
        // Set, um zu verfolgen, welche Slots bereits in diesem Batch zugewiesen wurden (verhindert Doppelzuweisung desselben Slots)
        const assignedSlotKeysInCurrentBatch = new Set<string>();

        // 1. Sammle alle unzugewiesenen Slots und ihre jeweils verfügbaren Mitarbeiter
        const allUnassignedSlotsWithAvailableMitarbeiter: {
            position: Position;
            timeSlot: TimeSlot;
            timeSlotKey: string;
            day: string; // Wochentag für leichten Zugriff
            mitarbeiterId: string; // Die spezifische mitarbeiterId, die diesen Slot besetzen kann
        }[] = [];

        for (const position of positionen) { // Iteriere über ALLE Positionen
            if (!position.positionsId || !position.tags) continue;
            // NEU: Räumungspositionen überspringen
            if (position.raeumungsposition) {
                continue;
            }

            position.tags.forEach(tag => {
                tag.timeSlots.forEach((ts, timeSlotIndex) => {
                    const timeSlotKey = `${tag.tag}-${timeSlotIndex}`;
                    const currentAssignmentDetails = assignments[position.positionsId as string]?.[timeSlotKey];

                    // Prüfen, ob der Slot UNZUGEWIESEN ist (keine mitarbeiterId oder leere mitarbeiterId)
                    if (!currentAssignmentDetails || !currentAssignmentDetails.mitarbeiterId) {
                        const availableMitarbeiterOptions = getAvailableMitarbeiter(position, tag.tag, assignments, ts);

                        // Filtere Mitarbeiter heraus, die einen Sprach-Mismatch haben, da diese eh nicht zugewiesen werden sollen
                        const trulyAvailableMitarbeiterOptions = availableMitarbeiterOptions.filter(item => !item.languageMismatch);

                        trulyAvailableMitarbeiterOptions.forEach(item => {
                            if (item.mitarbeiter.mitarbeiterId) {
                                allUnassignedSlotsWithAvailableMitarbeiter.push({
                                    position: position,
                                    timeSlot: ts,
                                    timeSlotKey: timeSlotKey,
                                    day: tag.tag,
                                    mitarbeiterId: item.mitarbeiter.mitarbeiterId
                                });
                            }
                        });
                    }
                });
            });
        }

        if (allUnassignedSlotsWithAvailableMitarbeiter.length === 0) {
            handleOpenAlertModal('Keine offenen Schichten gefunden, die zugewiesen werden können, oder keine passenden Mitarbeiter verfügbar. (Beachten Sie, dass Räumungspositionen nicht automatisch zugewiesen werden.)');
            return;
        }

        // 2. Erstelle eine zufällige Reihenfolge der Mitarbeiter für die Zuweisungsversuche
        const shuffledMitarbeiterList = [...mitarbeiterListe].sort(() => Math.random() - 0.5);

        // 3. Versuche, jedem Mitarbeiter EINE Schicht pro Tag zuzuweisen
        for (const mitarbeiter of shuffledMitarbeiterList) {
            if (!mitarbeiter.mitarbeiterId) continue;

            // Mische die Wochentage, um die Zuweisungsreihenfolge für jeden Mitarbeiter zufällig zu machen
            const shuffledWeekdays = [...weekdays].sort(() => Math.random() - 0.5);

            for (const day of shuffledWeekdays) {
                // Wenn der Mitarbeiter an diesem Tag bereits eine Schicht in diesem Batch bekommen hat, überspringen
                if (assignedMitarbeiterDailyTracker.get(mitarbeiter.mitarbeiterId)?.has(day)) {
                    continue;
                }

                // Finde alle unzugewiesenen Slots an diesem Tag, die dieser Mitarbeiter übernehmen könnte
                // und die noch nicht in diesem Batch zugewiesen wurden.
                const eligibleAndUnassignedSlotsOnThisDay = allUnassignedSlotsWithAvailableMitarbeiter.filter(slotData =>
                    slotData.mitarbeiterId === mitarbeiter.mitarbeiterId && // Dieser Mitarbeiter kann den Slot besetzen
                    slotData.day === day && // Slot ist an diesem Tag
                    !assignedSlotKeysInCurrentBatch.has(`${slotData.position.positionsId}-${slotData.timeSlotKey}`) // Slot ist noch nicht vergeben in dieser Runde
                );

                if (eligibleAndUnassignedSlotsOnThisDay.length > 0) {
                    // Wähle einen zufälligen Slot aus den passenden für diesen Tag aus
                    const randomSlotIndex = Math.floor(Math.random() * eligibleAndUnassignedSlotsOnThisDay.length);
                    const selectedSlot = eligibleAndUnassignedSlotsOnThisDay[randomSlotIndex];

                    assignmentsToAttempt.push({
                        position: selectedSlot.position,
                        timeSlotKey: selectedSlot.timeSlotKey,
                        mitarbeiter: mitarbeiter,
                    });

                    // Markiere diesen Mitarbeiter als an diesem Tag in diesem Batch zugewiesen
                    if (!assignedMitarbeiterDailyTracker.has(mitarbeiter.mitarbeiterId)) {
                        assignedMitarbeiterDailyTracker.set(mitarbeiter.mitarbeiterId, new Set());
                    }
                    assignedMitarbeiterDailyTracker.get(mitarbeiter.mitarbeiterId)?.add(day);

                    // Markiere diesen spezifischen Slot als in diesem Batch zugewiesen
                    assignedSlotKeysInCurrentBatch.add(`${selectedSlot.position.positionsId}-${selectedSlot.timeSlotKey}`);

                    // Da die Anforderung "jeden Tag eine Schicht" ist, kann der Mitarbeiter an diesem Tag
                    // in diesem Batch keine weitere Schicht bekommen. Wir gehen zum nächsten Tag über.
                }
            }
        }

        if (assignmentsToAttempt.length === 0) {
            handleOpenAlertModal('Es konnten keine weiteren Schichten in dieser Runde zugewiesen werden. Alle passenden, verfügbaren Mitarbeiter haben bereits eine Schicht an jedem passenden Tag in dieser Zuweisung erhalten oder es gibt keine unzugewiesenen Schichten (außer Räumungspositionen), die ihren Kriterien entsprechen.');
            return;
        }

        // 4. Führe die gesammelten Zuweisungen durch (Batch-Update)
        const batch = writeBatch(db);
        const localAssignmentsUpdates: Record<string, Record<string, AssignmentDetails>> = {};

        assignmentsToAttempt.forEach(({ position, timeSlotKey, mitarbeiter }) => {
            const positionDocRef = doc(db, 'position', position.positionsId as string);

            // Holen der aktuellen Zuweisungen dieser Position (von positions-State, da assignments-State nur IDs speichert, nicht das ganze Position-Objekt)
            const currentPositionData = positionen.find(p => p.positionsId === position.positionsId);
            const currentAssignmentsMap = currentPositionData?.assignments || {}; // <-- Greift auf das echte assignments-Feld der Position zu

            const newAssignmentDetails: AssignmentDetails = {
                mitarbeiterId: mitarbeiter.mitarbeiterId as string,
                parkausweisAbgegeben: false, // Standardwerte
                parkausweisErhalten: false
            };

            const updatedAssignmentsForPosition = {
                ...currentAssignmentsMap,
                [timeSlotKey]: newAssignmentDetails
            };

            batch.update(positionDocRef, { assignments: updatedAssignmentsForPosition });

            // Für die lokale State-Aktualisierung
            if (!localAssignmentsUpdates[position.positionsId as string]) {
                localAssignmentsUpdates[position.positionsId as string] = { ...(assignments[position.positionsId as string] || {}) };
            }
            localAssignmentsUpdates[position.positionsId as string][timeSlotKey] = newAssignmentDetails;
        });

        try {
            await batch.commit();

            // Aktualisiere den lokalen State nach erfolgreichem Batch-Commit
            setAssignments(prev => {
                const newState = { ...prev };
                for (const posId in localAssignmentsUpdates) {
                    newState[posId] = { ...(newState[posId] || {}), ...localAssignmentsUpdates[posId] };
                }
                return newState;
            });

            handleOpenAlertModal(`${assignmentsToAttempt.length} Schichte(n) erfolgreich zufällig zugewiesen. (Räumungspositionen wurden ignoriert.)`);
        } catch (error) {
            console.error("Fehler bei der zufälligen Zuweisung (Batch):", error);
            handleOpenAlertModal("Fehler bei der zufälligen Zuweisung.");
        }
    }, [positionen, mitarbeiterListe, assignments, getAvailableMitarbeiter, handleOpenAlertModal]);


    const handleClearPositionAssignments = async (positionsId: string) => {
        const confirmClear = window.confirm('Möchten Sie wirklich alle Zuweisungen für diese Position löschen?');
        if (!confirmClear) return;

        try {
            const positionDocRef = doc(db, 'position', positionsId);
            await updateDoc(positionDocRef, { assignments: {} }); // Alle Zuweisungen entfernen

            setAssignments(prev => {
                const newState = { ...prev };
                if (newState[positionsId]) {
                    newState[positionsId] = {}; // Leere die Zuweisungen lokal
                }
                return newState;
            });
            console.log(`Alle Zuweisungen für Position ${positionsId} erfolgreich gelöscht.`);
        } catch (error) {
            console.error('Fehler beim Löschen der Zuweisungen für die Position:', error);
            handleOpenAlertModal('Fehler beim Löschen der Zuweisungen für die Position.');
        }
    };


    const handleOpenModal = () => {
        setPositionToEdit(null);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setPositionToEdit(null);
    };

    const handleEditPosition = (position: Position) => {
        setPositionToEdit(position);
        setIsModalOpen(true);
    };

    const handleCopyPosition = (position: Position) => {
        const copiedPosition = { ...position, positionsId: undefined };
        setPositionToEdit(copiedPosition);
        setIsModalOpen(true);
    };

    const handleDeletePosition = async (positionToDelete: Position) => {
        const confirmDelete = window.confirm(`Möchten Sie die Position "${positionToDelete.position}" wirklich löschen?`);
        if (confirmDelete && positionToDelete.positionsId) {
            try {
                const positionDocRef = doc(db, 'position', positionToDelete.positionsId);
                await deleteDoc(positionDocRef);
                setPositionen(prev => prev.filter(p => p.positionsId !== positionToDelete.positionsId));
                setAssignments(prev => {
                    const newState = { ...prev };
                    delete newState[positionToDelete.positionsId as string];
                    return newState;
                });
            } catch (error) {
                console.error('Fehler beim Löschen der Position:', error);
                handleOpenAlertModal('Fehler beim Löschen der Position');
            }
        }
    };

    const handlePositionUpdated = (updatedPosition: Position) => {
        setPositionen(prev => prev.map(p => p.positionsId === updatedPosition.positionsId ? updatedPosition : p));
        // Modal schließen
        setIsModalOpen(false);
    };

    const handlePositionAdded = () => {
        // Nach dem Hinzufügen einer Position die Positionen neu laden
        getPositions(fetchedPositions => {
            setPositionen(fetchedPositions);
            setLoading(false);
        });
        setIsModalOpen(false);
    };

    if (loading) {
        return <div className="flex justify-center items-center h-screen"><span className="loading loading-spinner loading-lg"></span></div>;
    }

    return (
        <div className="p-4 bg-base-200 min-h-screen">
            <h1 className="text-3xl font-bold mb-6">Mitarbeiter zu Positionen zuweisen</h1>
            <div className='flex flex-wrap gap-4 items-center mb-4'>
                <button className='btn btn-primary' onClick={handleOpenModal}>
                    Neue Position hinzufügen
                </button>
                <SearchInput
                    searchTerm={filter}
                    setSearchTerm={setFilter}
                    placeholder='Position suchen ...'
                />
                <TeamFilter
                    filterValue={teamFilterPositionen}
                    onChange={setTeamFilterPositionen}
                />
                <LanguageFilter
                    filterValue={languageFilter}
                    onChange={setLanguageFilter}
                />
                {/* NEU: Button für zufällige Zuweisung */}
                <button className='btn btn-secondary' onClick={handleRandomAssignment}>
                    Schichten automatisch zuweisen
                </button>
            </div>
            <div className='flex flex-wrap gap-4 items-center mb-4'>
                <label className='flex items-center gap-1'>
                    <input
                        type='checkbox'
                        className='checkbox checkbox-success bg-white'
                        checked={filterFunkPositionen}
                        onChange={(e) => setFilterFunkPositionen(e.target.checked)}
                    />
                    <FunkIcon/> Funk
                </label>
                <label className='flex items-center gap-1'>
                    <input
                        type='checkbox'
                        className='checkbox checkbox-warning bg-white'
                        checked={filterRaeumungspositionen}
                        onChange={(e) => setFilterRaeumungspositionen(e.target.checked)}
                    />
                    <RaeumungspositionIcon/> Räumung
                </label>
                <label className='flex items-center gap-1'>
                    <input
                        type='checkbox'
                        className='checkbox checkbox-info bg-white'
                        checked={filterElderPositionen}
                        onChange={(e) => setFilterElderPositionen(e.target.checked)}
                    />
                    <ElderIcon /> Älteste
                </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {currentPositions.length > 0 ? (
                    currentPositions.map(position => {
                        // Berechnung der unzugewiesenen Schichten
                        const totalTimeSlots = position.tags?.reduce((sum, tag) => sum + (tag.timeSlots?.length || 0), 0) || 0;
                        // Count assignments with a non-empty mitarbeiterId
                        const assignedTimeSlots = Object.values(assignments[position.positionsId as string] || {}).filter(detail => detail.mitarbeiterId).length;
                        const unassignedCount = totalTimeSlots - assignedTimeSlots;

                        return (
                            <div key={position.positionsId} className="relative">
                                <div className="card bg-base-100 shadow-xl rounded-lg overflow-hidden">
                                    <div className="card-body">
                                        <div className="flex justify-between items-center mb-2">
                                            <h2 className="card-title">{position.position}</h2>
                                            <div className="flex gap-1">
                                                {unassignedCount > 0 && (
                                                    <div className="badge badge-xl badge-warning"
                                                         title={`${unassignedCount} offene Schichten`}
                                                    >
                                                        {unassignedCount}
                                                    </div>
                                                )}
                                                <button className="btn btn-sm" onClick={() => handleEditPosition(position)}>
                                                    <EditIcon/>
                                                </button>
                                                <button className="btn btn-sm btn-info" onClick={() => handleCopyPosition(position)}>
                                                    <ClipboardIcon/>
                                                </button>
                                                <button className="btn btn-sm btn-error" onClick={() => handleDeletePosition(position)}>
                                                    <TrashIcon/>
                                                </button>
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap gap-2 mt-2">
                                            {position.team && <span className="badge badge-primary">Team: {position.team}</span>}
                                            {position.language && <span className="badge badge-primary">Sprache: {position.language}</span>}
                                            {position.funk && <FunkIcon/>}
                                            {position.raeumungsposition && <RaeumungspositionIcon/>}
                                            {position.elder && <ElderIcon/>}
                                        </div>
                                        <div className="mt-4">
                                            {position.tags && position.tags
                                                .sort((a, b) => weekdays.indexOf(a.tag) - weekdays.indexOf(b.tag))
                                                .map((tag, tagIndex) => (
                                                    <div key={tagIndex} className="mb-4">
                                                        <p className="font-semibold text-lg">{tag.tag}</p>
                                                        {tag.timeSlots.map((ts, timeSlotIndex) => {
                                                            const timeSlotKey = `${tag.tag}-${timeSlotIndex}`;
                                                            // NEU: currentAssignmentDetails ist jetzt ein AssignmentDetails-Objekt
                                                            const currentAssignmentDetails = assignments[position.positionsId as string]?.[timeSlotKey];
                                                            // Der Wert für das Select-Feld ist die mitarbeiterId oder 'none'
                                                            const selectValue = currentAssignmentDetails?.mitarbeiterId || 'none';

                                                            const availableMitarbeiter = getAvailableMitarbeiter(position, tag.tag, assignments, ts);

                                                            return (
                                                                <div key={timeSlotIndex} className="mb-2">
                                                                    <p className="text-sm text-gray-500">{ts.von} - {ts.bis}</p>
                                                                    <select
                                                                        className="select select-bordered w-full"
                                                                        value={selectValue} // Verwende mitarbeiterId als Wert
                                                                        onChange={(e) => handleAssignmentChange(position.positionsId as string, timeSlotKey, e.target.value)}
                                                                    >
                                                                        <option value="none">Keine Zuweisung</option>
                                                                        {availableMitarbeiter.map(item => (
                                                                            <option
                                                                                key={item.mitarbeiter.mitarbeiterId}
                                                                                value={item.mitarbeiter.mitarbeiterId}
                                                                            >
                                                                                {item.mitarbeiter.name}{item.assignedShiftsCount > 0 && ` (${item.assignedShiftsCount} Schicht${item.assignedShiftsCount !== 1 ? 'en' : ''})`}{item.languageMismatch && ' ⚠️ Sprache'}
                                                                            </option>
                                                                        ))}
                                                                        {/* Option für aktuell zugewiesenen Mitarbeiter, wenn er nicht mehr verfügbar ist */}
                                                                        {selectValue !== 'none' && !availableMitarbeiter.find(m => m.mitarbeiter.mitarbeiterId === selectValue) && (
                                                                            <option
                                                                                value={selectValue}
                                                                                disabled
                                                                            >
                                                                                (Aktuell: {mitarbeiterListe.find(m => m.mitarbeiterId === selectValue)?.name})
                                                                            </option>
                                                                        )}
                                                                    </select>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                ))}
                                        </div>
                                        {position.positionsId && (
                                            <div className="mt-4 flex justify-end">
                                                <button
                                                    className="btn btn-error btn-sm"
                                                    onClick={() => handleClearPositionAssignments(position.positionsId as string)}
                                                >
                                                    Alle Mitarbeiter für diese Position entfernen
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                ) : (
                    <div className="col-span-full text-center py-8">
                        {positionen.length === 0 ? 'Noch keine Positionen vorhanden.' : 'Keine passenden Positionen gefunden.'}
                    </div>
                )}
            </div>

            {totalPositions > ITEMS_PER_PAGE && (
                <div className='mt-4 flex justify-center'>
                    <Pagination
                        itemsPerPage={ITEMS_PER_PAGE}
                        totalItems={totalPositions}
                        paginate={paginate}
                        currentPage={currentPage}
                    />
                </div>
            )}

            {isModalOpen && (
                <AddPosition
                    isOpen={isModalOpen}
                    onClose={handleCloseModal}
                    initialPosition={positionToEdit}
                    onPositionAdded={handlePositionAdded}
                    onPositionUpdated={handlePositionUpdated}
                    onPositionDeleted={() => {}}
                />
            )}

            {/* NEU: Benutzerdefiniertes Alert-Modal */}
            {isAlertModalOpen && (
                <div className="fixed inset-0 bg-base-300/60 flex items-center justify-center z-50 p-4">
                    <div className="bg-base-200 rounded-lg shadow-xl p-6 max-w-sm w-full">
                        <h3 className="font-bold text-lg mb-4">Hinweis</h3>
                        <p className="mb-4">{alertMessage}</p>
                        <div className="modal-action justify-end">
                            <button className="btn btn-primary" onClick={handleCloseAlertModal}>Schließen</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
