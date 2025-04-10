// AddPosition.tsx
import React, {useEffect, useState} from "react";
import getPositionen, {Positionen, Tag} from "@/app/lib/getPositionen";
import { Mitarbeiter } from "@/app/lib/getMitarbeiter";

interface AddPositionProps {
    label: string;
    timeTag: Tag;
    setTimeTag: React.Dispatch<React.SetStateAction<Tag>>;
    mitarbeiter: Mitarbeiter[];
    tagesSlots: Tag[];
}

const AddPosition = ({ label, timeTag, setTimeTag, mitarbeiter, tagesSlots }: AddPositionProps) => {
    const [positionen, setPositionen] = useState<Positionen[]>([]);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            getPositionen((fetchedPositionen) => {
                setPositionen(fetchedPositionen);
            });
        }
    }, []);

    useEffect(() => {
        console.log(positionen);
    }, [positionen]);

    const getDayFromLabel = (label: string): 'freitag' | 'samstag' | 'sonntag' | null => {
        if (label.startsWith('Freitag')) return 'freitag';
        if (label.startsWith('Samstag')) return 'samstag';
        if (label.startsWith('Sonntag')) return 'sonntag';
        return null;
    };

    const day = getDayFromLabel(label);

    const filteredMitarbeiter = mitarbeiter.filter((m) => {
        if (!m.verfuegbareSchichten.includes(label)) {
            return false;
        }

        if (m.extraschicht) {
            return true;
        }

        // Check if the employee is already assigned to any position on the current day in 'positionen'
        const isAssignedInPositionen = Object.keys(positionen)
            .filter(key => key.startsWith(day || ''))
            .some(key => positionen[key]?.mitarbeiter === m.name);

        if (isAssignedInPositionen) {
            return false;
        }

        if (day === 'freitag') {
            return !tagesSlots.some(slot => slot !== timeTag && slot.mitarbeiter === m.name);
        }
        if (day === 'samstag') {
            return !tagesSlots.some(slot => slot !== timeTag && slot.mitarbeiter === m.name);
        }
        if (day === 'sonntag') {
            return !tagesSlots.some(slot => slot !== timeTag && slot.mitarbeiter === m.name);
        }

        return true;
    });
    return (
        <div className="card p-4 col-span-1">
            <label className="text-lg label-text">{label}</label>
            <div className="flex flex-row gap-4">
                <input
                    type="time"
                    value={timeTag.von}
                    onChange={(e) => setTimeTag({ ...timeTag, von: e.target.value })}
                    className="input w-full"
                    placeholder="Uhrzeit von"
                />
                <input
                    type="time"
                    value={timeTag.bis}
                    onChange={(e) => setTimeTag({ ...timeTag, bis: e.target.value })}
                    className="input w-full"
                    placeholder="Uhrzeit bis"
                />
                <div className="label cursor-pointer flex flex-row items-center">
                    <input
                        type="checkbox"
                        checked={timeTag.pause}
                        onChange={(e) => setTimeTag({ ...timeTag, pause: e.target.checked })}
                        className="checkbox"
                    />
                    <span className="label-text">Pause</span>
                </div>
            </div>
            <select
                value={timeTag.mitarbeiter}
                onChange={(e) => setTimeTag({ ...timeTag, mitarbeiter: e.target.value })}
                className="input w-full mt-4"
            >
                <option value="">Mitarbeiter wählen...</option>
                {filteredMitarbeiter.map((m) => (
                    <option key={m.mitarbeiterId} value={m.name}>
                        {m.name}
                    </option>
                ))}
            </select>
        </div>
    );
};

export default AddPosition;