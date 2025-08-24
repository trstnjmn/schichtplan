// app/components/MitarbeiterZuweisungen.tsx
'use client';

import React, { useMemo } from 'react';
import { Mitarbeiter, Position } from '@/app/lib/types';

interface MitarbeiterZuweisungenProps {
    mitarbeiterListe: Mitarbeiter[];
    positionen: Position[];
    assignments: Record<string, Record<string, string>>;
}

const weekdays = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

export default function MitarbeiterZuweisungen({ mitarbeiterListe, positionen, assignments }: MitarbeiterZuweisungenProps) {
    const mitarbeiterAssignments = useMemo(() => {
        const reversedAssignments: Record<string, {
            position: Position;
            timeSlotKey: string;
        }[]> = {};

        Object.entries(assignments).forEach(([positionId, timeSlots]) => {
            Object.entries(timeSlots).forEach(([timeSlotKey, mitarbeiterId]) => {
                if (mitarbeiterId) {
                    if (!reversedAssignments[mitarbeiterId]) {
                        reversedAssignments[mitarbeiterId] = [];
                    }
                    const position = positionen.find(p => p.positionsId === positionId);
                    if (position) {
                        reversedAssignments[mitarbeiterId].push({
                            position,
                            timeSlotKey,
                        });
                    }
                }
            });
        });
        return reversedAssignments;
    }, [assignments, positionen]);

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {mitarbeiterListe.length > 0 ? (
                mitarbeiterListe.map(mitarbeiter => {
                    const assignedSlots = mitarbeiterAssignments[mitarbeiter.mitarbeiterId as string] || [];

                    // Sortieren der Zuweisungen nach Wochentag
                    const sortedAssignments = assignedSlots.sort((a, b) => {
                        const dayA = a.timeSlotKey.split('-')[0];
                        const dayB = b.timeSlotKey.split('-')[0];
                        return weekdays.indexOf(dayA) - weekdays.indexOf(dayB);
                    });

                    return (
                        <div key={mitarbeiter.mitarbeiterId} className="card bg-base-100 shadow-xl rounded-lg relative">
                            <div className="card-body">
                                <h2 className="card-title text-xl">{mitarbeiter.name}</h2>
                                <p className="text-sm text-gray-500">Team: {mitarbeiter.team}</p>
                                <div className="mt-4">
                                    <h3 className="font-semibold text-lg">Zuweisungen:</h3>
                                    {sortedAssignments.length > 0 ? (
                                        <ul>
                                            {sortedAssignments.map((assignment, index) => {
                                                const [day, timeSlotIndex] = assignment.timeSlotKey.split('-');
                                                const timeSlot = assignment.position.tags?.find(t => t.tag === day)?.timeSlots[parseInt(timeSlotIndex, 10)];

                                                return (
                                                    <li key={index} className="text-sm mb-1">
                                                        <span className="font-bold">{day}:</span> {assignment.position.position} ({timeSlot?.von} - {timeSlot?.bis})
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    ) : (
                                        <p className="text-gray-500 text-sm">Keine Zuweisungen</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })
            ) : (
                <div className="col-span-full text-center py-8">
                    Noch keine Mitarbeiter vorhanden.
                </div>
            )}
        </div>
    );
}