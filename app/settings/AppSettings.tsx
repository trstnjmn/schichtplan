// AppSettings.tsx
'use client';

import React, { useState, useEffect } from "react";
import { db, auth } from '@/app/lib/firebase';
import { doc, onSnapshot, updateDoc, setDoc } from "firebase/firestore";
import { AppSettings as AppSettingsType } from '@/app/lib/types';
import { useRouter } from "next/navigation";

const settingsDocId = "app_settings";

export default function AppSettings() {
    const [settings, setSettings] = useState<AppSettingsType | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);
    const [newLanguage, setNewLanguage] = useState('');

    const router = useRouter();

    useEffect(() => {
        const unsubscribeAuth = auth.onAuthStateChanged((user) => {
            if (!user) {
                router.push('/login');
            } else {
                setCurrentUserId(user.uid);
            }
        });

        return () => unsubscribeAuth();
    }, [router]);

    useEffect(() => {
        if (!db || !currentUserId) {
            return;
        }

        const settingsDocRef = doc(db, 'settings', settingsDocId);
        const unsubscribe = onSnapshot(settingsDocRef, (docSnap) => {
            if (docSnap.exists()) {
                // Stellen Sie sicher, dass 'languages' ein Array ist
                const data = docSnap.data();
                setSettings({
                    active: data.active || false,
                    appName: data.appName || '',
                    languages: data.languages || [],
                } as AppSettingsType);
            } else {
                // Dokument initialisieren, falls es nicht existiert
                const defaultSettings = { active: true, appName: "Meine App", languages: [] };
                setDoc(settingsDocRef, defaultSettings);
                setSettings(defaultSettings);
            }
            setIsLoading(false);
        }, (error) => {
            console.error("Fehler beim Laden der App-Einstellungen:", error);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [currentUserId]);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);

        if (!settings || !db) {
            setIsSaving(false);
            return;
        }

        const settingsDocRef = doc(db, 'settings', settingsDocId);

        try {
            await updateDoc(settingsDocRef, {
                appName: settings.appName,
                active: settings.active,
                languages: settings.languages, // Sprachen-Array speichern
            });
            window.alert("Einstellungen erfolgreich gespeichert!");
        } catch (error) {
            console.error("Fehler beim Speichern der Einstellungen:", error);
            window.alert("Fehler beim Speichern der Einstellungen.");
        } finally {
            setIsSaving(false);
        }
    };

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
        return <div>Lade Einstellungen...</div>;
    }

    if (!settings) {
        return <div>Fehler beim Laden der Einstellungen.</div>;
    }

    return (
        <div className='p-4 bg-base-200'>
            <div className='card rounded-lg my-4 p-4'>
                <h2 className='text-xl font-bold mb-4'>App-Einstellungen</h2>
                <form onSubmit={handleSave} className='grid gap-4'>
                    <div className='form-control'>
                        <label className='label cursor-pointer justify-start gap-4'>
                            <span className='label-text'>App aktiv:</span>
                            <input
                                type='checkbox'
                                name='active'
                                className='checkbox checkbox-primary'
                                checked={settings.active}
                                onChange={handleInputChange}
                            />
                        </label>
                    </div>
                    <div className='form-control'>
                        <label className='label-text' htmlFor='appName'>App-Name:</label>
                        <input
                            type='text'
                            id='appName'
                            name='appName'
                            className='input input-bordered'
                            value={settings.appName}
                            onChange={handleInputChange}
                        />
                    </div>
                    {/* Neuer Abschnitt für Sprachen */}
                    <div className='form-control'>
                        <label className='label-text'>Sprachen:</label>
                        <div className='flex flex-wrap gap-2 mb-2'>
                            {settings.languages.map((lang, index) => (
                                <div key={index} className='badge badge-primary p-4'>
                                    {lang}
                                    <button
                                        type='button'
                                        onClick={() => handleRemoveLanguage(lang)}
                                        className='btn btn-circle btn-text btn-error'
                                    >
                                        <span className='icon-[tabler--x] size-5'></span>
                                    </button>
                                </div>
                            ))}
                        </div>
                        <div className='flex gap-2'>
                            <input
                                type='text'
                                className='input input-bordered input-sm flex-grow'
                                value={newLanguage}
                                onChange={(e) => setNewLanguage(e.target.value)}
                                placeholder='Neue Sprache hinzufügen'
                            />
                            <button
                                type='button'
                                className='btn btn-sm btn-accent'
                                onClick={handleAddLanguage}
                            >
                                Hinzufügen
                            </button>
                        </div>
                    </div>
                    <div className='flex justify-end'>
                        <button
                            type='submit'
                            className='btn btn-primary'
                            disabled={isSaving}>
                            {isSaving ? 'Speichern...' : 'Speichern'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}