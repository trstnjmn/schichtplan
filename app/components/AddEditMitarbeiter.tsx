'use client';

import React, { useState, useEffect } from 'react';
import { db } from '@/app/lib/firebase';
import { doc, addDoc, updateDoc, collection } from 'firebase/firestore';
import getTeams from "@/app/lib/getTeams";
import getAppSettings from "@/app/lib/getAppSettings";
import { Mitarbeiter, Teams, DayWithTimeSlots } from "@/app/lib/types";

interface AddEditMitarbeiterModalProps {
    isOpen: boolean;
    onClose: () => void;
    initialData?: Mitarbeiter;
    onMitarbeiterAdded: (newMitarbeiter: Mitarbeiter) => void;
    onMitarbeiterUpdated: (updatedMitarbeiter: Mitarbeiter) => void;
}

const AddEditMitarbeiterModal = ({ isOpen, onClose, initialData, onMitarbeiterAdded, onMitarbeiterUpdated }: AddEditMitarbeiterModalProps) => {
    const [name, setName] = useState('');
    const [extraschicht, setExtraschicht] = useState(false);
    const [funk, setFunk] = useState(false);
    const [raeumungsposition, setRaeumungsposition] = useState(false);
    const [elder, setElder] = useState(false);
    const [verfuegbareSchichten, setVerfuegbareSchichten] = useState<DayWithTimeSlots[]>([]);
    const [details, setDetails] = useState('');
    const [team, setTeam] = useState('');
    const [teams, setTeams] = useState<Teams[]>([]);
    const [originalData, setOriginalData] = useState<Mitarbeiter | undefined>(undefined);

    const [languages, setLanguages] = useState<string[]>([]);
    const [availableLanguages, setAvailableLanguages] = useState<string[]>([]);

    const [selectedDay, setSelectedDay] = useState('');
    const [newVonTime, setNewVonTime] = useState('');
    const [newBisTime, setNewBisTime] = useState('');

    const weekdays = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

    useEffect(() => {
        if (initialData) {
            setName(initialData.name);
            setExtraschicht(initialData.extraschicht);
            setFunk(initialData.funk);
            setRaeumungsposition(initialData.raeumungsposition);
            setElder(initialData.elder);
            setVerfuegbareSchichten(initialData.verfuegbareSchichten || []);
            setDetails(initialData.details);
            setTeam(initialData.team);
            setLanguages(initialData.languages || []);
            setOriginalData(initialData);
        } else {
            resetForm();
            setOriginalData(undefined);
        }
    }, [initialData, isOpen]);

    useEffect(() => {
        getTeams((fetchedTeams) => {
            setTeams(fetchedTeams);
        });

        getAppSettings((settings) => {
            if (settings) {
                setAvailableLanguages(settings.languages || []);
            }
        });
    }, []);

    const resetForm = () => {
        setName('');
        setExtraschicht(false);
        setFunk(false);
        setRaeumungsposition(false);
        setVerfuegbareSchichten([]);
        setDetails('');
        setTeam('');
        setElder(false);
        setLanguages([]);
        setSelectedDay('');
        setNewVonTime('');
        setNewBisTime('');
    };

    const handleAddDay = () => {
        if (selectedDay && !verfuegbareSchichten.some(t => t.tag === selectedDay)) {
            setVerfuegbareSchichten([...verfuegbareSchichten, { tag: selectedDay, timeSlots: [] }]);
            setSelectedDay('');
        }
    };

    const handleRemoveDay = (dayToRemove: string) => {
        setVerfuegbareSchichten(verfuegbareSchichten.filter(t => t.tag !== dayToRemove));
    };

    const handleAddTimeSlot = (tag: string) => {
        if (!newVonTime || !newBisTime) return;

        setVerfuegbareSchichten(verfuegbareSchichten.map(t => {
            if (t.tag === tag) {
                const newTimeSlot = { von: newVonTime, bis: newBisTime };
                return { ...t, timeSlots: [...t.timeSlots, newTimeSlot] };
            }
            return t;
        }));

        setNewVonTime('');
        setNewBisTime('');
    };

    const handleRemoveTimeSlot = (tag: string, index: number) => {
        setVerfuegbareSchichten(verfuegbareSchichten.map(t =>
            t.tag === tag ? { ...t, timeSlots: t.timeSlots.filter((_, i) => i !== index) } : t
        ));
    };

    const handleLanguageChange = (language: string, isChecked: boolean) => {
        if (isChecked) {
            setLanguages(prev => [...prev, language]);
        } else {
            setLanguages(prev => prev.filter(lang => lang !== language));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        const mitarbeiterData: Mitarbeiter = {
            name,
            extraschicht,
            funk,
            raeumungsposition,
            elder,
            verfuegbareSchichten,
            details,
            team,
            languages,
        };

        try {
            if (initialData?.mitarbeiterId) {
                const mitarbeiterDocRef = doc(db, 'mitarbeiter', initialData.mitarbeiterId);

                await updateDoc(mitarbeiterDocRef, mitarbeiterData);
                onMitarbeiterUpdated({ mitarbeiterId: initialData.mitarbeiterId, ...mitarbeiterData });
            } else {
                const mitarbeiterCollectionRef = collection(db, 'mitarbeiter');
                const docRef = await addDoc(mitarbeiterCollectionRef, mitarbeiterData);
                onMitarbeiterAdded({ mitarbeiterId: docRef.id, ...mitarbeiterData });
            }
            onClose();
            resetForm();
        } catch (error) {
            window.alert('Fehler beim Hinzufügen / Aktualisieren des Mitarbeiters:');
            console.error('Fehler beim Hinzufügen / Aktualisieren des Mitarbeiters:', error);
        }
    };

    if (!isOpen) return null;

    return (
        <div className='fixed inset-0 bg-base-300/60 flex items-center justify-center z-50 p-4'>
            <div className='bg-base-200 rounded-xl shadow-xl w-full m-2 md:m-16 relative flex flex-col overflow-y-auto'>
                <h1 className='bg-base-300/10 rounded-t-lg p-4 text-xl font-bold'>{initialData ? 'Mitarbeiter bearbeiten' : 'Neuen Mitarbeiter hinzufügen'}</h1>
                <div className='p-4'>
                    <form onSubmit={handleSubmit} className='needs-validation peer grid gap-4'>
                        <div className='grid grid-cols-2 gap-4'>
                            <div>
                                <label htmlFor='name' className='label-text'>Name:</label>
                                <input type='text'
                                       id='name'
                                       className='input'
                                       value={name}
                                       onChange={(e) => setName(e.target.value)}
                                       required
                                       placeholder='Name'
                                />
                            </div>
                            <div>
                                <label htmlFor='team' className='label-text'>Team:</label>
                                <select
                                    id='team'
                                    className='input'
                                    value={team}
                                    onChange={(e) => setTeam(e.target.value)}
                                >
                                    <option value=''>Team auswählen ...</option>
                                    {teams.map((team) => (
                                        <option key={team.teamId} value={team.team}>{team.team}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div>
                            <label className='label-text'>Einsetzbar für:</label>
                            <div className='flex flex-wrap gap-2'>
                                <div>
                                    <label className='label flex items-center w-[150px]'>
                                        <input
                                            type='checkbox'
                                            className='checkbox checkbox-secondary bg-white'
                                            checked={extraschicht}
                                            onChange={(e) => setExtraschicht(e.target.checked)}/>
                                        <span className='label-text'>Extraschicht</span>
                                    </label>
                                </div>
                                <div>
                                    <label className='label flex items-center w-[150px]'>
                                        <input
                                            type='checkbox'
                                            className='checkbox checkbox-success bg-white'
                                            checked={funk}
                                            onChange={(e) => setFunk(e.target.checked)}/>
                                        <span className='label-text'>Funkposition</span>
                                    </label>
                                </div>
                                <div>
                                    <label className='label flex items-center w-[150px]'>
                                        <input
                                            type='checkbox'
                                            className='checkbox checkbox-warning bg-white'
                                            checked={raeumungsposition}
                                            onChange={(e) => setRaeumungsposition(e.target.checked)}/>
                                        <span className='label-text'>Räumungshelfer</span>
                                    </label>
                                </div>
                                <div>
                                    <label className='label flex items-center w-[150px]'>
                                        <input
                                            type='checkbox'
                                            className='checkbox bg-white'
                                            checked={elder}
                                            onChange={(e) => setElder(e.target.checked)}/>
                                        <span className='label-text'>Ältester:</span>
                                    </label>
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className='label-text'>Sprachen:</label>
                            <div className='flex flex-wrap gap-2'>
                                {availableLanguages.length > 0 ? (
                                    availableLanguages.map((lang) => (
                                        <label
                                            key={lang}
                                            className='label flex items-center w-[150px]'>
                                            <input
                                                type='checkbox'
                                                className='checkbox bg-white'
                                                checked={languages.includes(lang)}
                                                onChange={(e) => handleLanguageChange(lang, e.target.checked)}
                                            />
                                            <span className='label-text'>{lang}</span>
                                        </label>
                                    ))
                                ) : (
                                    <p className="text-sm text-gray-500">
                                        Keine Sprachen in den App-Einstellungen definiert.
                                    </p>
                                )}
                            </div>
                        </div>

                        <div>
                            <label className='label-text'>Verfügbare Schichten:</label>
                            <div className='flex flex-wrap gap-4 mb-4'>
                                <div className='flex items-end gap-2'>
                                    <select
                                        className='select select-bordered'
                                        value={selectedDay}
                                        onChange={(e) => setSelectedDay(e.target.value)}
                                    >
                                        <option value=''>Tag hinzufügen ...</option>
                                        {weekdays.filter(day => !verfuegbareSchichten.some(t => t.tag === day)).map(day => (
                                            <option key={day} value={day}>
                                                {day}
                                            </option>
                                        ))}
                                    </select>
                                    <input
                                        type='time'
                                        className='input input-bordered'
                                        placeholder='Von'
                                        value={newVonTime}
                                        onChange={(e) => setNewVonTime(e.target.value)}
                                    />
                                    <input
                                        type='time'
                                        className='input input-bordered'
                                        placeholder='Bis'
                                        value={newBisTime}
                                        onChange={(e) => setNewBisTime(e.target.value)}
                                    />
                                    <button
                                        type='button'
                                        className='btn btn-primary'
                                        onClick={handleAddDay}>
                                        Tag hinzufügen
                                    </button>
                                </div>
                            </div>

                            {verfuegbareSchichten.length > 0 && (
                                <div className='flex flex-wrap gap-4'>
                                    {verfuegbareSchichten
                                        .sort((a, b) => {
                                            const weekdays = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
                                            return weekdays.indexOf(a.tag) - weekdays.indexOf(b.tag);
                                        })
                                        .map(dayWithTimeSlots => (
                                            <div key={dayWithTimeSlots.tag} className='border p-4 rounded-md mb-4'>
                                                <div className='flex justify-between items-center mb-2'>
                                                    <h4 className='text-lg font-semibold'>{dayWithTimeSlots.tag}</h4>
                                                    <button
                                                        type='button'
                                                        className='btn btn-sm btn-error'
                                                        onClick={() => handleRemoveDay(dayWithTimeSlots.tag)}>
                                                        Tag entfernen
                                                    </button>
                                                </div>
                                                <div className='flex flex-col gap-2'>
                                                    {dayWithTimeSlots.timeSlots.map((timeSlot, index) => (
                                                        <div key={index} className='flex gap-2 items-center'>
                                                            <span className="text-sm">{timeSlot.von} - {timeSlot.bis}</span>
                                                            <button
                                                                type='button'
                                                                className='btn btn-xs btn-circle btn-error'
                                                                onClick={() => handleRemoveTimeSlot(dayWithTimeSlots.tag, index)}>
                                                                &times;
                                                            </button>
                                                        </div>
                                                    ))}
                                                </div>
                                                <div className="flex gap-2 mt-2">
                                                    <input
                                                        type='time'
                                                        className='input input-bordered input-sm'
                                                        placeholder='Von'
                                                        value={newVonTime}
                                                        onChange={(e) => setNewVonTime(e.target.value)}
                                                    />
                                                    <input
                                                        type='time'
                                                        className='input input-bordered input-sm'
                                                        placeholder='Bis'
                                                        value={newBisTime}
                                                        onChange={(e) => setNewBisTime(e.target.value)}
                                                    />
                                                    <button
                                                        type='button'
                                                        className='btn btn-sm btn-primary'
                                                        onClick={() => handleAddTimeSlot(dayWithTimeSlots.tag)}>
                                                        +
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                </div>
                            )}
                        </div>

                        <div>
                            <label htmlFor='details' className='label-text'>Details:</label>
                            <textarea
                                id='details'
                                placeholder='Details'
                                className='textarea'
                                rows={3}
                                value={details}
                                onChange={(e) => setDetails(e.target.value)}
                            />
                        </div>
                        <div className='flex justify-end gap-2'>
                            <button
                                type='button'
                                className='btn'
                                onClick={onClose}>
                                Abbrechen
                            </button>
                            <button
                                type='submit'
                                className='btn btn-primary'>
                                {initialData ? 'Speichern' : 'Hinzufügen'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default AddEditMitarbeiterModal;