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
    freitagZuweisung?: Position | null;
    samstagZuweisung?: Position | null;
    sonntagZuweisung?: Position | null;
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
    }, [getMitarbeiter]);

    const handleSchichtZuweisen = useCallback(async (mitarbeiterId: string, schichtId: string | null, tag: string) => {
        const mitarbeiter = mitarbeiterListe.find((m) => m.mitarbeiterId === mitarbeiterId);
        const position = positionenListe.find((p) => p.positionsId === schichtId);

        if (!mitarbeiter) {
            console.error('Mitarbeiter nicht gefunden.');
            return;
        }

        if (schichtId) {
            // Überprüfe, ob die Position für diesen Tag bereits einem anderen Mitarbeiter zugewiesen ist
            const istPositionBereitsZugewiesen = mitarbeiterListe.some(
                (m) =>
                    m.mitarbeiterId !== mitarbeiterId &&
                    m[`${tag.toLowerCase()}Zuweisung`]?.positionsId === schichtId
            );

            if (istPositionBereitsZugewiesen) {
                alert(`Die Position "${position?.position} (${position?.schicht})" am ${tag} ist bereits einem anderen Mitarbeiter zugewiesen.`);
                return; // Abbruch der Zuweisung
            }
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
        }

        setMitarbeiterListe(prevMitarbeiter =>
            prevMitarbeiter.map(m =>
                m.mitarbeiterId === mitarbeiterId
                    ? {
                        ...m,
                        [`${tag.toLowerCase()}Zuweisung`]: aktualisierteZuweisung ? { ...aktualisierteZuweisung, mitarbeiter: mitarbeiterId } : null,
                    }
                    : m
            )
        );

        // Speichere die aktualisierte Zuweisung in der Datenbank
        try {
            const mitarbeiterRef = doc(db, 'mitarbeiter', mitarbeiterId);
            const updatePayload: { [key: string]: Partial<Omit<Position, 'mitarbeiter'>> | null } = {};
            updatePayload[`${tag.toLowerCase()}Zuweisung`] = aktualisierteZuweisung
                ? {
                    positionsId: aktualisierteZuweisung.positionsId,
                    position: aktualisierteZuweisung.position,
                    schicht: aktualisierteZuweisung.schicht,
                    raeumungsposition: aktualisierteZuweisung.raeumungsposition,
                    funk: aktualisierteZuweisung.funk,
                    details: aktualisierteZuweisung.details,
                    team: aktualisierteZuweisung.team,
                    von: aktualisierteZuweisung.von,
                    bis: aktualisierteZuweisung.bis,
                    mitarbeiter: mitarbeiterId,
                }
                : null;
            await updateDoc(mitarbeiterRef, updatePayload);
            console.log(`Schicht für ${mitarbeiter.name} am ${tag} in der Datenbank gespeichert.`);
        } catch (error) {
            console.error('Fehler beim Speichern der Schichtzuordnung in der Datenbank:', error);
        }

    }, [mitarbeiterListe, positionenListe]);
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
                                        <select
                                            className="select select-bordered w-full"
                                            value={mitarbeiter[`${tag.toLowerCase()}Zuweisung`]?.positionsId || ''}
                                            onChange={(e) => handleSchichtZuweisen(mitarbeiter.mitarbeiterId!, e.target.value || null, tag)}
                                        >
                                            <option value="">-- Schicht wählen --</option>
                                            {positionenListe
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
                                                        // NEU: Filtere bereits zugewiesene Positionen für diesen Tag heraus
                                                        !mitarbeiterListe.some(
                                                            (otherMitarbeiter) =>
                                                                otherMitarbeiter.mitarbeiterId !== mitarbeiter.mitarbeiterId &&
                                                                otherMitarbeiter[`${tag.toLowerCase()}Zuweisung`]?.positionsId === pos.positionsId
                                                        )
                                                )
                                                .map((position) => (
                                                    <option key={position.positionsId} value={position.positionsId}>
                                                        {position.position} ({position.schicht.split(' ')[1]})
                                                    </option>
                                                ))}
                                        </select>
                                    </div>
                                ))}
                            </div>
                            {(mitarbeiter.freitagZuweisung || mitarbeiter.samstagZuweisung || mitarbeiter.sonntagZuweisung) && (
                                <div className="mt-4">
                                    <h3 className="font-semibold text-sm">Zugewiesene Schichten:</h3>
                                    <ul className="list-disc list-inside text-xs">
                                        {mitarbeiter.freitagZuweisung && (
                                            <li key={mitarbeiter.freitagZuweisung.positionsId}>
                                                Freitag: {mitarbeiter.freitagZuweisung.schicht} - {mitarbeiter.freitagZuweisung.position} (Von: {mitarbeiter.freitagZuweisung.von}, Bis: {mitarbeiter.freitagZuweisung.bis})
                                            </li>
                                        )}
                                        {mitarbeiter.samstagZuweisung && (
                                            <li key={mitarbeiter.samstagZuweisung.positionsId}>
                                                Samstag: {mitarbeiter.samstagZuweisung.schicht} - {mitarbeiter.samstagZuweisung.position} (Von: {mitarbeiter.samstagZuweisung.von}, Bis: {mitarbeiter.samstagZuweisung.bis})
                                            </li>
                                        )}
                                        {mitarbeiter.sonntagZuweisung && (
                                            <li key={mitarbeiter.sonntagZuweisung.positionsId}>
                                                Sonntag: {mitarbeiter.sonntagZuweisung.schicht} - {mitarbeiter.sonntagZuweisung.position} (Von: {mitarbeiter.sonntagZuweisung.von}, Bis: {mitarbeiter.sonntagZuweisung.bis})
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