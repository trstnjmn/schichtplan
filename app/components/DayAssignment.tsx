import React, {memo} from 'react';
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

        // Memoize the filtered positionenListe for this Mitarbeiter and tag
        const filteredPositionen = React.useMemo(() => {
            return positionenListe.filter((pos) => {
                const position = pos as Position;
                const isPositionCurrentlyAssigned = getZuweisung(mitarbeiter, tag, 0)?.positionsId === position.positionsId || getZuweisung(mitarbeiter, tag, 1)?.positionsId === position.positionsId || getZuweisung(mitarbeiter, tag, 2)?.positionsId === position.positionsId;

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
            }).sort((a, b) => {
                const posA = a as Position;
                const posB = b as Position;
                return (posA.position || '').localeCompare(posB.position || '');
            });
        }, [tag, mitarbeiter, positionenListe, alreadyAssignedPositions, getZuweisung]);

        return (
            <div>
                <label className='label-text'>{tag}</label>
                <div>
                    {Array.from({length: numSchichten}).map((_, index) => (
                        (index === 0 || (index === 1 && getZuweisung(mitarbeiter, tag, 0) !== null) || (index === 2 && getZuweisung(mitarbeiter, tag, 0) !== null && getZuweisung(mitarbeiter, tag, 1) !== null)) && (
                            <select
                                key={`${mitarbeiter.mitarbeiterId}-${tag.toLowerCase()}-${index}`}
                                className='select'
                                value={getZuweisung(mitarbeiter, tag, index)?.positionsId || ''}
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
