'use client';

import React, { useEffect, useState } from "react";
import getTeams from "@/app/lib/getTeams";
import getAppSettings from "@/app/lib/getAppSettings"; // Importiere getAppSettings
import { addDoc, collection, deleteDoc, doc, updateDoc } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import {Position, Teams, TimeSlot, DayWithTimeSlots} from "@/app/lib/types";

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
    const [ganztagigAllDays, setGanztagigAllDays] = useState(false);
    const [funk, setFunk] = useState(false);
    const [raeumungsposition, setRaeumungsposition] = useState(false);
    const [elder, setElder] = useState(false);
    const [details, setDetails] = useState('');
    const [team, setTeam] = useState('');
    const [mitarbeiter, setMitarbeiter] = useState('');
    const [teams, setTeams] = useState<Teams[]>([]);

    // NEUE STATES FÜR WEGWEISER UND SPRACHE
    const [wegweiser, setWegweiser] = useState('');
    const [language, setLanguage] = useState('');
    const [availableLanguages, setAvailableLanguages] = useState<string[]>([]); // Verfügbare Sprachen aus App-Einstellungen

    const allDays = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

    useEffect(() => {
        if (initialPosition) {
            setPosition(initialPosition.position ?? '');
            setWegweiser(initialPosition.wegweiser ?? ''); // Wegweiser laden
            setLanguage(initialPosition.language ?? '');   // Sprache laden

            if (initialPosition.tags) {
                setTags(initialPosition.tags);
                const isAllGanztagig = initialPosition.tags.every(tag => tag.ganztagig);
                setGanztagigAllDays(isAllGanztagig);
            } else {
                setTags([]);
                setGanztagigAllDays(false);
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
            setGanztagigAllDays(false);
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
        // App-Einstellungen laden, um verfügbare Sprachen zu erhalten
        getAppSettings((settings) => {
            if (settings) {
                setAvailableLanguages(settings.languages || []);
            }
        });
    }, []);

    const handleTagChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const selectedDay = e.target.value;
        if (selectedDay && !tags.some(t => t.tag === selectedDay)) {
            setTags([...tags, { tag: selectedDay, timeSlots: [{ von: '', bis: '' }], ganztagig: ganztagigAllDays }]);
        }
    };

    const handleGanztagigAllDaysChange = (isGanztagig: boolean) => {
        setGanztagigAllDays(isGanztagig);
        setTags(tags.map(t => {
            const timeSlots = isGanztagig ? [t.timeSlots[0] || { von: '', bis: '' }] : t.timeSlots;
            return { ...t, ganztagig: isGanztagig, timeSlots };
        }));
    };

    const handleRemoveTag = (dayToRemove: string) => {
        setTags(tags.filter(t => t.tag !== dayToRemove));
    };

    const handleAddTimeSlot = (tag: string) => {
        setTags(tags.map(t => {
            if (t.tag === tag) {
                const lastTimeSlot = t.timeSlots[t.timeSlots.length - 1];
                const newVonTime = lastTimeSlot ? lastTimeSlot.bis : '';
                return { ...t, timeSlots: [...t.timeSlots, { von: newVonTime, bis: '' }] };
            }
            return t;
        }));
    };

    const handleRemoveTimeSlot = (tag: string, index: number) => {
        setTags(tags.map(t =>
            t.tag === tag ? { ...t, timeSlots: t.timeSlots.filter((_, i) => i !== index) } : t
        ));
    };

    const handleTimeSlotChange = (tag: string, index: number, field: keyof TimeSlot, value: string) => {
        setTags(tags.map(t => {
            if (t.tag === tag) {
                const updatedTimeSlots = [...t.timeSlots];

                updatedTimeSlots[index] = { ...updatedTimeSlots[index], [field]: value };

                if (field === 'bis' && index < updatedTimeSlots.length - 1) {
                    updatedTimeSlots[index + 1] = {
                        ...updatedTimeSlots[index + 1],
                        von: value
                    };
                }

                return { ...t, timeSlots: updatedTimeSlots };
            }
            return t;
        }));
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

    if (!isOpen) return null;

// ... (bestehender Code bis zum return-Statement)

    return (
        <div className='fixed inset-0 bg-base-300/60 flex items-center justify-center z-50 p-4 '>
            <div className='bg-base-200 rounded-xl shadow-xl h-full w-full m-2 md:m-16 relative flex flex-col overflow-y-auto'>
                <h1 className='bg-base-300/10 rounded-t-lg p-4 text-xl font-bold'>{initialPosition?.positionsId ? 'Position bearbeiten' : 'Neue Position hinzufügen'}</h1>
                <div className='p-4'>
                    <form onSubmit={handleSubmit} className='needs-validation peer grid gap-4'>
                        <div className='flex flex-wrap gap-4'>
                            <div>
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
                            <div>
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
                            <div className='flex items-center gap-1'>
                                <input
                                    type='checkbox'
                                    className='checkbox checkbox-secondary bg-white'
                                    checked={ganztagigAllDays}
                                    onChange={(e) => handleGanztagigAllDaysChange(e.target.checked)}
                                />
                                <label className='label-text'>Dauerposition</label>
                            </div>
                        </div>

                        {/* NEUES FELD: WEGWEISER */}
                        <div>
                            <label htmlFor='wegweiser' className='label-text'>Wegweiser:</label>
                            <textarea
                                id='wegweiser'
                                placeholder='Text für den Wegweiser'
                                className='textarea'
                                rows={3}
                                value={wegweiser}
                                onChange={(e) => setWegweiser(e.target.value)}
                            />
                        </div>

                        {/* NEUES FELD: SPRACHE */}
                        <div>
                            <label htmlFor='language' className='label-text'>Sprache:</label>
                            <select
                                id='language'
                                className='select'
                                value={language}
                                onChange={(e) => setLanguage(e.target.value)}
                            >
                                <option value="">Sprache auswählen ...</option>
                                {availableLanguages.length > 0 ? (
                                    availableLanguages.map((lang) => (
                                        <option key={lang} value={lang}>{lang}</option>
                                    ))
                                ) : (
                                    <option value="" disabled>Keine Sprachen in den App-Einstellungen definiert</option>
                                )}
                            </select>
                        </div>


                        <div>
                            <div className='flex flex-wrap gap-4 mb-4'>
                                <div>
                                    <select
                                        id='tag'
                                        className='select select-bordered'
                                        onChange={handleTagChange}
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
                            </div>

                            {tags.length > 0 && (
                                <div className='flex flex-wrap gap-4'>
                                    {tags
                                        .sort((a, b) => allDays.indexOf(a.tag) - allDays.indexOf(b.tag)) // <-- HIER IST DIE SORTIERUNG
                                        .map(tagWithTimeSlots => (
                                            <div key={tagWithTimeSlots.tag} className='border p-4 rounded-md mb-4'>
                                                <div className='flex justify-between items-center mb-2'>
                                                    <h4 className='text-lg font-semibold'>{tagWithTimeSlots.tag}</h4>
                                                    <button
                                                        type='button'
                                                        className='btn btn-sm btn-error'
                                                        onClick={() => handleRemoveTag(tagWithTimeSlots.tag)}>
                                                        Tag entfernen
                                                    </button>
                                                </div>

                                                {tagWithTimeSlots.timeSlots.map((timeSlot, index) => (
                                                    <div key={index} className='flex gap-4 mb-2 items-center'>
                                                        <div>
                                                            <label htmlFor={`von-${tagWithTimeSlots.tag}-${index}`}
                                                                   className='label-text'>Von</label>
                                                            <input
                                                                type='time'
                                                                id={`von-${tagWithTimeSlots.tag}-${index}`}
                                                                className='input'
                                                                value={timeSlot.von}
                                                                onChange={(e) => handleTimeSlotChange(tagWithTimeSlots.tag, index, 'von', e.target.value)}
                                                                required
                                                            />
                                                        </div>
                                                        <div>
                                                            <label htmlFor={`bis-${tagWithTimeSlots.tag}-${index}`}
                                                                   className='label-text'>Bis</label>
                                                            <input
                                                                type='time'
                                                                id={`bis-${tagWithTimeSlots.tag}-${index}`}
                                                                className='input'
                                                                value={timeSlot.bis}
                                                                onChange={(e) => handleTimeSlotChange(tagWithTimeSlots.tag, index, 'bis', e.target.value)}
                                                                required
                                                            />
                                                        </div>
                                                        {!ganztagigAllDays && tagWithTimeSlots.timeSlots.length > 1 && (
                                                            <button
                                                                type='button'
                                                                className='btn btn-sm btn-error mt-6'
                                                                onClick={() => handleRemoveTimeSlot(tagWithTimeSlots.tag, index)}>
                                                                -
                                                            </button>
                                                        )}
                                                    </div>
                                                ))}
                                                {!ganztagigAllDays && (
                                                    <button
                                                        type='button'
                                                        className='btn btn-sm btn-primary mt-2'
                                                        onClick={() => handleAddTimeSlot(tagWithTimeSlots.tag)}>
                                                        + Weitere Zeit hinzufügen
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                </div>
                            )}
                        </div>
                        <div>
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