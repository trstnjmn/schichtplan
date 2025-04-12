'use client';

// AddPosition.tsx
import React, {useEffect, useState} from "react";
import getMitarbeiter from "@/app/lib/getMitarbeiter";
import {Mitarbeiter} from "@/app/lib/types";

const SelectMitarbeiter = () => {
    const [mitarbeiter, setMitarbeiter] = useState<Mitarbeiter[]>([]);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            getMitarbeiter((fetchedMitarbeiter) => {
                setMitarbeiter(fetchedMitarbeiter);
            });
        }
    }, []);

    return (
        <div className="col-span-1">
            <label className="text-lg label-text">Schicht</label>
            <div className="flex flex-row gap-4">
                <p>07:30</p>
                <p>10:00</p>

            </div>
            <select
                className="input w-full mt-4"
            >
                <option>Mitarbeiter wählen...</option>
                {mitarbeiter.map((m) => (
                    <option key={m.mitarbeiterId} value={m.name}>
                        {m.name}
                    </option>
                ))}
            </select>
        </div>
    );
};

export default SelectMitarbeiter;