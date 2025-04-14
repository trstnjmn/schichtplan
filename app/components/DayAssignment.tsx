// DayAssignment.tsx
import React from 'react';
import { MitarbeiterMitZuweisungen, Position } from "@/app/lib/types";

interface DayAssignmentProps {
    tag: string;
    mitarbeiter: MitarbeiterMitZuweisungen;
    positionenListe: Position[];
    handleSchichtZuweisen: (mitarbeiterId: string, schichtId: string | null, tag: string, index: number) => Promise<void>;
    getZuweisung: (m: MitarbeiterMitZuweisungen, tag: string, index: number) => Position | null;
    mitarbeiterListe: MitarbeiterMitZuweisungen[];
}

const DayAssignment: React.FC<DayAssignmentProps> = ({
                                                         tag,
                                                         mitarbeiter,
                                                         positionenListe,
                                                         handleSchichtZuweisen,
                                                         getZuweisung,
                                                         mitarbeiterListe,
                                                     }) => {
    const numSchichten = mitarbeiter.extraschicht ? 3 : 1;

    return (
        <div>
            <label className="block text-sm font-medium text-gray-700">{tag}</label>
            <div>
                {Array.from({length: numSchichten}).map((_, index) => (
                    (index === 0 || (index === 1 && getZuweisung(mitarbeiter, tag, 0)) || (index === 2 && getZuweisung(mitarbeiter, tag, 0) && getZuweisung(mitarbeiter, tag, 1))) && (
                        <select
                            key={`${tag.toLowerCase()}-${index}`}
                            className="select select-bordered w-full mt-1"
                            value={getZuweisung(mitarbeiter, tag, index)?.positionsId || ''}
                            onChange={(e) => handleSchichtZuweisen(mitarbeiter.mitarbeiterId!, e.target.value || null, tag, index)}
                        >
                            <option value="">-- Schicht wählen --</option>
                            {positionenListe
                                .filter((pos) => {
                                    const position = pos as Position;
                                    const isPositionAssignedToOther = mitarbeiterListe.some(otherMitarbeiter => {
                                        if (otherMitarbeiter.mitarbeiterId !== mitarbeiter.mitarbeiterId) {
                                            for (let i = 0; i < (otherMitarbeiter.extraschicht ? 3 : 1); i++) {
                                                const otherZuweisungsFeldName = `${tag.toLowerCase()}Zuweisung${i + 1}`;
                                                if ((otherMitarbeiter[otherZuweisungsFeldName] as Position)?.positionsId === position.positionsId) {
                                                    return true;
                                                }
                                            }
                                        }
                                        return false;
                                    });
                                    return (
                                        !isPositionAssignedToOther &&
                                        mitarbeiter.verfuegbareSchichten
                                            .toLowerCase()
                                            .split('; ')
                                            .map(s => s.trim())
                                            .includes(position.schicht.toLowerCase()) &&
                                        position.schicht.startsWith(tag) &&
                                        position.team === mitarbeiter.team &&
                                        (!position.funk || mitarbeiter.funk) &&
                                        (!position.raeumungsposition || mitarbeiter.raeumungsposition)
                                    );
                                })
                                .sort((a, b) => (a as Position).position.localeCompare((b as Position).position))
                                .map((position) => (
                                    <option key={position.positionsId} value={position.positionsId}>
                                        {position.position}: {position.schicht.split(' ')[1]} {position.von} - {position.bis}
                                    </option>
                                ))}
                        </select>
                    )
                ))}
            </div>

        </div>
    );
};

export default DayAssignment;