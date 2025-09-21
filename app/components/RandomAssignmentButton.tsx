'use client';

import React, { useCallback } from 'react';
import { writeBatch, doc } from 'firebase/firestore';
import { db } from '@/app/lib/firebase';
import {
    Mitarbeiter,
    Position,
    AssignmentDetails,
    TimeSlot,
} from '@/app/lib/types';

const weekdays = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

interface RandomAssignmentButtonProps {
    positionen: Position[];
    mitarbeiterListe: Mitarbeiter[];
    assignments: Record<string, Record<string, AssignmentDetails>>;
    setAssignmentsAction: React.Dispatch<React.SetStateAction<Record<string, Record<string, AssignmentDetails>>>>;
    handleOpenAlertModalAction: (message: string) => void;
}

export default function RandomAssignmentButton({
                                                   positionen,
                                                   mitarbeiterListe,
                                                   assignments,
                                                   setAssignmentsAction,
                                                   handleOpenAlertModalAction,
                                               }: RandomAssignmentButtonProps) {

    const getAvailableMitarbeiter = useCallback((
        position: Position,
        currentDay: string,
        positionTimeSlot: TimeSlot
    ): { mitarbeiter: Mitarbeiter; languageMismatch: boolean; assignedShiftsCount: number }[] => {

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
                    const positionStartMinutes =
                        parseInt(positionTimeSlot.von.split(':')[0]) * 60 +
                        parseInt(positionTimeSlot.von.split(':')[1]);
                    const positionEndMinutes =
                        parseInt(positionTimeSlot.bis.split(':')[0]) * 60 +
                        parseInt(positionTimeSlot.bis.split(':')[1]);
                    const mitarbeiterStartMinutes =
                        parseInt(mitarbeiterTimeSlot.von.split(':')[0]) * 60 +
                        parseInt(mitarbeiterTimeSlot.von.split(':')[1]);
                    const mitarbeiterEndMinutes =
                        parseInt(mitarbeiterTimeSlot.bis.split(':')[0]) * 60 +
                        parseInt(mitarbeiterTimeSlot.bis.split(':')[1]);

                    return (
                        positionStartMinutes >= mitarbeiterStartMinutes &&
                        positionEndMinutes <= mitarbeiterEndMinutes
                    );
                }
            );

            let isAssignedToOverlappingSlot = false;
            positionen.forEach(p => {
                if (p.positionsId !== position.positionsId && p.positionsId && p.assignments) {
                    Object.entries(p.assignments).forEach(([otherTimeSlotKey, assignedDetails]) => {
                        const assignedMitarbeiterId = assignedDetails?.mitarbeiterId;
                        if (assignedMitarbeiterId === mitarbeiter.mitarbeiterId && otherTimeSlotKey.startsWith(currentDay)) {
                            const otherAssignedPosition = positionen.find(p_ => p_.positionsId === p.positionsId);
                            const otherAssignedTimeSlot = otherAssignedPosition?.tags
                                ?.find(t => t.tag === currentDay)
                                ?.timeSlots?.[parseInt(otherTimeSlotKey.split('-')[1])];

                            if (otherAssignedTimeSlot) {
                                const posStartMin =
                                    parseInt(positionTimeSlot.von.split(':')[0]) * 60 +
                                    parseInt(positionTimeSlot.von.split(':')[1]);
                                const posEndMin =
                                    parseInt(positionTimeSlot.bis.split(':')[0]) * 60 +
                                    parseInt(positionTimeSlot.bis.split(':')[1]);
                                const otherStartMin =
                                    parseInt(otherAssignedTimeSlot.von.split(':')[0]) * 60 +
                                    parseInt(otherAssignedTimeSlot.von.split(':')[1]);
                                const otherEndMin =
                                    parseInt(otherAssignedTimeSlot.bis.split(':')[0]) * 60 +
                                    parseInt(otherAssignedTimeSlot.bis.split(':')[1]);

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
            // Hier zählen wir, wie viele Schichten der Mitarbeiter schon an diesem Tag hat:
            let assignedShiftsCount = 0;
            positionen.forEach(pos_ => {
                if (pos_.assignments && pos_.positionsId) {
                    Object.entries(pos_.assignments).forEach(([timeSlotKey_, assignedDetails_]) => {
                        const assignedMitarbeiterId_ = assignedDetails_?.mitarbeiterId;
                        if (assignedMitarbeiterId_ === mitarbeiter.mitarbeiterId && timeSlotKey_.startsWith(currentDay)) {
                            assignedShiftsCount++;
                        }
                    });
                }
            });

            const languageMismatch = !!(position.language && !mitarbeiter.languages?.includes(position.language));

            return {
                mitarbeiter,
                languageMismatch,
                assignedShiftsCount
            };
        });
    }, [mitarbeiterListe, positionen]);


    const handleRandomAssignment = useCallback(async () => {
        const assignmentsToAttempt: {
            position: Position;
            timeSlotKey: string;
            mitarbeiter: Mitarbeiter;
        }[] = [];

        const assignedMitarbeiterDailyCount = new Map<string, Map<string, number>>();
        const assignedSlotKeysInCurrentBatch = new Set<string>();

        const allUnassignedSlotsWithAvailableMitarbeiter: {
            position: Position;
            timeSlot: TimeSlot;
            timeSlotKey: string;
            day: string;
            mitarbeiter: Mitarbeiter;
            assignedShiftsCount: number;
        }[] = [];

        // Zuerst alle offenen Slots sammeln
        for (const position of positionen) {
            if (!position.positionsId || !position.tags) continue;
            if (position.raeumungsposition) {
                continue;
            }

            for (const tag of position.tags) {
                const day = tag.tag;
                for (let timeSlotIndex = 0; timeSlotIndex < tag.timeSlots.length; timeSlotIndex++) {
                    const ts = tag.timeSlots[timeSlotIndex];
                    const timeSlotKey = `${day}-${timeSlotIndex}`;

                    const currentAssignmentDetails = assignments[position.positionsId]?.[timeSlotKey];
                    if (currentAssignmentDetails && currentAssignmentDetails.mitarbeiterId) {
                        continue; // schon belegt
                    }

                    const availableMitarbeiterOptions = getAvailableMitarbeiter(position, day, ts);

                    for (const item of availableMitarbeiterOptions) {
                        const { mitarbeiter, languageMismatch, assignedShiftsCount } = item;
                        if (!mitarbeiter.mitarbeiterId) continue;
                        if (languageMismatch) continue;
                        if (assignedShiftsCount >= 2) continue; // **Hier: maximal 2 Schichten pro Tag**

                        allUnassignedSlotsWithAvailableMitarbeiter.push({
                            position,
                            timeSlot: ts,
                            timeSlotKey,
                            day,
                            mitarbeiter,
                            assignedShiftsCount
                        });
                    }
                }
            }
        }

        if (allUnassignedSlotsWithAvailableMitarbeiter.length === 0) {
            handleOpenAlertModalAction('Keine offenen Schichten gefunden, die zugewiesen werden können, oder keine passenden Mitarbeiter verfügbar. (Beachten Sie, dass Räumungspositionen nicht automatisch zugewiesen werden.)');
            return;
        }

        // Mischen der Mitarbeiterliste, damit die Zuweisung zufällig wirkt
        const shuffledMitarbeiterList = [...mitarbeiterListe].sort(() => Math.random() - 0.5);

        for (const mitarbeiter of shuffledMitarbeiterList) {
            if (!mitarbeiter.mitarbeiterId) continue;

            // Mischen der Tage
            const shuffledWeekdays = [...weekdays].sort(() => Math.random() - 0.5);

            for (const day of shuffledWeekdays) {
                // Zähler holen
                const dayCountMap = assignedMitarbeiterDailyCount.get(mitarbeiter.mitarbeiterId) || new Map<string, number>();
                const currentCount = dayCountMap.get(day) || 0;

                if (currentCount >= 2) {
                    continue; // schon zwei Schichten an diesem Tag
                }

                // passende Slots für diesen Mitarbeiter & Tag
                const eligibleSlots = allUnassignedSlotsWithAvailableMitarbeiter.filter(slot =>
                    slot.mitarbeiter.mitarbeiterId === mitarbeiter.mitarbeiterId &&
                    slot.day === day &&
                    !assignedSlotKeysInCurrentBatch.has(`${slot.position.positionsId}-${slot.timeSlotKey}`)
                );

                if (eligibleSlots.length > 0) {
                    const randomIndex = Math.floor(Math.random() * eligibleSlots.length);
                    const selected = eligibleSlots[randomIndex];

                    // Zuweisung vorbereiten
                    assignmentsToAttempt.push({
                        position: selected.position,
                        timeSlotKey: selected.timeSlotKey,
                        mitarbeiter: mitarbeiter,
                    });

                    // Zähler aktualisieren
                    dayCountMap.set(day, currentCount + 1);
                    assignedMitarbeiterDailyCount.set(mitarbeiter.mitarbeiterId, dayCountMap);

                    assignedSlotKeysInCurrentBatch.add(`${selected.position.positionsId}-${selected.timeSlotKey}`);
                }
            }
        }

        if (assignmentsToAttempt.length === 0) {
            handleOpenAlertModalAction('Es konnten keine weiteren Schichten in dieser Runde zugewiesen werden. Alle passenden, verfügbaren Mitarbeiter haben bereits 2 Schichten an jedem passenden Tag erhalten oder es gibt keine unzugewiesenen Schichten (außer Räumungspositionen), die ihren Kriterien entsprechen.');
            return;
        }

        const batch = writeBatch(db);
        const localAssignmentsUpdates: Record<string, Record<string, AssignmentDetails>> = {};

        assignmentsToAttempt.forEach(({ position, timeSlotKey, mitarbeiter }) => {
            const positionDocRef = doc(db, 'position', position.positionsId as string);

            const currentPositionData = positionen.find(p => p.positionsId === position.positionsId);
            const currentAssignmentsMap = currentPositionData?.assignments || {};

            const newAssignmentDetails: AssignmentDetails = {
                mitarbeiterId: mitarbeiter.mitarbeiterId as string,
                parkausweisAbgegeben: false,
                parkausweisErhalten: false
            };

            const updatedAssignmentsForPosition = {
                ...currentAssignmentsMap,
                [timeSlotKey]: newAssignmentDetails
            };

            batch.update(positionDocRef, { assignments: updatedAssignmentsForPosition });

            if (!localAssignmentsUpdates[position.positionsId as string]) {
                localAssignmentsUpdates[position.positionsId as string] = { ...(assignments[position.positionsId as string] || {}) };
            }
            localAssignmentsUpdates[position.positionsId as string][timeSlotKey] = newAssignmentDetails;
        });

        try {
            await batch.commit();

            setAssignmentsAction(prev => {
                const newState = { ...prev };
                for (const posId in localAssignmentsUpdates) {
                    newState[posId] = { ...(newState[posId] || {}), ...localAssignmentsUpdates[posId] };
                }
                return newState;
            });

            handleOpenAlertModalAction(`${assignmentsToAttempt.length} Schichte(n) erfolgreich zugewiesen. (Räumungspositionen wurden ignoriert.)`);
        } catch (error) {
            console.error("Fehler bei der zufälligen Zuweisung (Batch):", error);
            handleOpenAlertModalAction("Fehler bei der zufälligen Zuweisung.");
        }
    }, [
        positionen,
        mitarbeiterListe,
        assignments,
        getAvailableMitarbeiter,
        handleOpenAlertModalAction,
        setAssignmentsAction
    ]);

    return (
        <button
            className='btn btn-secondary'
            onClick={handleRandomAssignment}
            aria-label="Schichten automatisch zuweisen"
        >
            Automatisch zuweisen
        </button>
    );
}
