import React, { memo } from 'react';
import { MitarbeiterMitZuweisungen, Position } from "@/app/lib/types";

interface DayAssignmentProps {
    tag: string;
    mitarbeiter: MitarbeiterMitZuweisungen;
    positionenListe: Position[];
    handleSchichtZuweisen: (mitarbeiterId: string, schichtId: string | null, tag: string, index: number) => Promise<void>;
    getZuweisung: (m: MitarbeiterMitZuweisungen, tag: string, index: number) => Position | null;
    alreadyAssignedPositions: string[];
    disabled?: boolean;
}

const DayAssignment: React.FC<DayAssignmentProps> = memo(
    ({
         tag,
         mitarbeiter,
         positionenListe,
         handleSchichtZuweisen,
         getZuweisung,
         alreadyAssignedPositions,
         disabled,
     }) => {
        const numSchichten = mitarbeiter.extraschicht ? 3 : 1;

        const filteredPositionen = React.useMemo(() => {
            const assignedPositionsForThisDay = [
                getZuweisung(mitarbeiter, tag, 0),
                getZuweisung(mitarbeiter, tag, 1),
                getZuweisung(mitarbeiter, tag, 2)
            ].filter(Boolean) as Position[];

            const positions = positionenListe.filter((pos) => {
                const position = pos as Position;
                const isPositionCurrentlyAssigned = assignedPositionsForThisDay.some(
                    (assignedPos) => assignedPos.positionsId === position.positionsId
                );

                return (
                    position.positionsId !== undefined &&
                    (!alreadyAssignedPositions.includes(position.positionsId) || isPositionCurrentlyAssigned) &&
                    mitarbeiter.verfuegbareSchichten
                        ?.toLowerCase()
                        ?.split('; ')
                        ?.map(s => s.trim())
                        ?.includes(position.schicht?.toLowerCase()) &&
                    position.schicht?.toLowerCase().includes(tag.toLowerCase()) &&
                    position.team === mitarbeiter.team &&
                    (!position.funk || mitarbeiter.funk) &&
                    (!position.raeumungsposition || mitarbeiter.raeumungsposition) &&
                    (!position.elder || mitarbeiter.elder)
                );
            });

            // Add assigned positions to the list if they are not already there
            assignedPositionsForThisDay.forEach(assignedPos => {
                if (!positions.some(pos => pos.positionsId === assignedPos.positionsId)) {
                    positions.push(assignedPos);
                }
            });

            return positions.sort((a, b) => {
                const posA = a as Position;
                const posB = b as Position;
                return (posA.position || '').localeCompare(posB.position || '');
            });
        }, [tag, mitarbeiter, positionenListe, alreadyAssignedPositions, getZuweisung]);

        return (
            <div>
                <label className='label-text'>{tag}</label>
                <div>
                    {Array.from({ length: numSchichten }).map((_, index) => {
                        const currentZuweisung = getZuweisung(mitarbeiter, tag, index);
                        const isZuweisungValid = currentZuweisung && filteredPositionen.some(p => p.positionsId === currentZuweisung.positionsId);

                        return (
                            (index === 0 || (index > 0 && getZuweisung(mitarbeiter, tag, index - 1) !== null)) && (
                                <div key={`${mitarbeiter.mitarbeiterId}-${tag.toLowerCase()}-${index}`} className="relative">
                                    <select
                                        className={`select w-full ${!isZuweisungValid && currentZuweisung ? 'bg-red-200 text-red-800 border-red-500' : ''}`}
                                        value={currentZuweisung?.positionsId || ''}
                                        onChange={(e) => handleSchichtZuweisen(mitarbeiter.mitarbeiterId!, e.target.value || null, tag, index)}
                                        disabled={disabled}
                                    >
                                        <option value=''>Schicht wählen ...</option>
                                        {filteredPositionen.map((position) => (
                                            <option key={position.positionsId} value={position.positionsId}>
                                                {position.position}: {position.schicht.split(' ')[1]} {position.von} - {position.bis}
                                                {position.raeumungsposition ? ' (R)' : ''}
                                                {position.funk ? ' (F)' : ''}
                                                {position.elder ? ' (Ä)' : ''}
                                                {/* Hinweis: Diese Zuweisung passt nicht mehr zum Mitarbeiter */}
                                                {!isZuweisungValid && currentZuweisung?.positionsId === position.positionsId && " (Passt nicht mehr)"}
                                            </option>
                                        ))}
                                    </select>
                                    {!isZuweisungValid && currentZuweisung && (
                                        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-red-500 text-sm italic">
                                            (Passt nicht mehr)
                                        </span>
                                    )}
                                </div>
                            )
                        );
                    })}
                </div>
            </div>
        );
    },
    (prevProps, nextProps) => {
        // ... (existing memo check)
        return (
            prevProps.tag === nextProps.tag &&
            prevProps.mitarbeiter === nextProps.mitarbeiter &&
            prevProps.positionenListe === nextProps.positionenListe &&
            prevProps.handleSchichtZuweisen === nextProps.handleSchichtZuweisen &&
            prevProps.getZuweisung === nextProps.getZuweisung &&
            prevProps.alreadyAssignedPositions === nextProps.alreadyAssignedPositions &&
            prevProps.disabled === nextProps.disabled
        );
    }
);

DayAssignment.displayName = 'DayAssignment';
export default DayAssignment;