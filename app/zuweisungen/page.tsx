'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { doc, writeBatch } from 'firebase/firestore';
import { db } from '@/app/lib/firebase';
import { Position, Mitarbeiter } from '@/app/lib/types';
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import getPositions from '@/app/lib/getPositions';
import AddPosition from "@/app/components/AddPosition";

const weekdays = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

export default function ZuweisungsSeite() {
    const [mitarbeiterListe, setMitarbeiterListe] = useState<Mitarbeiter[]>([]);
    const [positionen, setPositionen] = useState<Position[]>([]);
    const [assignments, setAssignments] = useState<Record<string, Record<string, string>>>({});
    const [loading, setLoading] = useState(true);
    // NEU: States für das Bearbeitungsmodal
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [positionToEdit, setPositionToEdit] = useState<Position | null>(null);

    useEffect(() => {
        const unsubscribeMitarbeiter = getMitarbeiter(setMitarbeiterListe);
        const unsubscribePositionen = getPositions(fetchedPositions => {
            setPositionen(fetchedPositions);
            const initialAssignments: Record<string, Record<string, string>> = {};
            fetchedPositions.forEach(p => {
                const positionAssignments: Record<string, string> = {};

                // Korrektur: Wir stellen sicher, dass p.assignments existiert und vom richtigen Typ ist.
                // Die neue Logik initialisiert die Zuweisungen korrekt.
                if (p.assignments && typeof p.assignments === 'object') {
                    Object.entries(p.assignments).forEach(([timeSlotKey, mitarbeiterId]) => {
                        if (mitarbeiterId) {
                            positionAssignments[timeSlotKey] = mitarbeiterId as string;
                        }
                    });
                }

                if (Object.keys(positionAssignments).length > 0) {
                    initialAssignments[p.positionsId as string] = positionAssignments;
                }
            });
            setAssignments(initialAssignments);
            setLoading(false);
        });

        return () => {
            unsubscribeMitarbeiter();
            unsubscribePositionen();
        };
    }, []);

    const getAvailableMitarbeiter = useCallback((
        position: Position,
        currentDay: string,
        currentAssignments: Record<string, Record<string, string>>
    ): { mitarbeiter: Mitarbeiter, languageMismatch: boolean }[] => {
        const assignedMitarbeiterIdsForDay = new Set<string>();
        Object.values(currentAssignments).forEach(posAssignments => {
            Object.entries(posAssignments).forEach(([timeSlotKey, mitarbeiterId]) => {
                const dayFromKey = timeSlotKey.split('-')[0];
                if (dayFromKey === currentDay) {
                    assignedMitarbeiterIdsForDay.add(mitarbeiterId);
                }
            });
        });

        const filtered = mitarbeiterListe.filter(mitarbeiter => {
            const matchesCriteria =
                (!position.team || mitarbeiter.team === position.team) &&
                (!position.funk || mitarbeiter.funk) &&
                (!position.raeumungsposition || mitarbeiter.raeumungsposition) &&
                (!position.elder || mitarbeiter.elder);

            const isAvailable = (mitarbeiter.verfuegbareSchichten || []).some(
                verfuegbarkeit => verfuegbarkeit.tag === currentDay
            );

            const isAssignedElsewhere = assignedMitarbeiterIdsForDay.has(mitarbeiter.mitarbeiterId as string);

            return matchesCriteria && isAvailable && !isAssignedElsewhere;
        });

        return filtered.map(mitarbeiter => {
            const languageMismatch = position.language && !mitarbeiter.languages?.includes(position.language);
            return { mitarbeiter, languageMismatch: !!languageMismatch };
        });
    }, [mitarbeiterListe]);

    const handleAssignmentChange = async (positionsId: string, timeSlotKey: string, mitarbeiterId: string) => {
        const newAssignment = mitarbeiterId === 'none' ? '' : mitarbeiterId;

        try {
            const batch = writeBatch(db);
            const positionDocRef = doc(db, 'position', positionsId);

            const newAssignmentsForPosition = {
                ...(assignments[positionsId] || {}),
                [timeSlotKey]: newAssignment
            };

            batch.update(positionDocRef, { assignments: newAssignmentsForPosition });
            await batch.commit();

            setAssignments(prev => ({
                ...prev,
                [positionsId]: newAssignmentsForPosition,
            }));
        } catch (error) {
            console.error('Fehler beim Speichern der Zuweisung:', error);
        }
    };

    // NEU: Funktionen zur Steuerung des Modals
    const handleEditPosition = (position: Position) => {
        setPositionToEdit(position);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setPositionToEdit(null); // Bearbeitungs-State zurücksetzen
    };

    const handlePositionUpdated = (updatedPosition: Position) => {
        setPositionen(prev => prev.map(p => p.positionsId === updatedPosition.positionsId ? updatedPosition : p));
    };

    const handlePositionDeleted = (deletedPositionId: string) => {
        setPositionen(prev => prev.filter(p => p.positionsId !== deletedPositionId));
    };

    if (loading) {
        return <div className="flex justify-center items-center h-screen"><span className="loading loading-spinner loading-lg"></span></div>;
    }

    return (
        <div className="p-4 bg-base-200 min-h-screen">
            <h1 className="text-3xl font-bold mb-6">Mitarbeiter zu Positionen zuweisen</h1>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {positionen.map(position => (
                    <div key={position.positionsId} className="card bg-base-100 shadow-xl rounded-lg overflow-hidden">
                        <div className="card-body">
                            <div className="flex justify-between items-center mb-2">
                                <h2 className="card-title text-xl">{position.position}</h2>
                                {/* NEU: Bearbeiten-Button */}
                                <button
                                    className="btn btn-sm btn-ghost"
                                    onClick={() => handleEditPosition(position)}
                                >
                                    Bearbeiten
                                </button>
                            </div>
                            <p className="text-sm text-gray-500">Team: {position.team}</p>
                            <div className="flex flex-wrap gap-2 mt-2">
                                {position.funk && <span className="badge badge-success text-xs">Funk</span>}
                                {position.raeumungsposition && <span className="badge badge-warning text-xs">Räumung</span>}
                                {position.elder && <span className="badge badge-info text-xs">Ältester</span>}
                                {position.language && <span className="badge badge-primary text-xs">Sprache: {position.language}</span>}
                            </div>
                            <div className="mt-4">
                                {position.tags
                                    .sort((a, b) => weekdays.indexOf(a.tag) - weekdays.indexOf(b.tag))
                                    .map((tag, tagIndex) => (
                                        <div key={tagIndex} className="mb-4">
                                            <p className="font-semibold text-lg">{tag.tag}</p>
                                            {tag.timeSlots.map((ts, timeSlotIndex) => {
                                                const timeSlotKey = `${tag.tag}-${timeSlotIndex}`;
                                                const availableMitarbeiter = getAvailableMitarbeiter(position, tag.tag, assignments);
                                                const currentAssignment = assignments[position.positionsId as string]?.[timeSlotKey] || 'none';

                                                return (
                                                    <div key={timeSlotIndex} className="mb-2">
                                                        <p className="text-sm text-gray-500">{ts.von} - {ts.bis}</p>
                                                        <select
                                                            className="select select-bordered w-full"
                                                            value={currentAssignment}
                                                            onChange={(e) => handleAssignmentChange(position.positionsId as string, timeSlotKey, e.target.value)}
                                                        >
                                                            <option value="none">Keine Zuweisung</option>
                                                            {availableMitarbeiter.map(item => (
                                                                <option
                                                                    key={item.mitarbeiter.mitarbeiterId}
                                                                    value={item.mitarbeiter.mitarbeiterId}
                                                                >
                                                                    {item.mitarbeiter.name}{item.languageMismatch && ' ⚠️ Sprache'}
                                                                </option>
                                                            ))}
                                                            {currentAssignment !== 'none' && !availableMitarbeiter.find(m => m.mitarbeiter.mitarbeiterId === currentAssignment) && (
                                                                <option
                                                                    value={currentAssignment}
                                                                    disabled
                                                                >
                                                                    (Aktuell: {mitarbeiterListe.find(m => m.mitarbeiterId === currentAssignment)?.name})
                                                                </option>
                                                            )}
                                                        </select>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ))}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
            {/* Das Bearbeitungsmodal wird hier gerendert */}
            {isModalOpen && (
                <AddPosition
                    isOpen={isModalOpen}
                    onClose={handleCloseModal}
                    initialPosition={positionToEdit}
                    onPositionUpdated={handlePositionUpdated}
                    onPositionDeleted={handlePositionDeleted}
                />
            )}
        </div>
    );
}