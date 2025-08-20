// app/components/DayAssignment.tsx
'use client';

import React, { memo } from 'react';
import { Position, Mitarbeiter } from '@/app/lib/types';

interface DayAssignmentProps {
    mitarbeiter: Mitarbeiter;
    day: string;
    availablePositions: {
        position: Position;
        timeSlotKey: string;
        timeSlot: { von: string; bis: string }
    }[];
    currentAssignment: {
        position: Position;
        timeSlotKey: string;
        text: string;
    } | null;
    onChange: (oldTimeSlotKey: string, newPositionTimeSlotId: string) => void;
}

const DayAssignment: React.FC<DayAssignmentProps> = memo(
    ({ mitarbeiter, day, availablePositions, currentAssignment, onChange }) => {
        const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
            const newPositionTimeSlotId = e.target.value === 'none' ? '' : e.target.value;
            const oldTimeSlotKey = currentAssignment ? currentAssignment.timeSlotKey : '';
            onChange(oldTimeSlotKey, newPositionTimeSlotId);
        };

        const hasAvailableTimeSlot = mitarbeiter.verfuegbareSchichten?.some(
            (verfuegbarkeit) => verfuegbarkeit.tag === day
        );

        if (!hasAvailableTimeSlot) {
            return null;
        }

        const currentValue = currentAssignment ? `${currentAssignment.position.positionsId}-${currentAssignment.timeSlotKey}` : 'none';

        return (
            <div className="mb-4">
                <p className="font-semibold text-lg">{day}</p>
                <select
                    className="select select-bordered w-full"
                    value={currentValue}
                    onChange={handleSelectChange}
                >
                    <option value="none">Keine Zuweisung</option>
                    {availablePositions.map((item) => (
                        <option
                            key={`${item.position.positionsId}-${item.timeSlotKey}`}
                            value={`${item.position.positionsId}-${item.timeSlotKey}`}
                        >
                            {item.position.position} ({item.timeSlot.von} - {item.timeSlot.bis})
                        </option>
                    ))}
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