'use client';

import React, { useEffect, useState, useCallback } from 'react';
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import getPosition from '@/app/lib/getPosition';
import {deleteField, doc, FieldValue, updateDoc, writeBatch} from "firebase/firestore";
import {auth, db} from "@/app/lib/firebase";
import { MitarbeiterMitZuweisungen, Position} from "@/app/lib/types";
import DayAssignment from "@/app/components/DayAssignment";
import {useRouter} from "next/navigation";
import TeamFilter from "@/app/components/TeamFilter";
import {CardHeader} from "@/app/components/CardHeader";
import Pagination from "@/app/components/Pagination";
import PositionenGruppe from "@/app/components/PositionenGruppe";
import SearchInput from "@/app/components/SearchInput";

const initialMitarbeiterMitZuweisungen: MitarbeiterMitZuweisungen[] = [];

export default function Schichteinteilung() {
    const router = useRouter();
    const [mitarbeiterListe, setMitarbeiterListe] = useState<MitarbeiterMitZuweisungen[]>(initialMitarbeiterMitZuweisungen);
    const [positionenListe, setPositionenListe] = useState<Position[]>([]);
    const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>('');
    const [searchTermPositionen, setSearchTermPositionen] = useState<string>('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(16);
    const [openPositions, setOpenPositions] = useState(false);
    const [filterFunkMitarbeiter, setFilterFunkMitarbeiter] = useState(false);
    const [filterRaeumungspositionMitarbeiter, setFilterRaeumungspositionMitarbeiter] = useState(false);
    const [filterElderMitarbeiter, setFilterElderMitarbeiter] = useState(false); // Neuer State für Elder-Filter

    useEffect(() => {
        const savedTeamFilter = sessionStorage.getItem('selectedTeam');
        if (savedTeamFilter) {
            setTeamFilterPositionen(savedTeamFilter);
        }
        const unsubscribe = auth.onAuthStateChanged((user) => {
            if (!user) {
                router.push('/login');
            }
        });

        return () => unsubscribe();
    }, [router]);

    function getZuweisung(m: MitarbeiterMitZuweisungen, tag: string, index: number): Position | null {
        const feldName = `${tag.toLowerCase()}Zuweisung${index + 1}`;
        return m[feldName] as Position | null;
    }

    useEffect(() => {
        getMitarbeiter((mitarbeiter) => {
            setMitarbeiterListe(mitarbeiter as MitarbeiterMitZuweisungen[]);
        });
        getPosition((positionen) => {
            setPositionenListe(positionen);
        });
    }, []);

    // --- NEW: Reset currentPage for Mitarbeiter pagination when filters change ---
    useEffect(() => {
        setCurrentPage(1);
    }, [teamFilterPositionen, searchTermPositionen, filterFunkMitarbeiter, filterRaeumungspositionMitarbeiter, filterElderMitarbeiter]); // Elder-Filter hinzugefügt


    const getAlreadyAssignedPositionsForTag = useCallback((tag: string): string[] => {
        const assignedPositions: string[] = [];
        mitarbeiterListe.forEach(mitarbeiter => {
            Array.from({ length: mitarbeiter.extraschicht ? 3 : 1 }).forEach((_, index) => {
                const zuweisung = getZuweisung(mitarbeiter, tag, index);
                if (zuweisung?.positionsId) {
                    assignedPositions.push(zuweisung.positionsId);
                }
            });
        });
        return assignedPositions;
    }, [mitarbeiterListe]);

    const handleSchichtZuweisen = useCallback(async (mitarbeiterId: string, schichtId: string | null, tag: string, index: number) => {
        const mitarbeiter = mitarbeiterListe.find((m) => m.mitarbeiterId === mitarbeiterId);

        if (!mitarbeiter) {
            console.error('Mitarbeiter nicht gefunden.');
            return;
        }

        const zuweisungsFeld = `${tag.toLowerCase()}Zuweisung${index + 1}`;

        if (!schichtId) {
            setMitarbeiterListe(prevMitarbeiter =>
                prevMitarbeiter.map(m =>
                    m.mitarbeiterId === mitarbeiterId
                        ? {
                            ...m,
                            [zuweisungsFeld]: null,
                        }
                        : m
                )
            );

            try {
                const mitarbeiterRef = doc(db, 'mitarbeiter', mitarbeiterId);
                const updatePayload: { [key: string]: Partial<Position> | null } = {};
                updatePayload[zuweisungsFeld] = null;
                await updateDoc(mitarbeiterRef, updatePayload);
            } catch (error) {
                console.log(error);
            }

            return;
        }

        const position = positionenListe.find((p) => p.positionsId === schichtId);

        if (!position) {
            console.error('Position nicht gefunden.');
            return;
        }

        const istPositionBereitsZugewiesen = mitarbeiterListe.some(otherMitarbeiter => {
            if (otherMitarbeiter.mitarbeiterId === mitarbeiterId) {
                return Array.from({ length: mitarbeiter.extraschicht ? 3 : 1 }).some((_, otherIndex) =>
                    otherIndex !== index && getZuweisung(otherMitarbeiter, tag, otherIndex)?.positionsId === schichtId
                );
            } else {
                return Array.from({ length: otherMitarbeiter.extraschicht ? 3 : 1 }).some((_, otherIndex) =>
                    (otherMitarbeiter[`${tag.toLowerCase()}Zuweisung${otherIndex + 1}`] as Position | null)?.positionsId === schichtId
                );
            }
        });

        if (istPositionBereitsZugewiesen && schichtId) {
            // Use a custom message box instead of alert()
            // alert(`Die Position "${position?.position} (${position?.schicht})" am ${tag} ist bereits zugewiesen.`);
            console.log(`Die Position "${position?.position} (${position?.schicht})" am ${tag} ist bereits zugewiesen.`);
            return;
        }

        let aktualisierteZuweisung: Omit<Position, 'mitarbeiter'> | null = null;
        if (schichtId && position) {
            aktualisierteZuweisung = {
                positionsId: position.positionsId,
                position: position.position,
                schicht: position.schicht,
                raeumungsposition: position.raeumungsposition,
                funk: position.funk,
                elder: position.elder, // Elder-Feld hinzugefügt
                details: position.details,
                team: position.team,
                von: position.von,
                bis: position.bis,
            };

            const vorhandeneZuweisungenAmTag = Array.from({ length: mitarbeiter.extraschicht ? 3 : 1 })
                .map((_, i) => getZuweisung(mitarbeiter, tag, i))
                .filter((zuweisung, i) => zuweisung && i !== index);

            function checkTimeOverlap(pos1: Position | null, pos2: Position | null): boolean {
                if (!pos1 || !pos2) return false;
                const start1 = timeStringToMinutes(pos1.von);
                const end1 = timeStringToMinutes(pos1.bis);
                const start2 = timeStringToMinutes(pos2.von);
                const end2 = timeStringToMinutes(pos2.bis);
                return (start1 < end2 && end1 > start2);
            }

            if (vorhandeneZuweisungenAmTag.some(vorhandene => checkTimeOverlap(vorhandene as Position, aktualisierteZuweisung!))) {
                // Use a custom message box instead of alert()
                // alert(`Die Schicht "${position.position} (${position.schicht})" am ${tag} überschneidet sich zeitlich mit einer anderen Zuweisung.`);
                console.log(`Die Schicht "${position.position} (${position.schicht})" am ${tag} überschneidet sich zeitlich mit einer anderen Zuweisung.`);
                return;
            }
        }

        setMitarbeiterListe(prevMitarbeiter =>
            prevMitarbeiter.map(m =>
                m.mitarbeiterId === mitarbeiterId
                    ? {
                        ...m,
                        [zuweisungsFeld]: aktualisierteZuweisung ? { ...aktualisierteZuweisung, mitarbeiter: mitarbeiterId } : null,
                    }
                    : m
            )
        );

        try {
            const mitarbeiterRef = doc(db, 'mitarbeiter', mitarbeiterId);
            const updatePayload: { [key: string]: Partial<Position> | null } = {};
            updatePayload[zuweisungsFeld] = aktualisierteZuweisung
                ? { ...aktualisierteZuweisung, mitarbeiter: mitarbeiterId }
                : null;
            await updateDoc(mitarbeiterRef, updatePayload);
        } catch (error) {
            console.log(error);
        }
    }, [mitarbeiterListe, positionenListe]);


    function timeStringToMinutes(time: string): number {
        const [hours, minutes] = time.split(':').map(Number);
        return hours * 60 + minutes;
    }

    const handleAutomatischeZuweisung = useCallback(async () => {
        const batch = writeBatch(db);
        const neueMitarbeiterListe = mitarbeiterListe.map(mitarbeiter => {
            const aktualisierterMitarbeiter = { ...mitarbeiter };
            const tage = ['Freitag', 'Samstag', 'Sonntag'];

            tage.forEach(tag => {
                const zuweisungsFeld = `${tag.toLowerCase()}Zuweisung1`;
                if (!aktualisierterMitarbeiter[zuweisungsFeld]) {
                    // Schritt 1: Filtere nach allen passenden Kriterien (verfügbare Schichten, Tag, Team, keine vorherige Zuweisung)
                    const passendePositionen = positionenListe.filter(position => {
                        return (
                            mitarbeiter.verfuegbareSchichten
                                .toLowerCase()
                                .split('; ')
                                .map(s => s.trim())
                                .includes(position.schicht.toLowerCase()) &&
                            position.schicht.toLowerCase().includes(tag.toLowerCase()) &&
                            position.team === mitarbeiter.team &&
                            !mitarbeiterListe.some(otherMitarbeiter =>
                                otherMitarbeiter.mitarbeiterId !== mitarbeiter.mitarbeiterId &&
                                (otherMitarbeiter[zuweisungsFeld] as Position)?.positionsId === position.positionsId
                            )
                        );
                    });

                    // Schritt 2: Priorisiere nach Räumungsposition, Funk und dann Elder
                    const raeumungsFunkElderPassend = passendePositionen.filter(
                        p => p.raeumungsposition === mitarbeiter.raeumungsposition && p.funk === mitarbeiter.funk && p.elder === mitarbeiter.elder
                    );
                    const raeumungsFunkPassend = passendePositionen.filter(
                        p => p.raeumungsposition === mitarbeiter.raeumungsposition && p.funk === mitarbeiter.funk && !p.elder
                    );
                    const raeumungPassend = passendePositionen.filter(
                        p => p.raeumungsposition === mitarbeiter.raeumungsposition && !p.funk && !p.elder
                    );
                    const funkPassend = passendePositionen.filter(
                        p => !p.raeumungsposition && p.funk === mitarbeiter.funk && !p.elder
                    );
                    const elderPassend = passendePositionen.filter(
                        p => !p.raeumungsposition && !p.funk && p.elder === mitarbeiter.elder
                    );
                    const keinePassend = passendePositionen.filter(
                        p => !p.raeumungsposition && !p.funk && !p.elder
                    );

                    let zuweisungsKandidat: Position | undefined;

                    if (raeumungsFunkElderPassend.length > 0) {
                        zuweisungsKandidat = raeumungsFunkElderPassend.sort((a, b) => a.position.localeCompare(b.position))[0];
                    } else if (raeumungsFunkPassend.length > 0 && mitarbeiter.raeumungsposition && mitarbeiter.funk) {
                        zuweisungsKandidat = raeumungsFunkPassend.sort((a, b) => a.position.localeCompare(b.position))[0];
                    } else if (raeumungPassend.length > 0 && mitarbeiter.raeumungsposition) {
                        zuweisungsKandidat = raeumungPassend.sort((a, b) => a.position.localeCompare(b.position))[0];
                    } else if (funkPassend.length > 0 && mitarbeiter.funk) {
                        zuweisungsKandidat = funkPassend.sort((a, b) => a.position.localeCompare(b.position))[0];
                    } else if (elderPassend.length > 0 && mitarbeiter.elder) { // Neue Priorität für Elder
                        zuweisungsKandidat = elderPassend.sort((a, b) => a.position.localeCompare(b.position))[0];
                    }
                    else if (keinePassend.length > 0) {
                        zuweisungsKandidat = keinePassend.sort((a, b) => a.position.localeCompare(b.position))[0];
                    }

                    if (zuweisungsKandidat) {
                        aktualisierterMitarbeiter[zuweisungsFeld] = {
                            positionsId: zuweisungsKandidat.positionsId,
                            position: zuweisungsKandidat.position,
                            schicht: zuweisungsKandidat.schicht,
                            raeumungsposition: zuweisungsKandidat.raeumungsposition,
                            funk: zuweisungsKandidat.funk,
                            elder: zuweisungsKandidat.elder, // Elder-Feld hinzugefügt
                            details: zuweisungsKandidat.details,
                            team: zuweisungsKandidat.team,
                            von: zuweisungsKandidat.von,
                            bis: zuweisungsKandidat.bis,
                            mitarbeiter: mitarbeiter.mitarbeiterId,
                        };
                        const mitarbeiterRef = doc(db, 'mitarbeiter', mitarbeiter.mitarbeiterId!);
                        batch.update(mitarbeiterRef, { [zuweisungsFeld]: aktualisierterMitarbeiter[zuweisungsFeld] as Position | null });
                    }
                }
            });
            return aktualisierterMitarbeiter;
        });
        await batch.commit();
        setMitarbeiterListe(neueMitarbeiterListe);
    }, [mitarbeiterListe, positionenListe]);

    const handleAlleZuweisungenLoeschen = useCallback(async () => {
        // Use a custom message box instead of window.confirm()
        const confirmDelete = true; // Placeholder for custom confirmation logic
        if (confirmDelete) {
            const batch = writeBatch(db);
            const neueMitarbeiterListe = mitarbeiterListe.map(mitarbeiter => {
                const mitarbeiterRef = doc(db, 'mitarbeiter', mitarbeiter.mitarbeiterId!);
                const updates: { [key: string]: FieldValue } = {};
                ['freitag', 'samstag', 'sonntag'].forEach(tag => {
                    for (let i = 1; i <= 3; i++) {
                        updates[`${tag}Zuweisung${i}`] = deleteField();
                    }
                });
                batch.update(mitarbeiterRef, updates);
                return {
                    ...mitarbeiter,
                    ...Object.fromEntries(Object.keys(updates).map(key => [key, null]))
                };
            });
            await batch.commit();
            setMitarbeiterListe(neueMitarbeiterListe);
        }
    }, [mitarbeiterListe]);


    const handleEigeneZuweisungenLoeschen = useCallback(async (mitarbeiterId: string) => {
        // Use a custom message box instead of window.confirm()
        const confirmDelete = true; // Placeholder for custom confirmation logic
        if (confirmDelete) {
            const mitarbeiterRef = doc(db, 'mitarbeiter', mitarbeiterId);
            const updates: { [key: string]: FieldValue } = {};
            ['Freitag', 'samstag', 'sonntag'].forEach(tag => {
                for (let i = 1; i <= 3; i++) {
                    updates[`${tag}Zuweisung${i}`] = deleteField();
                }
            });
            await updateDoc(mitarbeiterRef, updates);
            setMitarbeiterListe(prevMitarbeiter =>
                prevMitarbeiter.map(m =>
                    m.mitarbeiterId === mitarbeiterId
                        ? {
                            ...m,
                            ...Object.fromEntries(Object.keys(updates).map(key => [key, undefined]))
                        }
                        : m
                )
            );
        }
    }, []);

    const filteredMitarbeiter = mitarbeiterListe.filter((item: MitarbeiterMitZuweisungen) => {
        const teamMatch = teamFilterPositionen ? item.team === teamFilterPositionen : true;
        const funkMatch = filterFunkMitarbeiter ? item.funk : true;
        const raeumungspositionMatch = filterRaeumungspositionMitarbeiter ? item.raeumungsposition : true;
        const elderMatch = filterElderMitarbeiter ? item.elder : true;
        const searchTermMatch = item.name.toLowerCase().includes(searchTermPositionen.toLowerCase());

        return (
            teamMatch &&
            (filterFunkMitarbeiter ? funkMatch : true) &&
            (filterRaeumungspositionMitarbeiter ? raeumungspositionMatch : true) &&
            (filterElderMitarbeiter ? elderMatch : true) &&
            searchTermMatch
        );
    });

    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentMitarbeiter = filteredMitarbeiter.slice(indexOfFirstItem, indexOfLastItem);

    const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

    const gefiltertePositionen = positionenListe.filter(position =>
        (!teamFilterPositionen || position.team === teamFilterPositionen) &&
        position.position.toLowerCase().includes(searchTermPositionen.toLowerCase())
    );

    const noopPosition = useCallback(() => {}, []);
    const noopPositionId = useCallback(() => {}, []);

    return (
        <div className="p-4 bg-base-200">
            <div className="flex flex-wrap gap-4 items-center mb-4">
                <button className="btn btn-primary hidden" onClick={handleAutomatischeZuweisung}>
                    Automatische Zuweisung (Erste Schicht)
                </button>
                <button className="btn btn-error" onClick={handleAlleZuweisungenLoeschen}>
                    Alle Zuweisungen löschen
                </button>
                <TeamFilter
                    filterValue={teamFilterPositionen}
                    onChange={setTeamFilterPositionen}
                />
                <SearchInput searchTerm={searchTermPositionen} setSearchTerm={setSearchTermPositionen} placeholder="Suche" />
                <label className="flex items-center">
                    <input
                        type="checkbox"
                        className="checkbox mr-2 bg-white"
                        checked={filterFunkMitarbeiter}
                        onChange={(e) => setFilterFunkMitarbeiter(e.target.checked)}
                    />
                    Funk
                </label>
                <label className="flex items-center">
                    <input
                        type="checkbox"
                        className="checkbox mr-2 bg-white"
                        checked={filterRaeumungspositionMitarbeiter}
                        onChange={(e) => setFilterRaeumungspositionMitarbeiter(e.target.checked)}
                    />
                    Räumungsposition
                </label>
                <label className="flex items-center"> {/* Neues Label für Elder-Filter */}
                    <input
                        type="checkbox"
                        className="checkbox mr-2 bg-white"
                        checked={filterElderMitarbeiter}
                        onChange={(e) => setFilterElderMitarbeiter(e.target.checked)}
                    />
                    Ältester
                </label>
                <label className="flex flex-row">
                    <input className="checkbox mr-2  bg-white" type="checkbox" checked={openPositions}
                           onChange={() => setOpenPositions(!openPositions)}/>
                    Offene Schichten Anzeigen
                </label>
            </div>

            {openPositions && (
                <PositionenGruppe
                    type="unassigned"
                    mitarbeiterListe={mitarbeiterListe}
                    positionenListe={gefiltertePositionen}
                    teamFilterPositionen={teamFilterPositionen}
                    enableSelection={false}
                    onEditClick={noopPosition}
                    onCopyClick={noopPosition}
                    onDeleteClick={noopPositionId}
                />
            )}


            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                {currentMitarbeiter.map((mitarbeiter) => (
                    <div key={mitarbeiter.mitarbeiterId} className="card col-span-1 border shadow-base-300/20 shadow-sm">
                        <div className="card-title mb-2.5">
                            <CardHeader item={mitarbeiter}/>
                        </div>
                        <div className="card-body space-y-2">
                            <DayAssignment
                                tag="Freitag"
                                mitarbeiter={mitarbeiter}
                                positionenListe={positionenListe}
                                handleSchichtZuweisen={handleSchichtZuweisen}
                                getZuweisung={getZuweisung}
                                alreadyAssignedPositions={getAlreadyAssignedPositionsForTag("Freitag")}
                            />
                            <DayAssignment
                                tag="Samstag"
                                mitarbeiter={mitarbeiter}
                                positionenListe={positionenListe}
                                handleSchichtZuweisen={handleSchichtZuweisen}
                                getZuweisung={getZuweisung}
                                alreadyAssignedPositions={getAlreadyAssignedPositionsForTag("Samstag")}
                            />
                            <DayAssignment
                                tag="Sonntag"
                                mitarbeiter={mitarbeiter}
                                positionenListe={positionenListe}
                                handleSchichtZuweisen={handleSchichtZuweisen}
                                getZuweisung={getZuweisung}
                                alreadyAssignedPositions={getAlreadyAssignedPositionsForTag("Sonntag")}
                            />
                        </div>
                        <div className="flex justify-end mb-auto pr-6 pb-4">
                            <button className="btn btn-error btn-sm"
                                    onClick={() => handleEigeneZuweisungenLoeschen(mitarbeiter.mitarbeiterId!)}>
                                Schichten löschen
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {filteredMitarbeiter.length > itemsPerPage && (
                <div className="mt-4 flex justify-center">
                    <Pagination
                        itemsPerPage={itemsPerPage}
                        totalItems={filteredMitarbeiter.length}
                        paginate={paginate}
                        currentPage={currentPage}
                    />
                </div>
            )}
        </div>
    );
}
