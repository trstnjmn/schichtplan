'use client';

import React, { useEffect, useState, useCallback } from 'react';
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import getPosition from '@/app/lib/getPosition';
import { doc, updateDoc, writeBatch } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import { MitarbeiterMitZuweisungen, Position } from "@/app/lib/types";

const initialMitarbeiterMitZuweisungen: MitarbeiterMitZuweisungen[] = [];

export default function Page() {
    const [mitarbeiterListe, setMitarbeiterListe] = useState<MitarbeiterMitZuweisungen[]>(initialMitarbeiterMitZuweisungen);
    const [positionenListe, setPositionenListe] = useState<Position[]>([]);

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
    }, [mitarbeiterListe, positionenListe]);

    const handleSchichtZuweisen = useCallback(async (mitarbeiterId: string, schichtId: string | null, tag: string, index: number) => {
        const mitarbeiter = mitarbeiterListe.find((m) => m.mitarbeiterId === mitarbeiterId);

        if (!mitarbeiter) {
            console.error('Mitarbeiter nicht gefunden.');
            return;
        }

        const zuweisungsFeld = `${tag.toLowerCase()}Zuweisung${index + 1}`;

        if (!schichtId) {
            // Wenn keine Schicht ausgewählt ist (leerer Wert), entferne die Zuweisung
            setMitarbeiterListe(prevMitarbeiter =>
                prevMitarbeiter.map(m =>
                    m.mitarbeiterId === mitarbeiterId
                        ? {
                            ...m,
                            [zuweisungsFeld]: null, // Zuweisung auf null setzen
                        }
                        : m
                )
            );

            // Entferne die Zuweisung aus der Datenbank
            try {
                const mitarbeiterRef = doc(db, 'mitarbeiter', mitarbeiterId);
                const updatePayload: { [key: string]: Partial<Position> | null } = {};
                updatePayload[zuweisungsFeld] = null; // Zuweisung aus der Datenbank entfernen
                await updateDoc(mitarbeiterRef, updatePayload);
            } catch (error) {
                console.log(error);
            }

            return;
        }

        // Wenn eine Schicht ausgewählt ist, gehe mit der Logik zur Zuweisung fort
        const position = positionenListe.find((p) => p.positionsId === schichtId);

        if (!position) {
            console.error('Position nicht gefunden.');
            return;
        }

        // Überprüfung auf doppelte Zuweisung (innerhalb dieses Mitarbeiters und anderer)
        const istPositionBereitsZugewiesen = mitarbeiterListe.some(otherMitarbeiter => {
            if (otherMitarbeiter.mitarbeiterId === mitarbeiterId) {
                // Überprüfe die anderen Dropdowns dieses Mitarbeiters für denselben Tag
                return Array.from({ length: mitarbeiter.extraschicht ? 3 : 1 }).some((_, otherIndex) =>
                    otherIndex !== index && getZuweisung(otherMitarbeiter, tag, otherIndex)?.positionsId === schichtId
                );
            } else {
                // Überprüfe die Zuweisungen anderer Mitarbeiter für denselben Tag
                return Array.from({ length: otherMitarbeiter.extraschicht ? 3 : 1 }).some((_, otherIndex) =>
                    (otherMitarbeiter[`${tag.toLowerCase()}Zuweisung${otherIndex + 1}`] as Position | null)?.positionsId === schichtId
                );
            }
        });

        if (istPositionBereitsZugewiesen && schichtId) {
            alert(`Die Position "${position?.position} (${position?.schicht})" am ${tag} ist bereits zugewiesen.`);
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
                details: position.details,
                team: position.team,
                von: position.von,
                bis: position.bis,
            };

            // Überprüfung auf Zeitüberschneidungen
            const vorhandeneZuweisungenAmTag = Array.from({ length: mitarbeiter.extraschicht ? 3 : 1 })
                .map((_, i) => getZuweisung(mitarbeiter, tag, i))
                .filter((zuweisung, i) => zuweisung && i !== index); // Verwende den Index des filter-Callbacks

            function checkTimeOverlap(pos1: Position | null, pos2: Position | null): boolean {
                if (!pos1 || !pos2) return false;
                const start1 = timeStringToMinutes(pos1.von);
                const end1 = timeStringToMinutes(pos1.bis);
                const start2 = timeStringToMinutes(pos2.von);
                const end2 = timeStringToMinutes(pos2.bis);
                return (start1 < end2 && end1 > start2);
            }

            if (vorhandeneZuweisungenAmTag.some(vorhandene => checkTimeOverlap(vorhandene as Position, aktualisierteZuweisung!))) {
                alert(`Die Schicht "${position.position} (${position.schicht})" am ${tag} überschneidet sich zeitlich mit einer anderen Zuweisung.`);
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

        // Speichere die aktualisierte Zuweisung in der Datenbank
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
                    const passendePositionen = positionenListe.filter(position => {
                        return (
                            mitarbeiter.verfuegbareSchichten
                                .toLowerCase()
                                .split('; ')
                                .map(s => s.trim())
                                .includes(position.schicht.toLowerCase()) &&
                            position.schicht.startsWith(tag) &&
                            position.team === mitarbeiter.team &&
                            (!position.funk || mitarbeiter.funk) &&
                            (!position.raeumungsposition || mitarbeiter.raeumungsposition) &&
                            !mitarbeiterListe.some(otherMitarbeiter =>
                                otherMitarbeiter.mitarbeiterId !== mitarbeiter.mitarbeiterId &&
                                (otherMitarbeiter[zuweisungsFeld] as Position)?.positionsId === position.positionsId
                            )
                        );
                    }).sort((a, b) => a.position.localeCompare(b.position));

                    if (passendePositionen.length > 0) {
                        const erstePassendePosition = passendePositionen[0];
                        aktualisierterMitarbeiter[zuweisungsFeld] = {
                            positionsId: erstePassendePosition.positionsId,
                            position: erstePassendePosition.position,
                            schicht: erstePassendePosition.schicht,
                            raeumungsposition: erstePassendePosition.raeumungsposition,
                            funk: erstePassendePosition.funk,
                            details: erstePassendePosition.details,
                            team: erstePassendePosition.team,
                            von: erstePassendePosition.von,
                            bis: erstePassendePosition.bis,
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
        if (window.confirm('Möchtest du wirklich alle Zuweisungen löschen?')) {
            const batch = writeBatch(db);
            const neueMitarbeiterListe = mitarbeiterListe.map(mitarbeiter => {
                const mitarbeiterRef = doc(db, 'mitarbeiter', mitarbeiter.mitarbeiterId!);
                batch.update(mitarbeiterRef, {
                    freitagZuweisung1: null,
                    samstagZuweisung1: null,
                    sonntagZuweisung1: null,
                    freitagZuweisung2: null,
                    samstagZuweisung2: null,
                    sonntagZuweisung2: null,
                    freitagZuweisung3: null,
                    samstagZuweisung3: null,
                    sonntagZuweisung3: null,
                });
                return {
                    ...mitarbeiter,
                    freitagZuweisung1: null,
                    samstagZuweisung1: null,
                    sonntagZuweisung1: null,
                    freitagZuweisung2: null,
                    samstagZuweisung2: null,
                    sonntagZuweisung2: null,
                    freitagZuweisung3: null,
                    samstagZuweisung3: null,
                    sonntagZuweisung3: null,
                };
            });
            await batch.commit();
            setMitarbeiterListe(neueMitarbeiterListe);
        }
    }, [mitarbeiterListe]);

    const handleEigeneZuweisungenLoeschen = useCallback(async (mitarbeiterId: string) => {
        if (window.confirm('Möchtest du deine Zuweisungen wirklich löschen?')) {
            const mitarbeiterRef = doc(db, 'mitarbeiter', mitarbeiterId);
            await updateDoc(mitarbeiterRef, {
                freitagZuweisung1: null,
                samstagZuweisung1: null,
                sonntagZuweisung1: null,
                freitagZuweisung2: null,
                samstagZuweisung2: null,
                sonntagZuweisung2: null,
                freitagZuweisung3: null,
                samstagZuweisung3: null,
                sonntagZuweisung3: null,
            });
            setMitarbeiterListe(prevMitarbeiter =>
                prevMitarbeiter.map(m =>
                    m.mitarbeiterId === mitarbeiterId
                        ? {
                            ...m,
                            freitagZuweisung1: null,
                            samstagZuweisung1: null,
                            sonntagZuweisung1: null,
                            freitagZuweisung2: null,
                            samstagZuweisung2: null,
                            sonntagZuweisung2: null,
                            freitagZuweisung3: null,
                            samstagZuweisung3: null,
                            sonntagZuweisung3: null,
                        }
                        : m
                )
            );
        }
    }, []);

    return (
        <div className="container mx-auto p-4">
            <h1 className="text-2xl font-bold mb-4">Mitarbeiter Schichtzuordnung</h1>

            <div className="mb-4">
                <button className="btn btn-primary mr-2" onClick={handleAutomatischeZuweisung}>
                    Automatische Zuweisung (Erste Schicht)
                </button>
                <button className="btn btn-error" onClick={handleAlleZuweisungenLoeschen}>
                    Alle Zuweisungen löschen
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {mitarbeiterListe.map((mitarbeiter) => (
                    <div key={mitarbeiter.mitarbeiterId} className="card bg-base-100 shadow-md">
                        <div className="card-body">
                            <h2 className="card-title">{mitarbeiter.name}</h2>
                            <p>Team: {mitarbeiter.team}</p>
                            <p>Verfügbare Schichten: {mitarbeiter.verfuegbareSchichten}</p>
                            <p>Extraschicht: {mitarbeiter.extraschicht ? 'Ja' : 'Nein'}</p>
                            <p>Funk: {mitarbeiter.funk ? 'Ja' : 'Nein'}</p>
                            <p>Räumungsposition: {mitarbeiter.raeumungsposition ? 'Ja' : 'Nein'}</p>

                            <button className="btn btn-sm btn-outline mt-2" onClick={() => handleEigeneZuweisungenLoeschen(mitarbeiter.mitarbeiterId!)}>
                                Eigene Zuweisungen löschen
                            </button>

                            <div className="mt-4 space-y-2">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Freitag</label>
                                    {Array.from({ length: mitarbeiter.extraschicht ? 3 : 1 }).map((_, index) => (
                                        <select
                                            key={`freitag-${index}`}
                                            className="select select-bordered w-full mt-1"
                                            value={getZuweisung(mitarbeiter, 'Freitag', index)?.positionsId || ''}
                                            onChange={(e) => handleSchichtZuweisen(mitarbeiter.mitarbeiterId!, e.target.value || null, 'Freitag', index)}
                                        >
                                            <option value="">-- Schicht wählen --</option>
                                            {positionenListe
                                                .filter((pos) => {
                                                    const position = pos as Position;
                                                    const isPositionAssignedToOther = mitarbeiterListe.some(otherMitarbeiter => {
                                                        if (otherMitarbeiter.mitarbeiterId !== mitarbeiter.mitarbeiterId) {
                                                            for (let i = 1; i <= (otherMitarbeiter.extraschicht ? 3 : 1); i++) {
                                                                const otherZuweisungsFeldName = `freitagZuweisung${i}`;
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
                                                        position.schicht.startsWith('Freitag') &&
                                                        position.team === mitarbeiter.team &&
                                                        (!position.funk || mitarbeiter.funk) &&
                                                        (!position.raeumungsposition || mitarbeiter.raeumungsposition)
                                                    );
                                                })
                                                .sort((a, b) => (a as Position).position.localeCompare((b as Position).position))
                                                .map((position) => (
                                                    <option key={position.positionsId} value={position.positionsId}>
                                                        {position.position} ({position.schicht.split(' ')[1]})
                                                    </option>
                                                ))}
                                        </select>
                                    ))}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Samstag</label>
                                    {Array.from({ length: mitarbeiter.extraschicht ? 3 : 1 }).map((_, index) => (
                                        <select
                                            key={`samstag-${index}`}
                                            className="select select-bordered w-full mt-1"
                                            value={getZuweisung(mitarbeiter, 'Samstag', index)?.positionsId || ''}
                                            onChange={(e) => handleSchichtZuweisen(mitarbeiter.mitarbeiterId!, e.target.value || null, 'Samstag', index)}
                                        >
                                            <option value="">-- Schicht wählen --</option>
                                            {positionenListe
                                                .filter((pos) => {
                                                    const position = pos as Position;
                                                    const isPositionAssignedToOther = mitarbeiterListe.some(otherMitarbeiter => {
                                                        if (otherMitarbeiter.mitarbeiterId !== mitarbeiter.mitarbeiterId) {
                                                            for (let i = 1; i <= (otherMitarbeiter.extraschicht ? 3 : 1); i++) {
                                                                const otherZuweisungsFeldName = `samstagZuweisung${i}`;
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
                                                        position.schicht.startsWith('Samstag') &&
                                                        position.team === mitarbeiter.team &&
                                                        (!position.funk || mitarbeiter.funk) &&
                                                        (!position.raeumungsposition || mitarbeiter.raeumungsposition)
                                                    );
                                                })
                                                .sort((a, b) => (a as Position).position.localeCompare((b as Position).position))
                                                .map((position) => (
                                                    <option key={position.positionsId} value={position.positionsId}>
                                                        {position.position} ({position.schicht.split(' ')[1]})
                                                    </option>
                                                ))}
                                        </select>
                                    ))}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Sonntag</label>
                                    {Array.from({ length: mitarbeiter.extraschicht ? 3 : 1 }).map((_, index) => (
                                        <select
                                            key={`sonntag-${index}`}
                                            className="select select-bordered w-full mt-1"
                                            value={getZuweisung(mitarbeiter, 'Sonntag', index)?.positionsId || ''}
                                            onChange={(e) => handleSchichtZuweisen(mitarbeiter.mitarbeiterId!, e.target.value || null, 'Sonntag', index)}
                                        >
                                            <option value="">-- Schicht wählen --</option>
                                            {positionenListe
                                                .filter((pos) => {
                                                    const position = pos as Position;
                                                    const isPositionAssignedToOther = mitarbeiterListe.some(otherMitarbeiter => {
                                                        if (otherMitarbeiter.mitarbeiterId !== mitarbeiter.mitarbeiterId) {
                                                            for (let i = 1; i <= (otherMitarbeiter.extraschicht ? 3 : 1); i++) {
                                                                const otherZuweisungsFeldName = `sonntagZuweisung${i}`;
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
                                                        position.schicht.startsWith('Sonntag') &&
                                                        position.team === mitarbeiter.team &&
                                                        (!position.funk || mitarbeiter.funk) &&
                                                        (!position.raeumungsposition || mitarbeiter.raeumungsposition)
                                                    );
                                                })
                                                .sort((a, b) => (a as Position).position.localeCompare((b as Position).position))
                                                .map((position) => (
                                                    <option key={position.positionsId} value={position.positionsId}>
                                                        {position.position} ({position.schicht.split(' ')[1]})
                                                    </option>
                                                ))}
                                        </select>
                                    ))}
                                </div>
                            </div>
                            {(mitarbeiter.freitagZuweisung1 || mitarbeiter.freitagZuweisung2 || mitarbeiter.freitagZuweisung3 ||
                                mitarbeiter.samstagZuweisung1 || mitarbeiter.samstagZuweisung2 || mitarbeiter.samstagZuweisung3 ||
                                mitarbeiter.sonntagZuweisung1 || mitarbeiter.sonntagZuweisung2 || mitarbeiter.sonntagZuweisung3) && (
                                <div className="mt-4">
                                    <h3 className="font-semibold text-sm">Zugewiesene Schichten:</h3>
                                    <ul className="list-disc list-inside text-xs">
                                        {mitarbeiter.freitagZuweisung1 && (
                                            <li key={mitarbeiter.freitagZuweisung1.positionsId}>
                                                Freitag (1): {mitarbeiter.freitagZuweisung1.schicht} - {mitarbeiter.freitagZuweisung1.position} (Von: {mitarbeiter.freitagZuweisung1.von}, Bis: {mitarbeiter.freitagZuweisung1.bis})
                                            </li>
                                        )}
                                        {mitarbeiter.freitagZuweisung2 && (
                                            <li key={mitarbeiter.freitagZuweisung2?.positionsId}>
                                                Freitag (2): {mitarbeiter.freitagZuweisung2?.schicht} - {mitarbeiter.freitagZuweisung2?.position} (Von: {mitarbeiter.freitagZuweisung2?.von}, Bis: {mitarbeiter.freitagZuweisung2?.bis})
                                            </li>
                                        )}
                                        {mitarbeiter.freitagZuweisung3 && (
                                            <li key={mitarbeiter.freitagZuweisung3?.positionsId}>
                                                Freitag (3): {mitarbeiter.freitagZuweisung3?.schicht} - {mitarbeiter.freitagZuweisung3?.position} (Von: {mitarbeiter.freitagZuweisung3?.von}, Bis: {mitarbeiter.freitagZuweisung3?.bis})
                                            </li>
                                        )}
                                        {mitarbeiter.samstagZuweisung1 && (
                                            <li key={mitarbeiter.samstagZuweisung1?.positionsId}>
                                                Samstag (1): {mitarbeiter.samstagZuweisung1?.schicht} - {mitarbeiter.samstagZuweisung1?.position} (Von: {mitarbeiter.samstagZuweisung1?.von}, Bis: {mitarbeiter.samstagZuweisung1?.bis})
                                            </li>
                                        )}
                                        {mitarbeiter.samstagZuweisung2 && (
                                            <li key={mitarbeiter.samstagZuweisung2?.positionsId}>
                                                Samstag (2): {mitarbeiter.samstagZuweisung2?.schicht} - {mitarbeiter.samstagZuweisung2?.position} (Von: {mitarbeiter.samstagZuweisung2?.von}, Bis: {mitarbeiter.samstagZuweisung2?.bis})
                                            </li>
                                        )}
                                        {mitarbeiter.samstagZuweisung3 && (
                                            <li key={mitarbeiter.samstagZuweisung3?.positionsId}>
                                                Samstag (3): {mitarbeiter.samstagZuweisung3?.schicht} - {mitarbeiter.samstagZuweisung3?.position} (Von: {mitarbeiter.samstagZuweisung3?.von}, Bis: {mitarbeiter.samstagZuweisung3?.bis})
                                            </li>
                                        )}
                                        {mitarbeiter.sonntagZuweisung1 && (
                                            <li key={mitarbeiter.sonntagZuweisung1?.positionsId}>
                                                Sonntag (1): {mitarbeiter.sonntagZuweisung1?.schicht} - {mitarbeiter.sonntagZuweisung1?.position} (Von: {mitarbeiter.sonntagZuweisung1?.von}, Bis: {mitarbeiter.sonntagZuweisung1?.bis})
                                            </li>
                                        )}
                                        {mitarbeiter.sonntagZuweisung2 && (
                                            <li key={mitarbeiter.sonntagZuweisung2?.positionsId}>
                                                Sonntag (2): {mitarbeiter.sonntagZuweisung2?.schicht} - {mitarbeiter.sonntagZuweisung2?.position} (Von: {mitarbeiter.sonntagZuweisung2?.von}, Bis: {mitarbeiter.sonntagZuweisung2?.bis})
                                            </li>
                                        )}
                                        {mitarbeiter.sonntagZuweisung3 && (
                                            <li key={mitarbeiter.sonntagZuweisung3?.positionsId}>
                                                Sonntag (3): {mitarbeiter.sonntagZuweisung3?.schicht} - {mitarbeiter.sonntagZuweisung3?.position} (Von: {mitarbeiter.sonntagZuweisung3?.von}, Bis: {mitarbeiter.sonntagZuweisung3?.bis})
                                            </li>
                                        )}
                                    </ul>
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}