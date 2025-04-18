// DayAssignment.tsx
import React, {memo} from 'react';
import { MitarbeiterMitZuweisungen, Position } from "@/app/lib/types";

interface DayAssignmentProps {
    tag: string;
    mitarbeiter: MitarbeiterMitZuweisungen;
    positionenListe: Position[];
    handleSchichtZuweisen: (mitarbeiterId: string, schichtId: string | null, tag: string, index: number) => Promise<void>;
    getZuweisung: (m: MitarbeiterMitZuweisungen, tag: string, index: number) => Position | null;
    alreadyAssignedPositions: string[]; // Receive the prop here
}

const DayAssignment: React.FC<DayAssignmentProps> = memo(
    ({
         tag,
         mitarbeiter,
         positionenListe,
         handleSchichtZuweisen,
         getZuweisung,
         alreadyAssignedPositions, // Destructure the prop here
     }) => {
        const numSchichten = mitarbeiter.extraschicht ? 3 : 1;

        // Memoize the filtered positionenListe for this Mitarbeiter and tag
        const filteredPositionen = React.useMemo(() => {
            return positionenListe.filter((pos) => {
                const position = pos as Position;
                const isPositionCurrentlyAssigned = getZuweisung(mitarbeiter, tag, 0)?.positionsId === position.positionsId || getZuweisung(mitarbeiter, tag, 1)?.positionsId === position.positionsId || getZuweisung(mitarbeiter, tag, 2)?.positionsId === position.positionsId;

                return (
                    position.positionsId !== undefined && // Ensure position.positionsId is defined
                    (!alreadyAssignedPositions.includes(position.positionsId) || isPositionCurrentlyAssigned) && // Use the prop for filtering
                    mitarbeiter.verfuegbareSchichten
                        ?.toLowerCase()
                        ?.split('; ')
                        ?.map(s => s.trim())
                        ?.includes(position.schicht?.toLowerCase()) &&
                    position.schicht?.toLowerCase().includes(tag.toLowerCase()) &&
                    position.team === mitarbeiter.team &&
                    (!position.funk || mitarbeiter.funk) &&
                    (!position.raeumungsposition || mitarbeiter.raeumungsposition)
                );
            }).sort((a, b) => {
                const posA = a as Position;
                const posB = b as Position;
                return (posA.position || '').localeCompare(posB.position || '');
            });
        }, [tag, mitarbeiter, positionenListe, alreadyAssignedPositions, getZuweisung]); // Add alreadyAssignedPositions and getZuweisung to dependencies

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
                                        {position.raeumungsposition ? ' (R)' : ''}
                                        {position.funk ? ' (F)' : ''}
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
        return (
            prevProps.tag === nextProps.tag &&
            prevProps.mitarbeiter === nextProps.mitarbeiter &&
            prevProps.positionenListe === nextProps.positionenListe &&
            prevProps.mitarbeiter === nextProps.mitarbeiter &&
            prevProps.handleSchichtZuweisen === nextProps.handleSchichtZuweisen &&
            prevProps.getZuweisung === nextProps.getZuweisung &&
            prevProps.alreadyAssignedPositions === nextProps.alreadyAssignedPositions
        );
    }
);

DayAssignment.displayName = 'DayAssignment';
export default DayAssignment;