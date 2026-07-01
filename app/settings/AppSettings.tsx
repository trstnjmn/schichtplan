'use client';

import React, { useState, useEffect, useRef } from "react";
import { db, auth } from '@/app/lib/firebase';
import { doc, onSnapshot, updateDoc, setDoc } from "firebase/firestore";
import { AppSettings as AppSettingsType } from '@/app/lib/types';
import { useRouter } from "next/navigation";
import {TrashIcon, EditIcon} from "@/app/components/Icons";

const settingsDocId = "app_settings";

export default function AppSettings() {
    const [settings, setSettings] = useState<AppSettingsType | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [newLanguage, setNewLanguage] = useState('');
    const [newLinkTitle, setNewLinkTitle] = useState('');
    const [newLinkUrl, setNewLinkUrl] = useState('');
    const [editingLinkIndex, setEditingLinkIndex] = useState<number | null>(null);
    const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

    const router = useRouter();
    const isInitialLoad = useRef(true);

    useEffect(() => {
        const unsubscribeAuth = auth.onAuthStateChanged((user) => {
            if (!user) {
                router.push('/login');
            }
        });
        return () => unsubscribeAuth();
    }, [router]);

    useEffect(() => {
        if (!db) return;

        const settingsDocRef = doc(db, 'settings', settingsDocId);

        const unsubscribe = onSnapshot(settingsDocRef, (docSnap) => {
            if (docSnap.exists()) {
                const data = docSnap.data() as AppSettingsType;
                setSettings({
                    active: data.active ?? false,
                    raeumungActive: data.raeumungActive ?? false,
                    eldersActive: data.eldersActive ?? false,
                    appName: data.appName ?? '',
                    languages: data.languages ?? [],
                    links: data.links ?? [],
                });
            } else {
                const defaultSettings = { active: true, raeumungActive: false, eldersActive: false, appName: "Meine App", languages: [], links: [] };
                setDoc(settingsDocRef, defaultSettings).catch(console.error);
                setSettings(defaultSettings);
            }
            setIsLoading(false);
        }, (error) => {
            console.error("Fehler beim Laden der App-Einstellungen:", error);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, []);

    useEffect(() => {
        if (isInitialLoad.current) {
            isInitialLoad.current = false;
            return;
        }

        if (!settings || !db) return;

        const handleSave = async () => {
            setSaveStatus('saving');
            const settingsDocRef = doc(db, 'settings', settingsDocId);
            try {
                await updateDoc(settingsDocRef, {
                    appName: settings.appName,
                    raeumungActive: settings.raeumungActive,
                    eldersActive: settings.eldersActive,
                    active: settings.active,
                    languages: settings.languages,
                    links: settings.links,
                });
                setSaveStatus('saved');
            } catch (error) {
                console.error("Fehler beim Speichern der Einstellungen:", error);
                setSaveStatus('error');
            }
        };

        const timeoutId = setTimeout(handleSave, 1000);
        return () => clearTimeout(timeoutId);
    }, [settings]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type, checked } = e.target;
        setSettings(prevSettings => {
            if (!prevSettings) return null;
            return {
                ...prevSettings,
                [name]: type === 'checkbox' ? checked : value
            };
        });
    };

    const handleAddLanguage = () => {
        if (newLanguage.trim() && settings && !settings.languages.includes(newLanguage.trim())) {
            setSettings(prevSettings => {
                if (!prevSettings) return null;
                return {
                    ...prevSettings,
                    languages: [...prevSettings.languages, newLanguage.trim()]
                };
            });
            setNewLanguage('');
        }
    };

    const handleRemoveLanguage = (langToRemove: string) => {
        setSettings(prevSettings => {
            if (!prevSettings) return null;
            return {
                ...prevSettings,
                languages: prevSettings.languages.filter(lang => lang !== langToRemove)
            };
        });
    };

    const handleAddOrUpdateLink = () => {
        if (!newLinkTitle.trim() || !newLinkUrl.trim() || !settings) return;

        setSettings(prev => {
            if (!prev) return null;
            if (editingLinkIndex !== null) {
                const updatedLinks = [...prev.links];
                updatedLinks[editingLinkIndex] = { title: newLinkTitle.trim(), link: newLinkUrl.trim() };
                return { ...prev, links: updatedLinks };
            }
            return { ...prev, links: [...prev.links, { title: newLinkTitle.trim(), link: newLinkUrl.trim() }] };
        });

        setNewLinkTitle('');
        setNewLinkUrl('');
        setEditingLinkIndex(null);
    };

    const handleEditLink = (index: number) => {
        if (!settings) return;
        setNewLinkTitle(settings.links[index].title);
        setNewLinkUrl(settings.links[index].link);
        setEditingLinkIndex(index);
    };

    const handleCancelEditLink = () => {
        setNewLinkTitle('');
        setNewLinkUrl('');
        setEditingLinkIndex(null);
    };

    const handleRemoveLink = (index: number) => {
        setSettings(prev => prev ? {
            ...prev,
            links: prev.links.filter((_, i) => i !== index)
        } : null);
        if (editingLinkIndex === index) {
            handleCancelEditLink();
        }
    };

    if (isLoading) {
        return <div className="text-center p-4">Lade Einstellungen...</div>;
    }

    if (!settings) {
        return <div className="text-center p-4 text-error">Fehler beim Laden der Einstellungen.</div>;
    }

    const getStatusMessage = () => {
        switch (saveStatus) {
            case 'saving': return <span className="text-info">Speichert...</span>;
            case 'saved': return <span className="text-success">Gespeichert!</span>;
            case 'error': return <span className="text-error">Fehler!</span>;
            default: return null;
        }
    };

    return (
        <div className='p-4'>
            <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-4 items-center'>
                <div className=''>
                    <input
                        type='text'
                        id='appName'
                        name='appName'
                        className='input input-bordered w-full'
                        value={settings.appName}
                        onChange={handleInputChange}
                        placeholder='Name der App'
                    />
                </div>
                <div className='flex flex-row items-center gap-1'>
                    <input
                        type='checkbox'
                        name='active'
                        className='checkbox checkbox-primary bg-base-100'
                        checked={settings.active}
                        onChange={handleInputChange}
                    />
                    <label className='label-text'>App aktivieren</label>
                </div>
                <div className='flex flex-row items-center gap-1'>
                    <input
                        type='checkbox'
                        name='raeumungActive'
                        className='checkbox checkbox-primary bg-base-100'
                        checked={settings.raeumungActive}
                        onChange={handleInputChange}
                    />
                    <label className='label-text'>Räumungshelfer aktivieren</label>
                </div>
                <div className='flex flex-row items-center gap-1'>
                    <input
                        type='checkbox'
                        name='eldersActive'
                        className='checkbox checkbox-primary bg-base-100'
                        checked={settings.eldersActive}
                        onChange={handleInputChange}
                    />
                    <label className='label-text'>Ältestenpositionen aktivieren</label>
                </div>
                <div className="text-sm">
                    {getStatusMessage()}
                </div>
            </div>
            <div className="divider my-0"></div>
            <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 my-4 items-center'>
                    <input
                        type='text'
                        className='input'
                        value={newLanguage}
                        onChange={(e) => setNewLanguage(e.target.value)}
                        placeholder='Neue Sprache hinzufügen'
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddLanguage();
                            }
                        }}
                    />
                    <button
                        type='button'
                        className='btn btn-primary'
                        onClick={handleAddLanguage}
                    >
                        Neue Sprache Hinzufügen
                    </button>
            </div>
            <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-4'>
                {settings.languages.length > 0 ? (
                    settings.languages.map((lang, index) => (
                        <div key={index} className='card flex flex-row gap-2 items-center justify-between p-2'>
                            <p>
                                {lang}
                            </p>
                            <button
                                type='button'
                                onClick={() => handleRemoveLanguage(lang)}
                                className='btn btn-text text-error'
                                aria-label='Sprache löschen'
                                title='Sprache löschen'
                            >
                                <TrashIcon/>
                            </button>
                        </div>
                    ))
                ) : (
                    <span
                        className="text-sm text-gray-500 italic">Noch keine Sprachen hinzugefügt.</span>
                )}
            </div>
            <div className="divider my-0"></div>
            <div className='grid grid-cols-1 md:grid-cols-3 gap-4 my-4 items-center'>
                <input
                    type='text'
                    className='input'
                    value={newLinkTitle}
                    onChange={(e) => setNewLinkTitle(e.target.value)}
                    placeholder='Titel'
                />
                <input
                    type='url'
                    className='input'
                    value={newLinkUrl}
                    onChange={(e) => setNewLinkUrl(e.target.value)}
                    placeholder='https://...'
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddOrUpdateLink();
                        }
                    }}
                />
                <div className="flex gap-2">
                    <button type='button' className='btn btn-primary' onClick={handleAddOrUpdateLink}>
                        {editingLinkIndex !== null ? 'Link Speichern' : 'Link Hinzufügen'}
                    </button>
                    {editingLinkIndex !== null && (
                        <button type='button' className='btn btn-ghost' onClick={handleCancelEditLink}>
                            Abbrechen
                        </button>
                    )}
                </div>
            </div>
            <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-4'>
                {settings.links.length > 0 ? (
                    settings.links.map((l, index) => (
                        <div key={index} className='card flex flex-row gap-2 items-center justify-between p-2'>
                            <div className="flex flex-col overflow-hidden">
                                <span className="truncate">{l.title}</span>
                                <span className="text-xs text-gray-500 truncate">{l.link}</span>
                            </div>
                            <div className="flex gap-1">
                                <button
                                    type='button'
                                    onClick={() => handleEditLink(index)}
                                    className='btn btn-text'
                                    aria-label='Link bearbeiten'
                                    title='Link bearbeiten'
                                >
                                    <EditIcon/>
                                </button>
                                <button
                                    type='button'
                                    onClick={() => handleRemoveLink(index)}
                                    className='btn btn-text text-error'
                                    aria-label='Link löschen'
                                    title='Link löschen'
                                >
                                    <TrashIcon/>
                                </button>
                            </div>
                        </div>
                    ))
                ) : (
                    <span className="text-sm text-gray-500 italic">Noch keine Links hinzugefügt.</span>
                )}
            </div>
        </div>
    );
}