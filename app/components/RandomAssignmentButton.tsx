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
    etAssignmentsAction: React.Dispatch<React.SetStateAction<Record<string, Record<string, AssignmentDetails>>>>;
    handleOpenAlertModalAction: (message: string) => void;
}

export default function RandomAssignmentButton({
                                                   positionen,
                                                   mitarbeiterListe,
                                                   assignments,
                                                   etAssignmentsAction,
                                                   handleOpenAlertModalAction,
                                               }: RandomAssignmentButtonProps) {

    // Hilfsfunktion, die aus dem Originalcode übernommen wurde
    const getAvailableMitarbeiter = useCallback((
        position: Position,
        currentDay: string,
        positionTimeSlot: TimeSlot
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
            positionen.forEach(p => {
                if (p.positionsId !== position.positionsId && p.positionsId && p.assignments) {
                    Object.entries(p.assignments).forEach(([otherTimeSlotKey, assignedDetails]) => {
                        const assignedMitarbeiterId = assignedDetails?.mitarbeiterId;
                        if (assignedMitarbeiterId === mitarbeiter.mitarbeiterId && otherTimeSlotKey.startsWith(currentDay)) {
                            const otherAssignedPosition = positionen.find(p_ => p_.positionsId === p.positionsId);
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
                if (pos_.assignments && pos_.positionsId) {
                    Object.entries(pos_.assignments).forEach(([timeSlotKey_, assignedDetails_]) => {
                        const assignedMitarbeiterId_ = assignedDetails_?.mitarbeiterId;
                        if (assignedMitarbeiterId_ === mitarbeiter.mitarbeiterId && timeSlotKey_.startsWith(currentDay)) {
                            assignedShiftsCount++;
                        }
                    });
                }
            });
            return { mitarbeiter, languageMismatch: !!languageMismatch, assignedShiftsCount };
        });
    }, [mitarbeiterListe, positionen]);


    const handleRandomAssignment = useCallback(async () => {
        const assignmentsToAttempt: {
            position: Position;
            timeSlotKey: string;
            mitarbeiter: Mitarbeiter;
        }[] = [];

        const assignedMitarbeiterDailyTracker = new Map<string, Set<string>>();
        const assignedSlotKeysInCurrentBatch = new Set<string>();

        const allUnassignedSlotsWithAvailableMitarbeiter: {
            position: Position;
            timeSlot: TimeSlot;
            timeSlotKey: string;
            day: string;
            mitarbeiterId: string;
        }[] = [];

        for (const position of positionen) {
            if (!position.positionsId || !position.tags) continue;
            if (position.raeumungsposition) {
                continue;
            }

            position.tags.forEach(tag => {
                tag.timeSlots.forEach((ts, timeSlotIndex) => {
                    const timeSlotKey = `${tag.tag}-${timeSlotIndex}`;
                    const currentAssignmentDetails = assignments[position.positionsId as string]?.[timeSlotKey];

                    if (!currentAssignmentDetails || !currentAssignmentDetails.mitarbeiterId) {
                        const availableMitarbeiterOptions = getAvailableMitarbeiter(position, tag.tag, ts);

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
            handleOpenAlertModalAction('Keine offenen Schichten gefunden, die zugewiesen werden können, oder keine passenden Mitarbeiter verfügbar. (Beachten Sie, dass Räumungspositionen nicht automatisch zugewiesen werden.)');
            return;
        }

        const shuffledMitarbeiterList = [...mitarbeiterListe].sort(() => Math.random() - 0.5);

        for (const mitarbeiter of shuffledMitarbeiterList) {
            if (!mitarbeiter.mitarbeiterId) continue;

            const shuffledWeekdays = [...weekdays].sort(() => Math.random() - 0.5);

            for (const day of shuffledWeekdays) {
                if (assignedMitarbeiterDailyTracker.get(mitarbeiter.mitarbeiterId)?.has(day)) {
                    continue;
                }

                const eligibleAndUnassignedSlotsOnThisDay = allUnassignedSlotsWithAvailableMitarbeiter.filter(slotData =>
                    slotData.mitarbeiterId === mitarbeiter.mitarbeiterId &&
                    slotData.day === day &&
                    !assignedSlotKeysInCurrentBatch.has(`${slotData.position.positionsId}-${slotData.timeSlotKey}`)
                );

                if (eligibleAndUnassignedSlotsOnThisDay.length > 0) {
                    const randomSlotIndex = Math.floor(Math.random() * eligibleAndUnassignedSlotsOnThisDay.length);
                    const selectedSlot = eligibleAndUnassignedSlotsOnThisDay[randomSlotIndex];

                    assignmentsToAttempt.push({
                        position: selectedSlot.position,
                        timeSlotKey: selectedSlot.timeSlotKey,
                        mitarbeiter: mitarbeiter,
                    });

                    if (!assignedMitarbeiterDailyTracker.has(mitarbeiter.mitarbeiterId)) {
                        assignedMitarbeiterDailyTracker.set(mitarbeiter.mitarbeiterId, new Set());
                    }
                    assignedMitarbeiterDailyTracker.get(mitarbeiter.mitarbeiterId)?.add(day);

                    assignedSlotKeysInCurrentBatch.add(`${selectedSlot.position.positionsId}-${selectedSlot.timeSlotKey}`);
                }
            }
        }

        if (assignmentsToAttempt.length === 0) {
            handleOpenAlertModalAction('Es konnten keine weiteren Schichten in dieser Runde zugewiesen werden. Alle passenden, verfügbaren Mitarbeiter haben bereits eine Schicht an jedem passenden Tag in dieser Zuweisung erhalten oder es gibt keine unzugewiesenen Schichten (außer Räumungspositionen), die ihren Kriterien entsprechen.');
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

            etAssignmentsAction(prev => {
                const newState = { ...prev };
                for (const posId in localAssignmentsUpdates) {
                    newState[posId] = { ...(newState[posId] || {}), ...localAssignmentsUpdates[posId] };
                }
                return newState;
            });

            handleOpenAlertModalAction(`${assignmentsToAttempt.length} Schichte(n) erfolgreich zufällig zugewiesen. (Räumungspositionen wurden ignoriert.)`);
        } catch (error) {
            console.error("Fehler bei der zufälligen Zuweisung (Batch):", error);
            handleOpenAlertModalAction("Fehler bei der zufälligen Zuweisung.");
        }
    }, [positionen, mitarbeiterListe, assignments, getAvailableMitarbeiter, handleOpenAlertModalAction, etAssignmentsAction]);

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