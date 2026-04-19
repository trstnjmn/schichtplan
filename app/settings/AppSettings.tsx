'use client';

import React, { useState, useEffect, useRef } from "react";
import { db, auth } from '@/app/lib/firebase';
import { doc, onSnapshot, updateDoc, setDoc } from "firebase/firestore";
import { AppSettings as AppSettingsType } from '@/app/lib/types';
import { useRouter } from "next/navigation";
import {TrashIcon} from "@/app/components/Icons";

const settingsDocId = "app_settings";

export default function AppSettings() {
    const [settings, setSettings] = useState<AppSettingsType | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [newLanguage, setNewLanguage] = useState('');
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
                });
            } else {
                const defaultSettings = { active: true, raeumungActive: false, eldersActive: false, appName: "Meine App", languages: [] };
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
        </div>
    );
}