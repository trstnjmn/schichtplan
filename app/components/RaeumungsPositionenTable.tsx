'use client';

import React, {useCallback, useMemo} from 'react';
import {Position, Mitarbeiter, PositionenTableProps, AssignmentDetails} from "@/app/lib/types"; // Mitarbeiter und AssignmentDetails importiert
import {TeamHeader} from "@/app/components/Icons"; // TeamHeader könnte hier noch benötigt werden, falls Team-Spalte wiederkommt
import {useRouter} from "next/navigation";
import {auth} from "@/app/lib/firebase";

// Wochentage zur Sortierung
const weekdaysOrder = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

// Interface für eine einzelne Schicht-Instanz in der Tabelle
interface ShiftInstance {
    positionDetails: Position; // Die ursprünglichen Positionsdetails
    day: string; // Der spezifische Wochentag der Schicht
    timeSlot: { von: string; bis: string }; // Das spezifische Zeitfenster der Schicht
    timeSlotKey: string; // Eindeutiger Schlüssel für die Zuweisungs-Map (z.B. "Freitag-0")
}

const RaeumungsPositionenTable: React.FC<PositionenTableProps> = ({ positionenListe, mitarbeiterListe }) => {
    // Es gibt hier keine `isAdmin` state, da es nicht in der ursprünglichen Component verwendet wurde,
    // aber es könnte von der übergeordneten Komponente kommen, falls benötigt.
    // Falls isAdmin nur für den Download-Button ist, könnte man es auch direkt im JSX prüfen,
    // oder einen isAdmin-Prop von außen übergeben.
    // const [isAdmin, setIsAdmin] = useState(false);
    // const router = useRouter();
    // useEffect(() => {
    //     const unsubscribe = auth.onAuthStateChanged((user) => {
    //         if (user) {
    //             setIsAdmin(true);
    //         } else {
    //             setIsAdmin(false);
    //         }
    //     });
    //     return () => unsubscribe();
    // }, [router]);

    // Generiert eine flache Liste aller Räumungs-Schicht-Instanzen
    const raeumungsSchichten = useMemo(() => {
        const shifts: ShiftInstance[] = [];
        positionenListe.forEach(position => {
            if (position.raeumungsposition) { // Nur Räumungspositionen berücksichtigen
                position.tags?.forEach(tag => {
                    tag.timeSlots.forEach((timeSlot, index) => {
                        shifts.push({
                            positionDetails: position,
                            day: tag.tag,
                            timeSlot: timeSlot,
                            timeSlotKey: `${tag.tag}-${index}`
                        });
                    });
                });
            }
        });

        // Sortierung: Zuerst nach Positionsname, dann nach Wochentag, dann nach Startzeit
        shifts.sort((a, b) => {
            const positionComparison = a.positionDetails.position.localeCompare(b.positionDetails.position);
            if (positionComparison !== 0) {
                return positionComparison;
            }
            const dayComparison = weekdaysOrder.indexOf(a.day) - weekdaysOrder.indexOf(b.day);
            if (dayComparison !== 0) {
                return dayComparison;
            }
            return a.timeSlot.von.localeCompare(b.timeSlot.von);
        });

        return shifts;
    }, [positionenListe]);

    /**
     * Finds the assigned employee name for a given position and specific time slot key using the new assignments structure.
     * @param position The position object containing assignments.
     * @param timeSlotKey The key for the specific time slot (e.g., "Freitag-0").
     * @returns The name of the assigned employee, "Nicht zugewiesen", or "Unbekannter Mitarbeiter".
     */
    const getAssignedMitarbeiterName = useCallback((position: Position, timeSlotKey: string): string => {
        // Prüfen, ob Zuweisungen existieren und ob der spezifische timeSlotKey zugewiesen ist
        if (!position.assignments || !position.positionsId || !position.assignments[timeSlotKey]) {
            return "Nicht zugewiesen";
        }

        const assignmentDetails = position.assignments[timeSlotKey];

        // Überprüfen, ob es sich um das neue Objekt-Format handelt und eine mitarbeiterId enthält
        if (assignmentDetails && typeof assignmentDetails === 'object' && 'mitarbeiterId' in assignmentDetails) {
            const assignedMitarbeiterId = assignmentDetails.mitarbeiterId;
            const mitarbeiter = mitarbeiterListe.find(m => m.mitarbeiterId === assignedMitarbeiterId);
            return mitarbeiter ? mitarbeiter.name : "Unbekannter Mitarbeiter"; // Fallback, falls Mitarbeiter-ID in Zuweisung, aber Mitarbeiter nicht in Liste
        }

        // Fallback für alte String-Zuweisungen, sollte durch adaptPositionData abgedeckt sein, aber zur Sicherheit
        if (typeof assignmentDetails === 'string') {
            const mitarbeiter = mitarbeiterListe.find(m => m.mitarbeiterId === assignmentDetails);
            return mitarbeiter ? mitarbeiter.name : "Unbekannter Mitarbeiter (alt)";
        }

        return "Nicht zugewiesen";
    }, [mitarbeiterListe]);

    const downloadTable = (format: 'csv' | 'tsv') => {
        if (raeumungsSchichten.length === 0) {
            console.warn('Keine Daten zum Herunterladen (Räumungspositionen).');
            // Eine visuelle Meldung an den Benutzer wäre hier besser als alert(),
            // aber da dies nur ein interner Hinweis ist, reicht console.warn
            return;
        }

        const delimiter = format === 'csv' ? ',' : '\t';
        const fileExtension = format === 'csv' ? 'csv' : 'tsv';
        const filename = `raeumungs_positionen_${new Date().toLocaleDateString('de-DE').replace(/\./g, '-')}.${fileExtension}`;

        const now = new Date();
        const currentDate = `Download Datum: ${now.toLocaleDateString('de-DE')} ${now.toLocaleTimeString('de-DE')}`;

        // Header angepasst, um die neuen Spalten zu berücksichtigen
        const headers = ["Position", "Tag", "Von", "Bis", "Räumungshelfer", "Team"];
        const dataRows = [
            headers.join(delimiter)
        ];

        raeumungsSchichten.forEach(shift => {
            const zugewiesenerMitarbeiterName = getAssignedMitarbeiterName(shift.positionDetails, shift.timeSlotKey);

            const rowData = [
                shift.positionDetails.position,
                shift.day, // Tag des Zeitfensters
                shift.timeSlot.von, // Von-Zeit des Zeitfensters
                shift.timeSlot.bis, // Bis-Zeit des Zeitfensters
                zugewiesenerMitarbeiterName,
                shift.positionDetails.team || '' // Team der Position
            ];
            dataRows.push(rowData.join(delimiter));
        });

        const fileData = [currentDate, ...dataRows].join("\n");
        const blob = new Blob([fileData], { type: `text/${fileExtension};charset=utf-8;` });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.setAttribute("href", url);
        a.setAttribute("download", filename);
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    };

    return (
        <>
            <div className='flex flex-wrap gap-4 items-center'>
                <button
                    className='btn btn-primary'
                    onClick={() => downloadTable('tsv')}>
                    Als Tabelle herunterladen
                </button>
            </div>
            <div className='card rounded-lg my-4'>
                <div className='overflow-x-auto w-full rounded-lg'>
                    <table className='table-striped table'>
                        <thead>
                        <tr className='bg-base-300/20 card-title rounded-lg'>
                            <th>Position</th>
                            <th>Tag</th> {/* Neu: Spalte für den Tag */}
                            <th>Von</th> {/* Neu: Spalte für die Von-Zeit */}
                            <th>Bis</th> {/* Neu: Spalte für die Bis-Zeit */}
                            <th>Räumungshelfer</th>
                            <th>Team</th> {/* Neu: Spalte für das Team */}
                        </tr>
                        </thead>
                        <tbody>
                        {raeumungsSchichten.map(shift => {
                            const zugewiesenerMitarbeiterName = getAssignedMitarbeiterName(shift.positionDetails, shift.timeSlotKey);

                            return (
                                <tr key={shift.positionDetails.positionsId + shift.timeSlotKey}> {/* Eindeutiger Key für jede Schicht-Instanz */}
                                    <td className="">{shift.positionDetails.position}</td>
                                    <td>{shift.day}</td>
                                    <td>{shift.timeSlot.von}</td>
                                    <td>{shift.timeSlot.bis}</td>
                                    {zugewiesenerMitarbeiterName !== "Nicht zugewiesen" ? (
                                        <td><span
                                            className='badge badge-outline badge-success'>{zugewiesenerMitarbeiterName}</span>
                                        </td>
                                    ) : (
                                        <td><span
                                            className='badge badge-outline badge-error'>Nicht zugewiesen</span>
                                        </td>
                                    )}
                                    <td><TeamHeader teamHeader={shift.positionDetails.team} /></td>
                                </tr>
                            );
                        })}
                        {raeumungsSchichten.length === 0 && (
                            <tr>
                                <td colSpan={6} className='text-center'>Keine Räumungspositionen vorhanden</td> {/* Colspan angepasst */}
                            </tr>
                        )}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
};

export default RaeumungsPositionenTable;
