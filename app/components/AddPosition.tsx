'use client';

import React, { useEffect, useState } from "react";
import getTeams from "@/app/lib/getTeams";
import getAppSettings from "@/app/lib/getAppSettings";
import { addDoc, collection, deleteDoc, doc, updateDoc } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import { Position, Teams, DayWithTimeSlots } from "@/app/lib/types";
import DayTimeSlotEditor from "@/app/components/DayTimeSlotEditor";

interface PositionModalProbs {
    isOpen: boolean;
    onClose: () => void;
    initialPosition: Position | null;
    onPositionAdded?: (newPosition: Position) => void;
    onPositionUpdated?: (updatedPosition: Position) => void;
    onPositionDeleted?: (deletedPositionId: string) => void;
}

const AddPosition = ({ isOpen, onClose, initialPosition, onPositionAdded, onPositionUpdated, onPositionDeleted }: PositionModalProbs) => {
    const [position, setPosition] = useState('');
    const [tags, setTags] = useState<DayWithTimeSlots[]>([]);
    const [funk, setFunk] = useState(false);
    const [raeumungsposition, setRaeumungsposition] = useState(false);
    const [elder, setElder] = useState(false);
    const [details, setDetails] = useState('');
    const [team, setTeam] = useState('');
    const [mitarbeiter, setMitarbeiter] = useState('');
    const [teams, setTeams] = useState<Teams[]>([]);

    const [wegweiser, setWegweiser] = useState('');
    const [language, setLanguage] = useState('');
    const [availableLanguages, setAvailableLanguages] = useState<string[]>([]);

    const allDays = ['Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag', 'Montag'];

    useEffect(() => {
        if (initialPosition) {
            setPosition(initialPosition.position ?? '');
            setWegweiser(initialPosition.wegweiser ?? '');
            setLanguage(initialPosition.language ?? '');

            if (initialPosition.tags) {
                setTags(initialPosition.tags);
            } else {
                setTags([]);
            }

            setFunk(initialPosition.funk ?? false);
            setRaeumungsposition(initialPosition.raeumungsposition ?? false);
            setElder(initialPosition.elder ?? false);
            setDetails(initialPosition.details ?? '');
            setTeam(initialPosition.team ?? '');
            setMitarbeiter(initialPosition.mitarbeiter ?? '');
        } else {
            setPosition('');
            setTags([]);
            // setGanztagigAllDays(false); // ENTFERNT
            setFunk(false);
            setRaeumungsposition(false);
            setElder(false);
            setDetails('');
            setTeam('');
            setMitarbeiter('');
            setWegweiser('');
            setLanguage('');
        }
    }, [initialPosition, isOpen]);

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

    // handleGanztagigAllDaysChange ENTFERNT

    const handleRemoveTag = (dayToRemove: string) => {
        setTags(tags.filter(t => t.tag !== dayToRemove));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        const positionsDataToSave = {
            position,
            tags,
            funk,
            raeumungsposition,
            elder,
            details,
            team,
            mitarbeiter: mitarbeiter,
            wegweiser,
            language,
        };

        try {
            if (initialPosition?.positionsId) {
                const positionsDocRef = doc(db, 'position', initialPosition.positionsId);
                await updateDoc(positionsDocRef, positionsDataToSave);
                onPositionUpdated?.({ positionsId: initialPosition.positionsId, ...positionsDataToSave });
            } else {
                const mitarbeiterCollectionRef = collection(db, 'position');
                const docRef = await addDoc(mitarbeiterCollectionRef, positionsDataToSave);
                onPositionAdded?.({ positionsId: docRef.id, ...positionsDataToSave });
            }
            onClose();
        } catch (error) {
            window.alert('Fehler beim Hinzufügen/Aktualisieren der Position');
            console.error('Fehler beim Hinzufügen/Aktualisieren der Position:', error);
        }
    };

    const handleDelete = async () => {
        if (initialPosition?.positionsId) {
            try {
                const positionsDocRef = doc(db, 'position', initialPosition.positionsId);
                await deleteDoc(positionsDocRef);
                onPositionDeleted?.(initialPosition.positionsId);
                onClose();
            } catch (error) {
                window.alert('Fehler beim Löschen der Position');
                console.error('Fehler beim Löschen der Position:', error);
            }
        }
    };

    const handleUpdateTags = (updatedDay: DayWithTimeSlots) => {
        setTags(prev => prev.map(t => t.tag === updatedDay.tag ? updatedDay : t));
    };

    const handleAddDay = (day: string) => {
        if (day && !tags.some(t => t.tag === day)) {
            setTags(prevTags => [...prevTags, { tag: day, timeSlots: [] }]);
        }
    };

    if (!isOpen) return null;

    return (
        <div className='fixed inset-0 bg-base-300/60 flex items-center justify-center z-50 p-4'>
            <div className='bg-base-200 rounded-xl shadow-xl h-full w-full m-2 md:m-16 relative flex flex-col overflow-y-auto'>
                <h1 className='bg-base-300/10 rounded-t-lg p-4 text-xl font-bold'>{initialPosition?.positionsId ? 'Position bearbeiten' : 'Neue Position hinzufügen'}</h1>
                <div className='p-4'>
                    <form onSubmit={handleSubmit} className='needs-validation peer grid gap-4'>
                        <div className='flex flex-wrap gap-4'>
                            <div className='min-w-[20rem]'>
                                <input
                                    type='text'
                                    id='position'
                                    className='input'
                                    value={position}
                                    onChange={(e) => setPosition(e.target.value)}
                                    placeholder='Position Name'
                                    required
                                />
                            </div>
                            <div className='min-w-[20rem]'>
                                <select
                                    id='team'
                                    className='select'
                                    value={team}
                                    onChange={(e) => setTeam(e.target.value)}
                                >
                                    <option value="">Team auswählen ...</option>
                                    {teams.map((team) => (
                                        <option key={team.teamId} value={team.team}>
                                            {team.team}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className='min-w-[20rem]'>
                                <select
                                    id='language'
                                    className='select'
                                    value={language}
                                    onChange={(e) => setLanguage(e.target.value)}
                                >
                                    <option value="">Sprachsektor wählen</option>
                                    {availableLanguages.length > 0 ? (
                                        availableLanguages.map((lang) => (
                                            <option key={lang} value={lang}>{lang}</option>
                                        ))
                                    ) : (
                                        <option value="" disabled>Keine Sprachen in den App-Einstellungen
                                            definiert</option>
                                    )}
                                </select>
                            </div>
                        </div>
                        <div className='flex flex-wrap gap-4 w-full'>
                            <div className='min-w-[20rem]'>
                                <select
                                    className='select select-bordered'
                                    onChange={(e) => handleAddDay(e.target.value)}
                                    value=""
                                >
                                    <option value=''>Tag hinzufügen ...</option>
                                    {allDays.filter(day => !tags.some(t => t.tag === day)).map(day => (
                                        <option key={day} value={day}>
                                            {day}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className='flex items-center gap-1'>
                                <input
                                    type='checkbox'
                                    className='checkbox checkbox-success bg-white'
                                    checked={funk}
                                    onChange={(e) => setFunk(e.target.checked)}
                                />
                                <label className='label-text'>Funk</label>
                            </div>
                            <div className='flex items-center gap-1'>
                                <input
                                    type='checkbox'
                                    className='checkbox checkbox-warning bg-white'
                                    checked={raeumungsposition}
                                    onChange={(e) => setRaeumungsposition(e.target.checked)}
                                />
                                <label className='label-text'>Räumungsposition</label>
                            </div>
                            <div className='flex items-center gap-1'>
                                <input
                                    type='checkbox'
                                    className='checkbox checkbox-info bg-white'
                                    checked={elder}
                                    onChange={(e) => setElder(e.target.checked)}
                                />
                                <label className='label-text'>Nur Älteste</label>
                            </div>
                        </div>
                        <div>
                            {tags.length > 0 && (
                                <div
                                    className='flex flex-wrap gap-4 w.full'> {/* Geändert zu flex-col für vertikale Anordnung */}
                                    {tags
                                        .sort((a, b) => allDays.indexOf(a.tag) - allDays.indexOf(b.tag))
                                        .map(tagWithTimeSlots => (
                                            <DayTimeSlotEditor
                                                key={tagWithTimeSlots.tag}
                                                dayWithTimeSlots={tagWithTimeSlots}
                                                onUpdate={handleUpdateTags}
                                                onRemove={handleRemoveTag}
                                            />
                                        ))}
                                </div>
                            )}
                        </div>
                        <div>
                            <label htmlFor='wegweiser' className='label-text'>Wegweiser:</label>
                            <textarea
                                id='wegweiser'
                                placeholder='Wegweiser'
                                className='textarea'
                                rows={3}
                                value={wegweiser}
                                onChange={(e) => setWegweiser(e.target.value)}
                            />
                        </div>
                        <div>
                            <label htmlFor='details' className='label-text'>Information:</label>
                            <textarea
                                id='details'
                                className='textarea'
                                rows={8}
                                value={details}
                                onChange={(e) => setDetails(e.target.value)}
                                placeholder='Information'
                            />
                        </div>
                        <div className='flex justify-end gap-2'>
                            <button
                                type='button'
                                className='btn'
                                    onClick={onClose}>
                                    Abbrechen
                                </button>
                                {initialPosition?.positionsId && (
                                    <button
                                        type="button"
                                        className='btn btn-error'
                                        onClick={handleDelete}>
                                        Löschen
                                    </button>
                                )}
                                <button type='submit'
                                        className='btn btn-primary'>
                                    {initialPosition?.positionsId ? 'Speichern' : 'Hinzufügen'}
                                </button>
                            </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default AddPosition;