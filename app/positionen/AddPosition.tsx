// AddPosition.tsx
import React, {useEffect, useState} from "react";
import getPositionen, {Tag} from "@/app/lib/getPositionen";
import { Mitarbeiter } from "@/app/lib/getMitarbeiter";

interface AddPositionProps {
    label: string;
    timeTag: Tag;
    setTimeTag: React.Dispatch<React.SetStateAction<Tag>>;
    mitarbeiter: Mitarbeiter[];
    tagesSlots: Tag[]; // Array of Tag objects for the current day
}

// Define the expected structure for the positionen state if it's an object map
// This assumes keys are strings and values are Tag objects. Adjust if needed.
type PositionenMap = Record<string, Tag>;

const AddPosition = ({ label, timeTag, setTimeTag, mitarbeiter, tagesSlots }: AddPositionProps) => {
    // --- FIX: Use the correct type for the state and initialize as an object ---
    const [positionen, setPositionen] = useState<PositionenMap>({});

    useEffect(() => {
        if (typeof window !== 'undefined') {
            // Assuming getPositionen's callback provides data matching PositionenMap
            // You might want to add an explicit type annotation to fetchedPositionen if possible
            getPositionen((fetchedPositionen /*: PositionenMap */) => {
                // Basic check if fetched data is an object (optional but good practice)
                if (typeof fetchedPositionen === 'object' && fetchedPositionen !== null && !Array.isArray(fetchedPositionen)) {
                    setPositionen(fetchedPositionen);
                } else {
                    console.error("Fetched positionen data is not the expected object map:", fetchedPositionen);
                    setPositionen({}); // Reset to empty object on error
                }
            });
        }
    }, []);

    // Optional: Log positionen to verify its structure after fetch
    useEffect(() => {
        console.log("Positionen state:", positionen);
    }, [positionen]);

    const getDayFromLabel = (label: string): 'freitag' | 'samstag' | 'sonntag' | null => {
        if (label.startsWith('Freitag')) return 'freitag';
        if (label.startsWith('Samstag')) return 'samstag';
        if (label.startsWith('Sonntag')) return 'sonntag';
        return null;
    };

    const day = getDayFromLabel(label);

    const filteredMitarbeiter = mitarbeiter.filter((m) => {
        // Condition 1: Check availability for the specific shift label
        if (!m.verfuegbareSchichten.includes(label)) {
            return false;
        }

        // Condition 2: Allow extraschicht regardless of other assignments
        if (m.extraschicht) {
            return true;
        }

        // --- FIX: Check day is not null before using it ---
        if (day) {
            // Condition 3: Check if already assigned in the global 'positionen' map for the current day
            const isAssignedInPositionen = Object.keys(positionen)
                // Filter keys belonging to the current day
                .filter(key => key.startsWith(day))
                // Check if any of those positions are assigned to the current mitarbeiter
                .some(key => positionen[key]?.mitarbeiter === m.name); // Now type-safe

            if (isAssignedInPositionen) {
                return false;
            }

            // Condition 4: Check if assigned in *other* slots within the *same day* ('tagesSlots')
            // Ensure comparison excludes the current timeTag being edited
            const isAssignedInOtherTagesSlots = tagesSlots.some(slot =>
                slot !== timeTag && // Exclude the exact Tag instance being currently configured
                slot.mitarbeiter === m.name
            );

            if (isAssignedInOtherTagesSlots) {
                return false;
            }
        } else {
            // If day cannot be determined, maybe filter them out? Or handle as needed.
            console.warn(`Could not determine day from label: ${label}`);
            // return false; // Decide how to handle shifts with undeterminable days
        }


        // If none of the excluding conditions are met, the mitarbeiter is available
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