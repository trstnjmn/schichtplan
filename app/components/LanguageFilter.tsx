'use client';

import React, { useEffect, useState } from 'react';
import getAppSettings from "@/app/lib/getAppSettings";

interface LanguageFilterProps {
    filterValue: string;
    onChange: (value: string) => void;
}

const LanguageFilter: React.FC<LanguageFilterProps> = ({ filterValue, onChange }) => {
    const [availableLanguages, setAvailableLanguages] = useState<string[]>([]);

    useEffect(() => {
        getAppSettings((settings) => {
            if (settings) {
                setAvailableLanguages(settings.languages || []);
            }
        });
    }, []);

    const handleChange = (value: string) => {
        onChange(value);
    };

    return (
        <div className='flex items-center'>
            <select
                id='languageFilter'
                className='select select-bordered'
                value={filterValue}
                onChange={(e) => handleChange(e.target.value)}
            >
                <option value=''>Alle Sprachen</option> {/* Option, um alle Sprachen anzuzeigen */}
                {availableLanguages.length > 0 ? (
                    availableLanguages.map((lang) => (
                        <option key={lang} value={lang}>{lang}</option>
                    ))
                ) : (
                    <option value="" disabled>Keine Sprachen in den App-Einstellungen definiert</option>
                )}
            </select>
        </div>
    );
};

export default LanguageFilter;
