'use client';

// app/components/MitarbeiterListe.tsx
import React, {useEffect, useState} from 'react';
import {
    ExtraSchichtIcon,
    FunkIcon,
    RaeumungspositionIcon,
    ElderIcon,
    EditIcon,
    TrashIcon,
    TeamHeader
} from "@/app/components/Icons";
import {Mitarbeiter, DayWithTimeSlots, TimeSlot, Teams} from "@/app/lib/types";
import getTeams from "@/app/lib/getTeams";

interface MitarbeiterListeProps {
    mitarbeiter: Mitarbeiter[];
    handleEdit: (mitarbeiterItem: Mitarbeiter) => void;
    handleDelete: (mitarbeiterItem: Mitarbeiter) => Promise<void>;
}

const weekdays = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

const normalizeVerfuegbareSchichten = (data: DayWithTimeSlots[] | string | undefined): DayWithTimeSlots[] => {
    if (Array.isArray(data)) {
        return data;
    }
    if (typeof data === 'string') {
        const schichtStrings = data.split(';').map(s => s.trim()).filter(s => s);
        const groupedSchichten: { [key: string]: string[] } = {};
        schichtStrings.forEach(schicht => {
            const [tag, ...zeitTeile] = schicht.split(' ');
            if (tag && zeitTeile.length > 0) {
                if (!groupedSchichten[tag]) {
                    groupedSchichten[tag] = [];
                }
                groupedSchichten[tag].push(zeitTeile.join(' '));
            }
        });

        const newFormat: DayWithTimeSlots[] = [];
        for (const tag in groupedSchichten) {
            const timeSlots: TimeSlot[] = groupedSchichten[tag].map(zeitString => {
                const [von, bis] = zeitString.split('-');
                return { von, bis };
            });
            newFormat.push({ tag, timeSlots });
        }
        return newFormat;
    }
    return [];
};


const MitarbeiterListe: React.FC<MitarbeiterListeProps> = ({ mitarbeiter, handleEdit, handleDelete }) => {
    const [teams, setTeams] = useState<Teams[]>([]);

    useEffect(() => {
        getTeams((teams) => {
            setTeams(teams);
        });
    })

    return (
        <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-4'>
            {mitarbeiter.map((mitarbeiterItem) => {
                const normalizedSchichten = normalizeVerfuegbareSchichten(mitarbeiterItem.verfuegbareSchichten);
                return (
                    <div key={mitarbeiterItem.mitarbeiterId} className='card bg-base-100 shadow-xl p-4'>
                        <div className='card-header flex items-center justify-between gap-2 p-0'>
                            <h5 className='card-title'>{mitarbeiterItem.name}</h5>
                            <div className='flex items-center gap-1'>
                                <button
                                    className='btn btn-text'
                                    aria-label='Mitarbeiter bearbeiten'
                                    title='Mitarbeiter bearbeiten'
                                    onClick={() => handleEdit(mitarbeiterItem)}
                                >
                                    <EditIcon />
                                </button>
                                <button
                                    className='btn btn-text text-error'
                                    aria-label='Mitarbeiter Löschen'
                                    title='Löschen'
                                    onClick={() => handleDelete(mitarbeiterItem)}
                                >
                                    <TrashIcon />
                                </button>
                            </div>
                        </div>
                        <div className="card-body p-0 font-base">
                            <div
                                className="w-full h-1 rounded-lg mb-4"
                                style={{ backgroundColor: teams.find(t => t.team === mitarbeiterItem.team)?.color || "#000000" }}
                            ></div>
                            <div className='flex flex-row items-center gap-2'>
                                <div className='flex flex-row'>
                                    <span className='font-bold mr-2'>Team:</span>
                                    <TeamHeader teamHeader={mitarbeiterItem.team}/>
                                </div>
                                {mitarbeiterItem.extraschicht && <ExtraSchichtIcon/>}
                                {mitarbeiterItem.funk && <FunkIcon/>}
                                {mitarbeiterItem.raeumungsposition && <RaeumungspositionIcon/>}
                                {mitarbeiterItem.elder && <ElderIcon/>}
                            </div>
                            <div className="max-h-18 overflow-auto">
                                <p><span className='font-bold mr-2'>Info:</span>{mitarbeiterItem.details || '-'} </p>
                            </div>
                            <div>
                                <p><span className='font-bold mr-2'>Sprachen:</span>
                                    {mitarbeiterItem.languages.map((language, index) => (
                                        <span key={index} className='mr-2'>{language};</span>
                                    )) || (
                                        <span>-</span>
                                    )}
                                </p>
                            </div>
                            <p className='font-bold mt-2'>Verfügbare Zeiten:</p>
                            {normalizedSchichten
                                .sort((a, b) => weekdays.indexOf(a.tag) - weekdays.indexOf(b.tag))
                                .map((dayWithTimeSlots) => (
                                    <div key={dayWithTimeSlots.tag} className='flex flex-wrap bg-base-200 items-center'>
                                        <span className='font-semibold mr-2'>{dayWithTimeSlots.tag}:</span>
                                        {dayWithTimeSlots.timeSlots.map((timeSlot, index) => (
                                            <span key={index}>
                                                {timeSlot.von} - {timeSlot.bis}
                                                {index < dayWithTimeSlots.timeSlots.length - 1 && ', '}
                                            </span>
                                        ))}
                                    </div>
                                ))}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default MitarbeiterListe;