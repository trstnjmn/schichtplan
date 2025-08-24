'use client';

import React, { memo, useMemo } from 'react';
import { Position, Mitarbeiter, AssignmentDetails } from '@/app/lib/types'; // NEU: AssignmentDetails importieren

interface DayAssignmentProps {
    mitarbeiter: Mitarbeiter;
    day: string;
    availablePositions: {
        position: Position;
        timeSlotKey: string;
        timeSlot: { von: string; bis: string };
        assignedTo?: string;
    }[];
    currentAssignment: {
        position: Position;
        timeSlotKey: string;
        text: string;
    } | null;
    onChange: (oldTimeSlotKey: string, newPositionTimeSlotId: string) => void;
    allPositions: Position[];
}

const DayAssignment: React.FC<DayAssignmentProps> = memo(
    ({ mitarbeiter, day, availablePositions, currentAssignment, onChange, allPositions }) => {
        const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
            const newPositionTimeSlotId = e.target.value === 'none' ? '' : e.target.value;
            const oldTimeSlotKey = currentAssignment ? currentAssignment.timeSlotKey : '';
            onChange(oldTimeSlotKey, newPositionTimeSlotId);
        };

        const hasAvailableTimeSlot = mitarbeiter.verfuegbareSchichten?.some(
            (verfuegbarkeit) => verfuegbarkeit.tag === day
        );

        // NEUE, KORRIGIERTE LOGIK: Zuweisungen für den aktuellen Mitarbeiter am Tag zählen
        const assignmentsCount = useMemo(() => {
            let count = 0;
            allPositions.forEach(pos => {
                if (pos.assignments) {
                    Object.entries(pos.assignments).forEach(([timeSlotKey, assignmentDetails]) => {
                        // Überprüfen, ob die Zuweisungsdetails das erwartete Objektformat haben
                        const assignedAsObject = assignmentDetails as AssignmentDetails | undefined;
                        if (timeSlotKey.startsWith(day) && assignedAsObject?.mitarbeiterId === mitarbeiter.mitarbeiterId) {
                            count++;
                        }
                    });
                }
            });
            return count;
        }, [allPositions, mitarbeiter.mitarbeiterId, day]);


        if (!hasAvailableTimeSlot) {
            return null;
        }

        const currentValue = currentAssignment ? `${currentAssignment.position.positionsId}-${currentAssignment.timeSlotKey}` : 'none';

        return (
            <div className="mb-4">
                <p className="font-semibold text-lg flex justify-between">
                    <span>{day}</span>
                    <span className="text-sm text-gray-500">
                        {assignmentsCount} Zuweisung{assignmentsCount !== 1 ? 'en' : ''}
                    </span>
                </p>
                <select
                    className="select select-bordered w-full"
                    value={currentValue}
                    onChange={handleSelectChange}
                >
                    <option value="none">Keine Zuweisung</option>
                    {availablePositions.map((item) => {
                        const optionText = `${item.position.position} (${item.timeSlot.von} - ${item.timeSlot.bis})`;
                        const assignedText = item.assignedTo && item.assignedTo !== mitarbeiter.name
                            ? ` - zugewiesen an ${item.assignedTo}`
                            : '';

                        return (
                            <option
                                key={`${item.position.positionsId}-${item.timeSlotKey}`}
                                value={`${item.position.positionsId}-${item.timeSlotKey}`}
                                disabled={!!item.assignedTo && item.assignedTo !== mitarbeiter.name}
                            >
                                {optionText}{assignedText}
                            </option>
                        );
                    })}
                    {currentAssignment && !availablePositions.find(
                        item => item.position.positionsId === currentAssignment.position.positionsId
                    ) && (
                        <option value={currentValue} disabled>
                            (Aktuell: {currentAssignment.text})
                        </option>
                    )}
                </select>
            </div>
        );
    }
);

DayAssignment.displayName = 'DayAssignment';
export default DayAssignment;