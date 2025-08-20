'use client';

import React, { useState, useEffect } from 'react';
import { db } from '@/app/lib/firebase';
import { doc, addDoc, updateDoc, collection } from 'firebase/firestore';
import getTeams from "@/app/lib/getTeams";
import getAppSettings from "@/app/lib/getAppSettings";
import { Mitarbeiter, Teams, DayWithTimeSlots } from "@/app/lib/types";
import DayTimeSlotEditor from "@/app/components/DayTimeSlotEditor";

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

    const [languages, setLanguages] = useState<string[]>([]);
    const [availableLanguages, setAvailableLanguages] = useState<string[]>([]);

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [_newVonTime, setNewVonTime] = useState('');
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [_newBisTime, setNewBisTime] = useState('');

    const weekdays = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

    useEffect(() => {
        if (initialData) {
            setName(initialData.name);
            setExtraschicht(initialData.extraschicht);
            setFunk(initialData.funk);
            setRaeumungsposition(initialData.raeumungsposition);
            setElder(initialData.elder);
            // Stellen Sie sicher, dass verfuegbareSchichten immer ein Array ist
            setVerfuegbareSchichten(initialData.verfuegbareSchichten || []);
            setDetails(initialData.details);
            setTeam(initialData.team);
            setLanguages(initialData.languages || []);
        } else {
            resetForm();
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
        setNewVonTime('');
        setNewBisTime('');
    };

    const handleAddDay = (day: string) => {
        if (day && !verfuegbareSchichten.some(t => t.tag === day)) {
            setVerfuegbareSchichten([...verfuegbareSchichten, { tag: day, timeSlots: [] }]);
        }
    };

    const handleRemoveDay = (dayToRemove: string) => {
        setVerfuegbareSchichten(verfuegbareSchichten.filter(t => t.tag !== dayToRemove));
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

    const handleUpdateSchichten = (updatedDay: DayWithTimeSlots) => {
        setVerfuegbareSchichten(prev => prev.map(d => d.tag === updatedDay.tag ? updatedDay : d));
    };

    return (
        <div className='fixed inset-0 bg-base-300/60 flex items-center justify-center z-50 p-4'>
            <div className='bg-base-200 rounded-xl shadow-xl w-full m-2 md:m-16 relative flex flex-col overflow-y-auto'>
                <h1 className='bg-base-300/10 rounded-t-lg p-4 text-xl font-bold'>{initialData ? 'Mitarbeiter bearbeiten' : 'Neuen Mitarbeiter hinzufügen'}</h1>
                <div className='p-4'>
                    <form onSubmit={handleSubmit} className='needs-validation peer grid gap-4'>
                        <div className='flex flex-wrap gap-4'>
                            <div>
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
                            <div className='flex items-center gap-4'>
                                <div>
                                    <label className='label flex items-center'>
                                        <input
                                            type='checkbox'
                                            className='checkbox checkbox-secondary bg-white'
                                            checked={extraschicht}
                                            onChange={(e) => setExtraschicht(e.target.checked)}/>
                                        <span className='label-text'>Extraschicht</span>
                                    </label>
                                </div>
                                <div>
                                    <label className='label flex items-center'>
                                        <input
                                            type='checkbox'
                                            className='checkbox checkbox-success bg-white'
                                            checked={funk}
                                            onChange={(e) => setFunk(e.target.checked)}/>
                                        <span className='label-text'>Funkposition</span>
                                    </label>
                                </div>
                                <div>
                                    <label className='label flex items-center'>
                                        <input
                                            type='checkbox'
                                            className='checkbox checkbox-warning bg-white'
                                            checked={raeumungsposition}
                                            onChange={(e) => setRaeumungsposition(e.target.checked)}/>
                                        <span className='label-text'>Räumungshelfer</span>
                                    </label>
                                </div>
                                <div>
                                    <label className='label flex items-center'>
                                        <input
                                            type='checkbox'
                                            className='checkbox bg-primary'
                                            checked={elder}
                                            onChange={(e) => setElder(e.target.checked)}/>
                                        <span className='label-text'>Ältester:</span>
                                    </label>
                                </div>
                                <div className='flex flex-wrap gap-2'>
                                    {availableLanguages.length > 0 ? (
                                        availableLanguages.map((lang) => (
                                            <label
                                                key={lang}
                                                className='label flex items-center'>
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
                        </div>

                        <div>
                            <label className='label-text'>Tage hinzufügen:</label>
                            <div className='flex flex-wrap gap-2 mb-4'>
                                <select
                                    className='select select-bordered'
                                    onChange={(e) => handleAddDay(e.target.value)}
                                    value=""
                                >
                                    <option value=''>Tag hinzufügen ...</option>
                                    {weekdays.filter(day => !verfuegbareSchichten.some(t => t.tag === day)).map(day => (
                                        <option key={day} value={day}>
                                            {day}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {verfuegbareSchichten.length > 0 && (
                                <div className='flex flex-wrap gap-4'>
                                    {verfuegbareSchichten
                                        .sort((a, b) => {
                                            return weekdays.indexOf(a.tag) - weekdays.indexOf(b.tag);
                                        })
                                        .map(dayWithTimeSlots => (
                                            <DayTimeSlotEditor
                                                key={dayWithTimeSlots.tag}
                                                dayWithTimeSlots={dayWithTimeSlots}
                                                onUpdate={handleUpdateSchichten}
                                                onRemove={handleRemoveDay}
                                            />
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