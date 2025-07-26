'use client';

import React, { useState, useEffect } from 'react';
import { db } from '@/app/lib/firebase';
import { doc, addDoc, updateDoc, collection } from 'firebase/firestore';
import getTeams from "@/app/lib/getTeams";
import { Mitarbeiter, Teams } from "@/app/lib/types";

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
    const [verfuegbareSchichten, setVerfuegbareSchichten] = useState<string[]>([]);
    const [details, setDetails] = useState('');
    const [team, setTeam] = useState('');
    const [teams, setTeams] = useState<Teams[]>([]);
    const [originalData, setOriginalData] = useState<Mitarbeiter | undefined>(undefined);

    const verfuegbarOptions = ['Freitag früh', 'Freitag mittag', 'Freitag spät', 'Freitag open end', 'Freitag dauer', 'Samstag früh', 'Samstag mittag', 'Samstag spät', 'Samstag open end', 'Samstag dauer', 'Sonntag früh', 'Sonntag mittag', 'Sonntag spät', 'Sonntag open end', 'Sonntag dauer'];

    useEffect(() => {
        if (initialData) {
            setName(initialData.name);
            setExtraschicht(initialData.extraschicht);
            setFunk(initialData.funk);
            setRaeumungsposition(initialData.raeumungsposition);
            setElder(initialData.elder); // Set elder state
            setVerfuegbareSchichten(initialData.verfuegbareSchichten.split(';').map(s => s.trim()).filter(s => s !== ''));
            setDetails(initialData.details);
            setTeam(initialData.team);
            setOriginalData(initialData);
        } else {
            resetForm();
            setOriginalData(undefined);
        }
    }, [initialData, isOpen]);

    const resetForm = () => {
        setName('');
        setExtraschicht(false);
        setFunk(false);
        setRaeumungsposition(false);
        setVerfuegbareSchichten([]);
        setDetails('');
        setTeam('');
        setElder(false);
    };

    const handleVerfuegbareSchichtenChange = (shift: string, isChecked: boolean) => {
        if (isChecked) {
            setVerfuegbareSchichten([...verfuegbareSchichten, shift]);
        } else {
            setVerfuegbareSchichten(verfuegbareSchichten.filter(s => s !== shift));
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
            verfuegbareSchichten: verfuegbareSchichten.join('; '),
            details,
            team,
        };

        try {
            if (initialData?.mitarbeiterId) {
                const mitarbeiterDocRef = doc(db, 'mitarbeiter', initialData.mitarbeiterId);
                let updatePayload: Partial<Mitarbeiter> = mitarbeiterData;

                if (originalData) {
                    const hasTeamChanged = originalData.team !== team;
                    const hasVerfuegbareSchichtenChanged = originalData.verfuegbareSchichten !== mitarbeiterData.verfuegbareSchichten;
                    const hasRaeumungspositionChanged = originalData.raeumungsposition !== raeumungsposition;
                    const hasExtraschichtChanged = originalData.extraschicht !== extraschicht;
                    const hasElderChanged = originalData.elder !== elder; // Corrected: compare originalData.elder with current elder state

                    if (hasTeamChanged || hasVerfuegbareSchichtenChanged || hasRaeumungspositionChanged || hasExtraschichtChanged || hasElderChanged) {
                        updatePayload = {
                            ...mitarbeiterData,
                            freitagZuweisung1: null,
                            freitagZuweisung2: null,
                            freitagZuweisung3: null,
                            samstagZuweisung1: null,
                            samstagZuweisung2: null,
                            samstagZuweisung3: null,
                            sonntagZuweisung1: null,
                            sonntagZuweisung2: null,
                            sonntagZuweisung3: null,
                        };
                    }
                }

                await updateDoc(mitarbeiterDocRef, updatePayload);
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

    useEffect(() => {
        getTeams((fetchedTeams) => {
            setTeams(fetchedTeams);
        });
    }, []);

    if (!isOpen) return null;

    return (
        <div className='fixed inset-0 bg-base-300/60 flex items-center justify-center z-50 p-4'>
            <div className='bg-base-200 rounded-xl shadow-xl w-full m-2 md:m-16 relative flex flex-col'>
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
                            <label className='label-text'>Verfügbare Schichten:</label>
                            <div className='flex flex-wrap gap-2'>
                                {verfuegbarOptions.map((shift) => (
                                    <label
                                        key={shift}
                                        className='label flex items-center w-[150px]'>
                                        <input
                                            type='checkbox'
                                            className='checkbox bg-white'
                                            checked={verfuegbareSchichten.includes(shift)}
                                            onChange={(e) => handleVerfuegbareSchichtenChange(shift, e.target.checked)}
                                        />
                                        <span className='label-text'>{shift}</span>
                                    </label>
                                ))}
                            </div>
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