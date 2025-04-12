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


export default function Page() {
    const [mitarbeiterListe, setMitarbeiterListe] = useState<Mitarbeiter[]>([]);
    const [positionenListe, setPositionenListe] = useState<Position[]>([]);

    useEffect(() => {
        getMitarbeiter((mitarbeiter) => {
            const initialisierteMitarbeiter = mitarbeiter.map(m => ({
                ...m,
                zugewiesenePositionen: m.zugewiesenePositionen || []
            }));
            setMitarbeiterListe(initialisierteMitarbeiter);
        });
        getPosition((positionen) => {
            setPositionenListe(positionen);
        });
        getTeams(() => {
            // teamsListe wird nicht verwendet
        });
    }, []);

    const handleSchichtZuweisen = useCallback(async (mitarbeiterId: string, schichtId: string | null, tag: string) => {
        const mitarbeiter = mitarbeiterListe.find((m) => m.mitarbeiterId === mitarbeiterId);
        const position = positionenListe.find((p) => p.positionsId === schichtId);

        if (!mitarbeiter) {
            console.error('Mitarbeiter nicht gefunden.');
            return;
        }

        const aktuelleZuweisungen = mitarbeiter.zugewiesenePositionen || [];
        const neueZuweisungenOhneTag = aktuelleZuweisungen.filter(p => !p.schicht.startsWith(tag));
        const neueZuweisungenMitTag = [...neueZuweisungenOhneTag];

        if (schichtId && position) {
            if (position.team !== mitarbeiter.team) {
                alert(`Die Position "${position.position}" gehört nicht zum Team von ${mitarbeiter.name}.`);
                return;
            }
            if (position.funk && !mitarbeiter.funk) {
                alert(`${mitarbeiter.name} hat keine Funkberechtigung für die Position "${position.position}".`);
                return;
            }
            if (position.raeumungsposition && !mitarbeiter.raeumungsposition) {
                alert(`${mitarbeiter.name} hat keine Räumungsposition-Berechtigung für die Position "${position.position}".`);
                return;
            }

            const existingSchichtenAmTag = neueZuweisungenOhneTag.filter(p => p.schicht.startsWith(tag));

            if (!mitarbeiter.extraschicht && existingSchichtenAmTag.length >= 1) {
                alert(`${mitarbeiter.name} kann am ${tag} nur eine Schicht zugewiesen bekommen.`);
                return;
            }

            const zeitNeueSchicht = position.schicht.split(' ')[1];
            const gleicheZeitVorhanden = existingSchichtenAmTag.some(p => p.schicht.split(' ')[1] === zeitNeueSchicht);
            if (gleicheZeitVorhanden) {
                alert(`${mitarbeiter.name} hat bereits eine Schicht zur gleichen Tageszeit am ${tag}.`);
                return;
            }

            if (mitarbeiter.extraschicht && existingSchichtenAmTag.length >= 3) {
                alert(`${mitarbeiter.name} hat bereits die maximale Anzahl an Schichten (3) am ${tag} erreicht.`);
                return;
            }

            neueZuweisungenMitTag.push(position);
        }

        setMitarbeiterListe(prevMitarbeiter =>
            prevMitarbeiter.map(m =>
                m.mitarbeiterId === mitarbeiterId
                    ? { ...m, zugewiesenePositionen: neueZuweisungenMitTag }
                    : m
            )
        );

        try {
            const mitarbeiterRef = doc(db, 'mitarbeiter', mitarbeiterId);
            await updateDoc(mitarbeiterRef, {
                zugewiesenePositionen: neueZuweisungenMitTag.map(p => ({
                    positionsId: p.positionsId,
                    position: p.position,
                    schicht: p.schicht,
                    raeumungsposition: p.raeumungsposition,
                    funk: p.funk,
                    details: p.details,
                    team: p.team,
                    von: p.von,
                    bis: p.bis,
                })),
            });
            console.log(`Schicht für ${mitarbeiter.name} am ${tag} aktualisiert.`);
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
                                            value={mitarbeiter.zugewiesenePositionen?.find(p => p.schicht.startsWith(tag))?.positionsId || ''}
                                            onChange={(e) => handleSchichtZuweisen(mitarbeiter.mitarbeiterId!, e.target.value || null, tag)}
                                        >
                                            <option value="">-- Schicht wählen --</option>
                                            {positionenListe
                                                .filter(
                                                    (pos) =>
                                                        mitarbeiter.verfuegbareSchichten
                                                            .toLowerCase()
                                                            .split('; ')
                                                            .map(s => s.trim()) // Trimme Leerzeichen nach dem Split
                                                            .includes(pos.schicht.toLowerCase()) && // Prüfe auf exakte Übereinstimmung der Schicht
                                                        pos.team === mitarbeiter.team &&
                                                        (!pos.funk || mitarbeiter.funk) &&
                                                        (!pos.raeumungsposition || mitarbeiter.raeumungsposition)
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
                            {mitarbeiter.zugewiesenePositionen && (
                                <div className="mt-4">
                                    <h3 className="font-semibold text-sm">Zugewiesene Schichten:</h3>
                                    <ul className="list-disc list-inside text-xs">
                                        {mitarbeiter.zugewiesenePositionen.map(pos => (
                                            <li key={pos.positionsId}>
                                                {pos.schicht} - {pos.position}
                                            </li>
                                        ))}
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