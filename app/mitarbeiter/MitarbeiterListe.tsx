// app/components/MitarbeiterListe.tsx
import React from 'react';
import {
    ExtraSchichtIcon,
    FunkIcon,
    RaeumungspositionIcon,
    ElderIcon,
    EditIcon,
    TrashIcon, ChairIcon, LanguagesIcon
} from "@/app/components/Icons";
import { Mitarbeiter, DayWithTimeSlots, TimeSlot } from "@/app/lib/types";

interface MitarbeiterListeProps {
    mitarbeiter: Mitarbeiter[];
    handleEdit: (mitarbeiterItem: Mitarbeiter) => void;
    handleDelete: (mitarbeiterItem: Mitarbeiter) => Promise<void>;
}

const weekdays = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

const normalizeVerfuegbareSchichten = (data: any): DayWithTimeSlots[] => {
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
    return (
        <>
            <div className='card rounded-lg hidden md:block'>
                <div className='overflow-x-auto w-full rounded-lg'>
                    <table className='table-striped table'>
                        <thead>
                        <tr className='bg-base-300/20 card-title rounded-lg'>
                            <th>Name</th>
                            <th>Team</th>
                            <th>Einsatz</th>
                            <th>Verfügbare Zeiten</th>
                            <th>Aktionen</th>
                        </tr>
                        </thead>
                        <tbody className='text-lg'>
                        {mitarbeiter.map((mitarbeiterItem) => {
                            const normalizedSchichten = normalizeVerfuegbareSchichten(mitarbeiterItem.verfuegbareSchichten);
                            return (
                                <tr key={mitarbeiterItem.mitarbeiterId}>
                                    <td className='text-xl font-bold'>{mitarbeiterItem.name}</td>
                                    <td className='text-xl'>{mitarbeiterItem.team}</td>
                                    <td>
                                        <div className='flex flex-row items-center gap-2'>
                                            {mitarbeiterItem.extraschicht && <ExtraSchichtIcon />}
                                            {mitarbeiterItem.funk && <FunkIcon />}
                                            {mitarbeiterItem.raeumungsposition && <RaeumungspositionIcon />}
                                            {mitarbeiterItem.elder && <ElderIcon />}
                                        </div>
                                    </td>
                                    <td>
                                        {normalizedSchichten
                                            .sort((a, b) => weekdays.indexOf(a.tag) - weekdays.indexOf(b.tag))
                                            .map((dayWithTimeSlots) => (
                                                <div key={dayWithTimeSlots.tag}>
                                                    <span className='font-bold'>{dayWithTimeSlots.tag}:</span>{' '}
                                                    {dayWithTimeSlots.timeSlots.map((timeSlot, index) => (
                                                        <span key={index}>
                                                            {timeSlot.von} - {timeSlot.bis}
                                                            {index < dayWithTimeSlots.timeSlots.length - 1 && ', '}
                                                        </span>
                                                    ))}
                                                </div>
                                            ))}
                                    </td>
                                    <td>
                                        <button className='btn btn-text mr-2'
                                                aria-label='Mitarbeiter bearbeiten'
                                                title='Mitarbeiter bearbeiten'
                                                onClick={() => handleEdit(mitarbeiterItem)}>
                                            <EditIcon />
                                        </button>
                                        <button
                                            className='btn btn-text btn-error'
                                            aria-label='Mitarbeiter Löschen'
                                            title='Löschen'
                                            onClick={() => handleDelete(mitarbeiterItem)}
                                        >
                                            <TrashIcon />
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                        </tbody>
                    </table>
                </div>
            </div>
            <div className="card rounded-lg md:hidden text-lg ">
                <div className="overflow-x-auto w-full rounded-lg">
                    <table className="table-striped table">
                        <thead>
                        <tr className='bg-base-300/20 card-title rounded-lg'>
                            <th>Mitarbeiter</th>
                        </tr>
                        </thead>
                        <tbody>
                        {mitarbeiter.map((mitarbeiterItem) => {
                            const normalizedSchichten = normalizeVerfuegbareSchichten(mitarbeiterItem.verfuegbareSchichten);
                            return (
                                <tr key={mitarbeiterItem.mitarbeiterId} className='items-center'>
                                    <td>
                                        <div className='flex flex-row justify-between items-center gap-1 mb-2'>
                                            <div>
                                                <p className='text-xl font-bold'>{mitarbeiterItem.name}</p>
                                            </div>
                                            <div className="flex flex-row ml-4">
                                                <button className='btn btn-circle btn-text'
                                                        aria-label='Mitarbeiter bearbeiten'
                                                        title='Mitarbeiter bearbeiten'
                                                        onClick={() => handleEdit(mitarbeiterItem)}>
                                                    <span className='icon-[tabler--pencil] size-5'></span>
                                                </button>
                                                <button
                                                    className='btn btn-circle btn-text btn-error'
                                                    aria-label='Mitarbeiter Löschen'
                                                    title='Löschen'
                                                    onClick={() => handleDelete(mitarbeiterItem)}
                                                >
                                                    <span className='icon-[tabler--trash] size-5'></span>
                                                </button>
                                            </div>
                                        </div>
                                        <div className='flex flex-row items-center gap-2 mb-2'>
                                            <p><span className='font-bold'>Team: </span>{mitarbeiterItem.team}</p>
                                            {mitarbeiterItem.extraschicht && <ExtraSchichtIcon />}
                                            {mitarbeiterItem.funk && <FunkIcon />}
                                            {mitarbeiterItem.raeumungsposition && <RaeumungspositionIcon />}
                                            {mitarbeiterItem.elder && <ElderIcon />}
                                        </div>
                                        {normalizedSchichten
                                            .sort((a, b) => weekdays.indexOf(a.tag) - weekdays.indexOf(b.tag))
                                            .map((dayWithTimeSlots) => (
                                                <div key={dayWithTimeSlots.tag} className='mb-2'>
                                                    <span className='font-bold'>{dayWithTimeSlots.tag}:</span>{' '}
                                                    {dayWithTimeSlots.timeSlots.map((timeSlot, index) => (
                                                        <span key={index}>
                                                            {timeSlot.von} - {timeSlot.bis}
                                                            {index < dayWithTimeSlots.timeSlots.length - 1 && ', '}
                                                        </span>
                                                    ))}
                                                </div>
                                            ))}
                                    </td>
                                </tr>
                            );
                        })}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
};

export default MitarbeiterListe;