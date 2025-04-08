// Card.tsx
import React from "react";
import { Tag } from "@/app/lib/getPositionen";
import { Mitarbeiter } from "@/app/lib/getMitarbeiter";

interface AddPositionProps {
    label: string;
    timeTag: Tag;
    setTimeTag: React.Dispatch<React.SetStateAction<Tag>>;
    mitarbeiter: Mitarbeiter[];
}

const AddPosition = ({ label, timeTag, setTimeTag, mitarbeiter }: AddPositionProps) => {
    // Filter the employees who are available for the given shift (label)
    const filteredMitarbeiter = mitarbeiter.filter((m) =>
        m.verfuegbareSchichten.split(";").includes(label) // Check if the label exists in the available shifts
    );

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
