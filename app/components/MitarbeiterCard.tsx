import React, { memo } from 'react';
import {
    ExtraSchichtIcon,
    FunkIcon,
    RaeumungspositionIcon,
    ElderIcon,
    EditIcon,
    TrashIcon,
    TeamHeader
} from "@/app/components/Icons";
import { Mitarbeiter, DayWithTimeSlots } from "@/app/lib/types";

interface MitarbeiterCardProps {
    mitarbeiter: Mitarbeiter;
    onEdit: (mitarbeiter: Mitarbeiter) => void;
    onDelete: (mitarbeiter: Mitarbeiter) => Promise<void>;
    normalizedSchichten: DayWithTimeSlots[];
}

const weekdays = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

// Memoized helper function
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

        return Object.entries(groupedSchichten).map(([tag, zeiten]) => ({
            tag,
            timeSlots: zeiten.map(zeitString => {
                const [von, bis] = zeitString.split('-');
                return { von, bis };
            })
        }));
    }
    return [];
};

// Memoized MitarbeiterCard component
const MitarbeiterCard = memo(({ mitarbeiter, onEdit, onDelete, normalizedSchichten }: MitarbeiterCardProps) => (
    <div className='card bg-base-100 shadow-xl p-4'>
        <div className='card-header flex items-center justify-between gap-2 p-0'>
            <h5 className='card-title'>{mitarbeiter.name}</h5>
            <div className='flex items-center gap-1'>
                <button
                    className='btn btn-text'
                    aria-label='Mitarbeiter bearbeiten'
                    title='Mitarbeiter bearbeiten'
                    onClick={() => onEdit(mitarbeiter)}
                >
                    <EditIcon />
                </button>
                <button
                    className='btn btn-text text-error'
                    aria-label='Mitarbeiter Löschen'
                    title='Löschen'
                    onClick={() => onDelete(mitarbeiter)}
                >
                    <TrashIcon />
                </button>
            </div>
        </div>
        <div className="card-body p-0 font-base">
            <div className="divider my-2"></div>
            <div className='flex flex-row items-center gap-2'>
                <div className='flex flex-row'>
                    <span className='font-bold mr-2'>Team:</span>
                    <TeamHeader teamHeader={mitarbeiter.team}/>
                </div>
                {mitarbeiter.extraschicht && <ExtraSchichtIcon/>}
                {mitarbeiter.funk && <FunkIcon/>}
                {mitarbeiter.raeumungsposition && <RaeumungspositionIcon/>}
                {mitarbeiter.elder && <ElderIcon/>}
            </div>
            <div className="max-h-20 overflow-auto">
                <p className='font-bold mt-2'>Details:</p>
                <p><span className='font-bold mr-2'>Info:</span>{mitarbeiter.details || '-'} </p>
            </div>
            <p className='font-bold mt-2'>Verfügbare Zeiten:</p>
            {normalizedSchichten.map((dayWithTimeSlots) => (
                <div key={dayWithTimeSlots.tag} className='flex flex-wrap items-center'>
                    <span className='font-semibold mr-1'>{dayWithTimeSlots.tag}: </span>
                    {dayWithTimeSlots.timeSlots.map((timeSlot, index) => (
                        <span key={`${dayWithTimeSlots.tag}-${timeSlot.von}-${timeSlot.bis}`}>
                            {timeSlot.von} - {timeSlot.bis}
                            {index < dayWithTimeSlots.timeSlots.length - 1 && ', '}
                        </span>
                    ))}
                </div>
            ))}
        </div>
    </div>
));

MitarbeiterCard.displayName = 'MitarbeiterCard';

interface MitarbeiterListeProps {
    mitarbeiter: Mitarbeiter[];
    handleEdit: (mitarbeiterItem: Mitarbeiter) => void;
    handleDelete: (mitarbeiterItem: Mitarbeiter) => Promise<void>;
}

const MitarbeiterListe: React.FC<MitarbeiterListeProps> = ({ mitarbeiter, handleEdit, handleDelete }) => {
    return (
        <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-4'>
            {mitarbeiter.map((mitarbeiterItem) => {
                const normalizedSchichten = normalizeVerfuegbareSchichten(mitarbeiterItem.verfuegbareSchichten)
                    .sort((a, b) => weekdays.indexOf(a.tag) - weekdays.indexOf(b.tag));

                return (
                    <MitarbeiterCard
                        key={mitarbeiterItem.mitarbeiterId}
                        mitarbeiter={mitarbeiterItem}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                        normalizedSchichten={normalizedSchichten}
                    />
                );
            })}
        </div>
    );
};

export default memo(MitarbeiterListe);