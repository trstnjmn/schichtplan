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

    const weekdays = ['Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag', 'Montag'];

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
            <div className='modal-content'>
                <div className='modal-header'>
                    <h1 className='modal-title'>{initialData ? 'Mitarbeiter bearbeiten' : 'Neuen Mitarbeiter hinzufügen'}</h1>
                    <button type="button" className="btn btn-text btn-circle btn-sm absolute end-3 top-3"
                            aria-label="Close" data-overlay="#slide-up-animated-modal"
                            onClick={onClose}>
                        <span className="icon-[tabler--x] size-4"></span>
                    </button>
                </div>
                <div className='modal-body'>
                    <form onSubmit={handleSubmit} className='needs-validation peer grid gap-4'>
                        <div className='grid grid-cols-1 md:grid-cols-4 xl:grid-cols-8 gap-4'>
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
                            <div className='flex items-center gap-1'>
                                <input
                                    type='checkbox'
                                    className='checkbox checkbox-secondary bg-base-100'
                                    checked={extraschicht}
                                    onChange={(e) => setExtraschicht(e.target.checked)}/>
                                <label className='label-text'>Extraschicht</label>
                            </div>
                            <div className='flex items-center gap-1'>
                                <input
                                    type='checkbox'
                                    className='checkbox checkbox-success bg-base-100'
                                    checked={funk}
                                    onChange={(e) => setFunk(e.target.checked)}/>
                                <label className='label-text'>Funkposition</label>
                            </div>
                            <div className='flex items-center gap-1'>
                                <input
                                    type='checkbox'
                                    className='checkbox checkbox-warning bg-base-100'
                                    checked={raeumungsposition}
                                    onChange={(e) => setRaeumungsposition(e.target.checked)}/>
                                <label className='label-text'>Räumungshelfer</label>
                            </div>
                            <div className='flex items-center gap-1'>
                                <input
                                    type='checkbox'
                                    className='checkbox checkbox-primary bg-base-100'
                                    checked={elder}
                                    onChange={(e) => setElder(e.target.checked)}/>
                                <label className='label-text'>Ältester</label>
                            </div>
                        </div>
                        <div className='grid grid-cols-1 md:grid-cols-4 xl:grid-cols-8 gap-4'>
                            {availableLanguages.length > 0 ? (
                                availableLanguages.map((lang) => (
                                    <div
                                        key={lang}
                                        className='flex items-center gap-1'>
                                        <input
                                            type='checkbox'
                                            className='checkbox bg-base-100'
                                            checked={languages.includes(lang)}
                                            onChange={(e) => handleLanguageChange(lang, e.target.checked)}
                                        />
                                        <label className='label-text'>{lang}</label>
                                    </div>
                                ))
                            ) : (
                                <div className="text-sm text-gray-500">
                                    Keine Sprachen in den App-Einstellungen definiert.
                                </div>
                            )}
                        </div>
                        <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4'>
                            <div>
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
                        </div>
                        <div>
                            {verfuegbareSchichten.length > 0 && (
                                <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4'>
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
                        <div className='modal-footer  p-0 mt-4'>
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