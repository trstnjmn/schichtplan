'use client';

import React, { useState } from 'react';
import { DayWithTimeSlots, TimeSlot } from "@/app/lib/types";
import {PlusIcon, TrashIcon} from "@/app/components/Icons";

interface DayTimeSlotEditorProps {
    dayWithTimeSlots: DayWithTimeSlots;
    onUpdate: (dayWithTimeSlots: DayWithTimeSlots) => void;
    onRemove: (tag: string) => void;
}

const DayTimeSlotEditor = ({ dayWithTimeSlots, onUpdate, onRemove }: DayTimeSlotEditorProps) => {
    const [newVonTime, setNewVonTime] = useState('');
    const [newBisTime, setNewBisTime] = useState('');
    const [error, setError] = useState('');

    const handleAddTimeSlot = () => {
        if (!newVonTime || !newBisTime) {
            setError('Bitte gib beide Zeiten an.');
            return;
        }

        const vonDate = new Date(`2000/01/01 ${newVonTime}`);
        const bisDate = new Date(`2000/01/01 ${newBisTime}`);

        if (bisDate <= vonDate) {
            setError('Die Endzeit muss nach der Startzeit liegen.');
            return;
        }

        setError('');

        const newTimeSlot: TimeSlot = { von: newVonTime, bis: newBisTime };
        const updatedTimeSlots = [...dayWithTimeSlots.timeSlots, newTimeSlot];
        onUpdate({ ...dayWithTimeSlots, timeSlots: updatedTimeSlots });

        setNewVonTime(newBisTime);
        setNewBisTime('');
    };

    const handleRemoveTimeSlot = (index: number) => {
        const updatedTimeSlots = dayWithTimeSlots.timeSlots.filter((_, i) => i !== index);
        onUpdate({ ...dayWithTimeSlots, timeSlots: updatedTimeSlots });
    };

    const handleTimeSlotChange = (index: number, field: keyof TimeSlot, value: string) => {
        const updatedTimeSlots = [...dayWithTimeSlots.timeSlots];
        updatedTimeSlots[index] = { ...updatedTimeSlots[index], [field]: value };

        if (field === 'bis' && index < updatedTimeSlots.length - 1) {
            updatedTimeSlots[index + 1] = {
                ...updatedTimeSlots[index + 1],
                von: value
            };
        }

        onUpdate({ ...dayWithTimeSlots, timeSlots: updatedTimeSlots });
    };

    return (
        <div className='card p-4 border bg-base-100 shadow-xl rounded-lg relative'>
            <div className='flex justify-between items-center mb-4'>
                <h4 className='text-lg font-semibold'>{dayWithTimeSlots.tag}</h4>
                <button
                    type='button'
                    className='btn btn-text btn-error'
                    onClick={() => onRemove(dayWithTimeSlots.tag)}>
                    Tag entfernen <TrashIcon />
                </button>
            </div>
            <div className='flex flex-col gap-2 mb-2'>
                {dayWithTimeSlots.timeSlots.map((timeSlot, index) => (
                    <div key={index} className='flex gap-2 items-center justify-between'>
                            <input
                                type='time'
                                className='input'
                                value={timeSlot.von}
                                onChange={(e) => handleTimeSlotChange(index, 'von', e.target.value)}
                            />
                            <span className="text-sm">-</span>
                            <input
                                type='time'
                                className='input'
                                value={timeSlot.bis}
                                onChange={(e) => handleTimeSlotChange(index, 'bis', e.target.value)}
                            />
                        <button
                            type='button'
                            className='btn btn-text btn-error'
                            onClick={() => handleRemoveTimeSlot(index)}>
                            <TrashIcon/>
                        </button>
                    </div>
                ))}
            </div>
            <div className='flex gap-2 items-center justify-between'>
                    <input
                        type='time'
                        className='input'
                        placeholder='Von'
                        value={newVonTime}
                        onChange={(e) => {
                            setNewVonTime(e.target.value); setError(''); }}
                    />
                    <span className="text-sm">-</span>
                    <input
                        type='time'
                        className='input'
                        placeholder='Bis'
                        value={newBisTime}
                        onChange={(e) => { setNewBisTime(e.target.value); setError(''); }}
                    />
                <button
                    type='button'
                    className='btn btn-text btn-primary'
                    onClick={handleAddTimeSlot}>
                    <PlusIcon />
                </button>
            </div>
            {error && <p className="text-error text-sm mt-2">{error}</p>}
        </div>
    );
};

export default DayTimeSlotEditor;