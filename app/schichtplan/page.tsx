'use client';

import React, { useEffect, useState, useCallback } from 'react';
import getMitarbeiter, { Mitarbeiter } from '@/app/lib/getMitarbeiter';
import getPosition, { Position } from '@/app/lib/getPosition';
import getTeams from '@/app/lib/getTeams';
import {doc, updateDoc} from "firebase/firestore";
import {db} from "@/app/lib/firebase";

const SchichtOption = [
    { tag: 'Freitag' },
    { tag: 'Samstag' },
    { tag: 'Sonntag' },
];

interface MitarbeiterMitZuweisungen extends Mitarbeiter {
    freitagZuweisung1?: Position | null;
    freitagZuweisung2?: Position | null;
    freitagZuweisung3?: Position | null;
    samstagZuweisung1?: Position | null;
    samstagZuweisung2?: Position | null;
    samstagZuweisung3?: Position | null;
    sonntagZuweisung1?: Position | null;
    sonntagZuweisung2?: Position | null;
    sonntagZuweisung3?: Position | null;
}

const initialMitarbeiterMitZuweisungen: MitarbeiterMitZuweisungen[] = [];

export default function Page() {
    const [mitarbeiterListe, setMitarbeiterListe] = useState<MitarbeiterMitZuweisungen[]>(initialMitarbeiterMitZuweisungen);
    const [positionenListe, setPositionenListe] = useState<Position[]>([]);

    useEffect(() => {
        getMitarbeiter((mitarbeiter) => {
            setMitarbeiterListe(mitarbeiter as MitarbeiterMitZuweisungen[]);
        });
        getPosition((positionen) => {
            setPositionenListe(positionen);
        });
        getTeams(() => {
            // teamsListe wird nicht verwendet
        });
    }, [mitarbeiterListe, positionenListe]);

    const handleSchichtZuweisen = useCallback(async (mitarbeiterId: string, schichtId: string | null, tag: string, index: number) => {
        const mitarbeiter = mitarbeiterListe.find((m) => m.mitarbeiterId === mitarbeiterId);
        const position = positionenListe.find((p) => p.positionsId === schichtId);

        if (!mitarbeiter) {
            console.error('Mitarbeiter nicht gefunden.');
            return;
        }

        const zuweisungsFeld = `${tag.toLowerCase()}Zuweisung${index > 0 ? index + 1 : ''}`;

        // Überprüfung auf doppelte Zuweisung (innerhalb dieses Mitarbeiters und anderer)
        const istPositionBereitsZugewiesen = mitarbeiterListe.some(otherMitarbeiter => {
            if (otherMitarbeiter.mitarbeiterId === mitarbeiterId) {
                // Überprüfe die anderen Dropdowns dieses Mitarbeiters für denselben Tag
                return Array.from({ length: mitarbeiter.extraschicht ? 3 : 1 }).some((_, otherIndex) =>
                    otherIndex !== index && otherMitarbeiter[`${tag.toLowerCase()}Zuweisung${otherIndex > 0 ? otherIndex + 1 : ''}`]?.positionsId === schichtId
                );
            } else {
                // Überprüfe die Zuweisungen anderer Mitarbeiter für denselben Tag
                return Array.from({ length: otherMitarbeiter.extraschicht ? 3 : 1 }).some((_, otherIndex) =>
                    otherMitarbeiter[`${tag.toLowerCase()}Zuweisung${otherIndex > 0 ? otherIndex + 1 : ''}`]?.positionsId === schichtId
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
                .map((_, i) => mitarbeiter[`${tag.toLowerCase()}Zuweisung${i > 0 ? i + 1 : ''}`])
                .filter((zuweisung, i) => zuweisung && i !== index); // Verwende den Index des filter-Callbacks

            if (vorhandeneZuweisungenAmTag.some(vorhandene => checkTimeOverlap(vorhandene, aktualisierteZuweisung!))) {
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
            const updatePayload: { [key: string]: Partial<Omit<Position, 'mitarbeiter'>> | null } = {};
            updatePayload[zuweisungsFeld] = aktualisierteZuweisung
                ? { ...aktualisierteZuweisung, mitarbeiter: mitarbeiterId }
                : null;
            await updateDoc(mitarbeiterRef, updatePayload);
        } catch (error) {
        }

    }, [mitarbeiterListe, positionenListe]);

    function checkTimeOverlap(pos1: Position, pos2: Omit<Position, 'mitarbeiter'>): boolean {
        if (!pos1 || !pos2) return false;
        const start1 = timeStringToMinutes(pos1.von);
        const end1 = timeStringToMinutes(pos1.bis);
        const start2 = timeStringToMinutes(pos2.von);
        const end2 = timeStringToMinutes(pos2.bis);
        return (start1 < end2 && end1 > start2);
    }

    function timeStringToMinutes(time: string): number {
        const [hours, minutes] = time.split(':').map(Number);
        return hours * 60 + minutes;
    }

    return (
        <div className="container mx-auto p-4">
            <h1 className="text-2xl font-bold mb-4">Mitarbeiter Schichtzuordnung</h1>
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

                            <div className="mt-4 space-y-2">
                                {SchichtOption.map(({ tag }) => (
                                    <div key={tag}>
                                        <label className="block text-sm font-medium text-gray-700">{tag}</label>
                                        {Array.from({ length: mitarbeiter.extraschicht ? 3 : 1 }).map((_, index) => (
                                            <select
                                                key={`${tag}-${index}`}
                                                className="select select-bordered w-full mt-1"
                                                value={mitarbeiter[`${tag.toLowerCase()}Zuweisung${index === 1 && !mitarbeiter[`${tag.toLowerCase()}Zuweisung2`] ? '' : index + 1}`]?.positionsId || ''}
                                                onChange={(e) => handleSchichtZuweisen(mitarbeiter.mitarbeiterId!, e.target.value || null, tag, index)}
                                            >
                                                <option value="">-- Schicht wählen --</option>
                                                {positionenListe.length > 0 &&
                                                    positionenListe
                                                        .filter(
                                                            (pos) =>
                                                                mitarbeiter.verfuegbareSchichten
                                                                    .toLowerCase()
                                                                    .split('; ')
                                                                    .map(s => s.trim())
                                                                    .includes(pos.schicht.toLowerCase()) &&
                                                                pos.schicht.startsWith(tag) &&
                                                                pos.team === mitarbeiter.team &&
                                                                (!pos.funk || mitarbeiter.funk) &&
                                                                (!pos.raeumungsposition || mitarbeiter.raeumungsposition) &&
                                                                // Überprüfe, ob die Position bereits einem anderen Mitarbeiter zugewiesen ist
                                                                !mitarbeiterListe.some(otherMitarbeiter => {
                                                                    if (otherMitarbeiter.mitarbeiterId !== mitarbeiter.mitarbeiterId) { // Nur andere Mitarbeiter prüfen
                                                                        for (let i = 1; i <= (otherMitarbeiter.extraschicht ? 3 : 1); i++) {
                                                                            const otherZuweisungsFeldName = `${tag.toLowerCase()}Zuweisung${i}`;
                                                                            if (otherMitarbeiter[otherZuweisungsFeldName]?.positionsId === pos.positionsId) {
                                                                                return true; // Position ist bereits einem anderen Mitarbeiter zugewiesen
                                                                            }
                                                                        }
                                                                    }
                                                                    return false; // Position ist diesem Mitarbeiter zugewiesen oder noch nicht zugewiesen
                                                                })
                                                        )
                                                        .map((position) => {
                                                            const currentValue = mitarbeiter[`${tag.toLowerCase()}Zuweisung${index === 0 && !mitarbeiter[`${tag.toLowerCase()}Zuweisung2`] ? '' : index + 1}`]?.positionsId;
                                                            const isAlreadySelectedInOther = Array.from({ length: mitarbeiter.extraschicht ? 3 : 1 }).some((_, otherIndex) => {
                                                                if (otherIndex !== index) {
                                                                    const otherZuweisungsFeldName = `${tag.toLowerCase()}Zuweisung${otherIndex === 0 && !mitarbeiter[`${tag.toLowerCase()}Zuweisung2`] ? '' : otherIndex + 1}`;
                                                                    return mitarbeiter[otherZuweisungsFeldName]?.positionsId === position.positionsId;
                                                                }
                                                                return false;
                                                            });

                                                            // Zeige die Option immer an, wenn sie der aktuelle Wert ist oder noch nicht in einem anderen Dropdown ausgewählt wurde
                                                            if (position.positionsId === currentValue || !isAlreadySelectedInOther) {
                                                                return (
                                                                    <option key={position.positionsId} value={position.positionsId}>
                                                                        {position.position} ({position.schicht.split(' ')[1]})
                                                                    </option>
                                                                );
                                                            }
                                                            return null; // Blende die Option aus, wenn sie in einem anderen Dropdown ausgewählt ist und nicht der aktuelle Wert
                                                        })}
                                            </select>
                                        ))}
                                    </div>
                                ))}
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