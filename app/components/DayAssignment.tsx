// DayAssignment.tsx
import React, {memo} from 'react';
import { MitarbeiterMitZuweisungen, Position } from "@/app/lib/types";

interface DayAssignmentProps {
    tag: string;
    mitarbeiter: MitarbeiterMitZuweisungen;
    positionenListe: Position[];
    handleSchichtZuweisen: (mitarbeiterId: string, schichtId: string | null, tag: string, index: number) => Promise<void>;
    getZuweisung: (m: MitarbeiterMitZuweisungen, tag: string, index: number) => Position | null;
    mitarbeiterListe: MitarbeiterMitZuweisungen[];
}

const DayAssignment: React.FC<DayAssignmentProps> = memo(
    ({
         tag,
         mitarbeiter,
         positionenListe,
         handleSchichtZuweisen,
         getZuweisung,
         mitarbeiterListe,
     }) => {
        const numSchichten = mitarbeiter.extraschicht ? 3 : 1;

        // Memoize the filtered positionenListe for this Mitarbeiter and tag
        const filteredPositionen = React.useMemo(() => {
            return positionenListe.filter((pos) => {
                const position = pos as Position;
                const isPositionAssignedToOther = mitarbeiterListe.some(otherMitarbeiter => {
                    if (otherMitarbeiter.mitarbeiterId !== mitarbeiter.mitarbeiterId) {
                        for (let i = 0; i < (otherMitarbeiter.extraschicht ? 3 : 1); i++) {
                            const otherZuweisungsFeldName = `<span class="math-inline">\{tag\.toLowerCase\(\)\}Zuweisung</span>{i + 1}`;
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
            }).sort((a, b) => (a as Position).position.localeCompare((b as Position).position));
        }, [tag, mitarbeiter, positionenListe, mitarbeiterListe]); // Dependencies for memoization

        return (
            <div>
                <label className="block text-sm font-medium text-gray-700">{tag}</label>
                <div>
                    {Array.from({length: numSchichten}).map((_, index) => (
                        (index === 0 || (index === 1 && getZuweisung(mitarbeiter, tag, 0)) || (index === 2 && getZuweisung(mitarbeiter, tag, 0) && getZuweisung(mitarbeiter, tag, 1))) && (
                            <select
                                key={`${mitarbeiter.mitarbeiterId}-${tag.toLowerCase()}-${index}`}
                                className="select select-bordered w-full mt-1"
                                value={getZuweisung(mitarbeiter, tag, index)?.positionsId || ''}
                                onChange={(e) => handleSchichtZuweisen(mitarbeiter.mitarbeiterId!, e.target.value || null, tag, index)}
                            >
                                <option value="">-- Schicht wählen --</option>
                                {filteredPositionen.map((position) => (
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
    },
    (prevProps, nextProps) => {
        // Custom comparison function for memoization
        return (
            prevProps.tag === nextProps.tag &&
            prevProps.mitarbeiter === nextProps.mitarbeiter &&
            prevProps.positionenListe === nextProps.positionenListe &&
            prevProps.mitarbeiterListe === nextProps.mitarbeiterListe &&
            prevProps.handleSchichtZuweisen === nextProps.handleSchichtZuweisen &&
            prevProps.getZuweisung === nextProps.getZuweisung // Ensure getZuweisung is also included in the comparison

            // prevProps.children === nextProps.children, // If there are any other props that affect rendering
        );
    }
);

DayAssignment.displayName = 'DayAssignment';
export default DayAssignment;