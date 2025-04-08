'use client';

import React, { useState, useEffect } from 'react';
import { db } from '@/app/lib/firebase';
import { doc, addDoc, updateDoc, collection } from 'firebase/firestore';
import getTeams, { Teams } from "@/app/lib/getTeams";
import getMitarbeiter, {Mitarbeiter} from "@/app/lib/getMitarbeiter";
import {Positionen, Tag} from "@/app/lib/getPositionen";
import AddPosition from "@/app/positionen/AddPosition";

interface AddEditPositionModalProps {
    isOpen: boolean;
    onClose: () => void;
    initialData?: Positionen;
    onPositionAdded: (newMitarbeiter: Positionen) => void;
    onPositionUpdated: (updatedMitarbeiter: Positionen) => void;
}

const AddEditPositionsModal = ({ isOpen, onClose, initialData, onPositionAdded, onPositionUpdated }: AddEditPositionModalProps) => {
    const [position, setPosition] = useState('');
    const [funk, setFunk] = useState(false);
    const [raeumungsposition, setRaeumungsposition] = useState(false);
    const [details, setDetails] = useState('');
    const [team, setTeam] = useState('');
    const [teams, setTeams] = useState<Teams[]>([]);
    const [mitarbeiter, setMitarbeiter] = useState<Mitarbeiter[]>([]);
    const [freitag1, setFreitag1] = useState<Tag>({ von: '', bis: '', pause: false, mitarbeiter: '' });
    const [freitag2, setFreitag2] = useState<Tag>({ von: '', bis: '', pause: false, mitarbeiter: '' });
    const [freitag3, setFreitag3] = useState<Tag>({ von: '', bis: '', pause: false, mitarbeiter: '' });
    const [freitag4, setFreitag4] = useState<Tag>({ von: '', bis: '', pause: false, mitarbeiter: '' });
    const [freitag5, setFreitag5] = useState<Tag>({ von: '', bis: '', pause: false, mitarbeiter: '' });
    const [freitagDauer, setFreitagDauer] = useState<Tag>({ von: '', bis: '', pause: false, mitarbeiter: '' });
    const [samstag1, setSamstag1] = useState<Tag>({ von: '', bis: '', pause: false, mitarbeiter: '' });
    const [samstag2, setSamstag2] = useState<Tag>({ von: '', bis: '', pause: false, mitarbeiter: '' });
    const [samstag3, setSamstag3] = useState<Tag>({ von: '', bis: '', pause: false, mitarbeiter: '' });
    const [samstag4, setSamstag4] = useState<Tag>({ von: '', bis: '', pause: false, mitarbeiter: '' });
    const [samstag5, setSamstag5] = useState<Tag>({ von: '', bis: '', pause: false, mitarbeiter: '' });
    const [samstagDauer, setSamstagDauer] = useState<Tag>({ von: '', bis: '', pause: false, mitarbeiter: '' });
    const [sonntag1, setSonntag1] = useState<Tag>({ von: '', bis: '', pause: false, mitarbeiter: '' });
    const [sonntag2, setSonntag2] = useState<Tag>({ von: '', bis: '', pause: false, mitarbeiter: '' });
    const [sonntag3, setSonntag3] = useState<Tag>({ von: '', bis: '', pause: false, mitarbeiter: '' });
    const [sonntag4, setSonntag4] = useState<Tag>({ von: '', bis: '', pause: false, mitarbeiter: '' });
    const [sonntag5, setSonntag5] = useState<Tag>({ von: '', bis: '', pause: false, mitarbeiter: '' });
    const [sonntagDauer, setSonntagDauer] = useState<Tag>({ von: '', bis: '', pause: false, mitarbeiter: '' });


    useEffect(() => {
        if (initialData) {
            setPosition(initialData.position);
            setFunk(initialData.funk);
            setRaeumungsposition(initialData.raeumungsposition);
            setDetails(initialData.details);
            setTeam(initialData.team);
            setFreitag1(initialData.freitag1);
            setFreitag2(initialData.freitag2);
            setFreitag3(initialData.freitag3);
            setFreitag4(initialData.freitag4);
            setFreitag5(initialData.freitag5);
            setFreitagDauer(initialData.freitagDauer);
            setSamstag1(initialData.samstag1);
            setSamstag2(initialData.samstag2);
            setSamstag3(initialData.samstag3);
            setSamstag4(initialData.samstag4);
            setSamstag5(initialData.samstag5);
            setSamstagDauer(initialData.samstagDauer);
            setSonntag1(initialData.sonntag1);
            setSonntag2(initialData.sonntag2);
            setSonntag3(initialData.sonntag3);
            setSonntag4(initialData.sonntag4);
            setSonntag5(initialData.sonntag5);
            setSonntagDauer(initialData.sonntagDauer);
        } else {
            resetForm();
        }
    }, [initialData, isOpen]);

    const resetForm = () => {
        setPosition('');
        setFunk(false);
        setRaeumungsposition(false);
        setDetails('');
        setTeam('');
        setFreitag1({ von: '', bis: '', pause: false, mitarbeiter: '' });
        setFreitag2({ von: '', bis: '', pause: false, mitarbeiter: '' });
        setFreitag3({ von: '', bis: '', pause: false, mitarbeiter: '' });
        setFreitag4({ von: '', bis: '', pause: false, mitarbeiter: '' });
        setFreitag5({ von: '', bis: '', pause: false, mitarbeiter: '' });
        setFreitagDauer({ von: '', bis: '', pause: false, mitarbeiter: '' });
        setSamstag1({ von: '', bis: '', pause: false, mitarbeiter: '' });
        setSamstag2({ von: '', bis: '', pause: false, mitarbeiter: '' });
        setSamstag3({ von: '', bis: '', pause: false, mitarbeiter: '' });
        setSamstag4({ von: '', bis: '', pause: false, mitarbeiter: '' });
        setSamstag5({ von: '', bis: '', pause: false, mitarbeiter: '' });
        setSamstagDauer({ von: '', bis: '', pause: false, mitarbeiter: '' });
        setSonntag1({ von: '', bis: '', pause: false, mitarbeiter: '' });
        setSonntag2({ von: '', bis: '', pause: false, mitarbeiter: '' });
        setSonntag3({ von: '', bis: '', pause: false, mitarbeiter: '' });
        setSonntag4({ von: '', bis: '', pause: false, mitarbeiter: '' });
        setSonntag5({ von: '', bis: '', pause: false, mitarbeiter: '' });
        setSonntagDauer({ von: '', bis: '', pause: false, mitarbeiter: '' });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        const positionsData: Positionen = {
            position,
            funk,
            raeumungsposition,
            details,
            team,
            freitag1,
            freitag2,
            freitag3,
            freitag4,
            freitag5,
            freitagDauer,
            samstag1,
            samstag2,
            samstag3,
            samstag4,
            samstag5,
            samstagDauer,
            sonntag1,
            sonntag2,
            sonntag3,
            sonntag4,
            sonntag5,
            sonntagDauer,
        };


        try {
            if (initialData?.positionsId) {
                const positionsDocRef = doc(db, 'positionen', initialData.positionsId);
                await updateDoc(positionsDocRef, positionsData);
                console.log('Positionen erfolgreich aktualisiert!');
                onPositionUpdated({ positionsId: initialData.positionsId, ...positionsData });
            } else {
                const mitarbeiterCollectionRef = collection(db, 'positionen');
                const docRef = await addDoc(mitarbeiterCollectionRef, positionsData);
                console.log('Positionen erfolgreich hinzugefügt mit ID: ', docRef.id);
                onPositionAdded({ positionsId: docRef.id, ...positionsData });
            }
            onClose();
            resetForm();
        } catch (error) {
            console.error('Fehler beim Hinzufügen/Aktualisieren der Position:', error);
        }
    };

    useEffect(() => {
        getTeams((fetchedTeams) => {
            setTeams(fetchedTeams);
        });
        getMitarbeiter((fetchedMitarbeiter) => {
            setMitarbeiter(fetchedMitarbeiter);
        });
    }, [team, funk, raeumungsposition]);


    useEffect(() => {
        const filteredMitarbeiter = mitarbeiter.filter(
            (mitarbeiter) =>
                mitarbeiter.team === team &&
                (!funk || mitarbeiter.funk === funk) &&
                (!raeumungsposition || mitarbeiter.raeumungsposition === raeumungsposition)
        );
        setMitarbeiter(filteredMitarbeiter);
    }, [mitarbeiter, team, funk, raeumungsposition, freitag1, freitag2, freitag3, freitag4, freitag5, freitagDauer, samstag1, samstag2, samstag3, samstag4, samstag5, samstagDauer, sonntag1, sonntag2, sonntag3, sonntag4, sonntag5, sonntagDauer]);

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center">
            <div className="bg-base-200 rounded-lg shadow-base-300/20 shadow-sm m-4">
                <h1 className="bg-base-300/10 rounded-t-lg p-4 text-xl font-bold">{initialData ? 'Positionen bearbeiten' : 'Neuen Positionen hinzufügen'}</h1>
                <div className=" p-4 overflow-auto max-h-[90vh]">
                    <form onSubmit={handleSubmit}>
                        <div className="card p-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="flex flex-col gap-4">
                                    <input type="text" id="position" value={position}
                                           onChange={(e) => setPosition(e.target.value)}
                                           className="input max-w-sm"
                                           required
                                           placeholder="Positions Name"/>
                                    <select id="team" value={team} onChange={(e) => setTeam(e.target.value)}
                                            className="input w-full"
                                            required>
                                        <option value="">Team wählen...</option>
                                        {teams.map((team) => (
                                            <option key={team.teamId} value={team.team}>{team.team}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                            <textarea id="details" value={details} onChange={(e) => setDetails(e.target.value)}
                                      className="textarea max-w-sm"
                                      placeholder="Details"/>
                                </div>
                                <div className="flex flex-col gap-4">
                                    <label htmlFor="funk" className="label cursor-pointer flex flex-row items-center">
                                        <input type="checkbox" id="funk" checked={funk}
                                               onChange={(e) => setFunk(e.target.checked)}
                                               className="checkbox"/>
                                        <span className="label-text">Funk</span>
                                    </label>
                                    <label htmlFor="raeumungsposition"
                                           className="label cursor-pointer flex flex-row items-center">
                                        <input type="checkbox" id="raeumungsposition" checked={raeumungsposition}
                                               onChange={(e) => setRaeumungsposition(e.target.checked)}
                                               className="checkbox"/>
                                        <span className="label-text">Räumungsposition</span>
                                    </label>
                                </div>

                            </div>
                        </div>

                        {team.length > 0 && (
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 my-4">
                                    <AddPosition
                                        label="Freitag früh"
                                        timeTag={freitag1}
                                        setTimeTag={setFreitag1}
                                        mitarbeiter={mitarbeiter.filter(m => m.team === team && (!funk || m.funk === funk) && (!raeumungsposition || m.raeumungsposition === raeumungsposition))}
                                        freitagSlots={[freitag1, freitag2, freitag3, freitag4, freitag5, freitagDauer]}
                                        samstagSlots={[samstag1, samstag2, samstag3, samstag4, samstag5, samstagDauer]}
                                        sonntagSlots={[sonntag1, sonntag2, sonntag3, sonntag4, sonntag5, sonntagDauer]}
                                    />
                                    <AddPosition
                                        label="Freitag mittag"
                                        timeTag={freitag2}
                                        setTimeTag={setFreitag2}
                                        mitarbeiter={mitarbeiter.filter(m => m.team === team && (!funk || m.funk === funk) && (!raeumungsposition || m.raeumungsposition === raeumungsposition))}
                                        freitagSlots={[freitag1, freitag2, freitag3, freitag4, freitag5, freitagDauer]}
                                        samstagSlots={[samstag1, samstag2, samstag3, samstag4, samstag5, samstagDauer]}
                                        sonntagSlots={[sonntag1, sonntag2, sonntag3, sonntag4, sonntag5, sonntagDauer]}
                                    />
                                    <AddPosition
                                        label="Freitag mittag"
                                        timeTag={freitag3}
                                        setTimeTag={setFreitag3}
                                        mitarbeiter={mitarbeiter.filter(m => m.team === team && (!funk || m.funk === funk) && (!raeumungsposition || m.raeumungsposition === raeumungsposition))}
                                        freitagSlots={[freitag1, freitag2, freitag3, freitag4, freitag5, freitagDauer]}
                                        samstagSlots={[samstag1, samstag2, samstag3, samstag4, samstag5, samstagDauer]}
                                        sonntagSlots={[sonntag1, sonntag2, sonntag3, sonntag4, sonntag5, sonntagDauer]}
                                    />
                                    <AddPosition
                                        label="Freitag spät"
                                        timeTag={freitag4}
                                        setTimeTag={setFreitag4}
                                        mitarbeiter={mitarbeiter.filter(m => m.team === team && (!funk || m.funk === funk) && (!raeumungsposition || m.raeumungsposition === raeumungsposition))}
                                        freitagSlots={[freitag1, freitag2, freitag3, freitag4, freitag5, freitagDauer]}
                                        samstagSlots={[samstag1, samstag2, samstag3, samstag4, samstag5, samstagDauer]}
                                        sonntagSlots={[sonntag1, sonntag2, sonntag3, sonntag4, sonntag5, sonntagDauer]}
                                    />
                                    <AddPosition
                                        label="Freitag open end"
                                        timeTag={freitag5}
                                        setTimeTag={setFreitag5}
                                        mitarbeiter={mitarbeiter.filter(m => m.team === team && (!funk || m.funk === funk) && (!raeumungsposition || m.raeumungsposition === raeumungsposition))}
                                        freitagSlots={[freitag1, freitag2, freitag3, freitag4, freitag5, freitagDauer]}
                                        samstagSlots={[samstag1, samstag2, samstag3, samstag4, samstag5, samstagDauer]}
                                        sonntagSlots={[sonntag1, sonntag2, sonntag3, sonntag4, sonntag5, sonntagDauer]}
                                    />
                                    <AddPosition
                                        label="Freitag dauer"
                                        timeTag={freitagDauer}
                                        setTimeTag={setFreitagDauer}
                                        mitarbeiter={mitarbeiter.filter(m => m.team === team && (!funk || m.funk === funk) && (!raeumungsposition || m.raeumungsposition === raeumungsposition))}
                                        freitagSlots={[freitag1, freitag2, freitag3, freitag4, freitag5, freitagDauer]}
                                        samstagSlots={[samstag1, samstag2, samstag3, samstag4, samstag5, samstagDauer]}
                                        sonntagSlots={[sonntag1, sonntag2, sonntag3, sonntag4, sonntag5, sonntagDauer]}
                                    />
                                    <AddPosition
                                        label="Samstag früh"
                                        timeTag={samstag1}
                                        setTimeTag={setSamstag1}
                                        mitarbeiter={mitarbeiter.filter(m => m.team === team && (!funk || m.funk === funk) && (!raeumungsposition || m.raeumungsposition === raeumungsposition))}
                                        freitagSlots={[freitag1, freitag2, freitag3, freitag4, freitag5, freitagDauer]}
                                        samstagSlots={[samstag1, samstag2, samstag3, samstag4, samstag5, samstagDauer]}
                                        sonntagSlots={[sonntag1, sonntag2, sonntag3, sonntag4, sonntag5, sonntagDauer]}
                                    />
                                    <AddPosition
                                        label="Samstag mittag"
                                        timeTag={samstag2}
                                        setTimeTag={setSamstag2}
                                        mitarbeiter={mitarbeiter.filter(m => m.team === team && (!funk || m.funk === funk) && (!raeumungsposition || m.raeumungsposition === raeumungsposition))}
                                        freitagSlots={[freitag1, freitag2, freitag3, freitag4, freitag5, freitagDauer]}
                                        samstagSlots={[samstag1, samstag2, samstag3, samstag4, samstag5, samstagDauer]}
                                        sonntagSlots={[sonntag1, sonntag2, sonntag3, sonntag4, sonntag5, sonntagDauer]}
                                    />
                                    <AddPosition
                                        label="Samstag mittag"
                                        timeTag={samstag3}
                                        setTimeTag={setSamstag3}
                                        mitarbeiter={mitarbeiter.filter(m => m.team === team && (!funk || m.funk === funk) && (!raeumungsposition || m.raeumungsposition === raeumungsposition))}
                                        freitagSlots={[freitag1, freitag2, freitag3, freitag4, freitag5, freitagDauer]}
                                        samstagSlots={[samstag1, samstag2, samstag3, samstag4, samstag5, samstagDauer]}
                                        sonntagSlots={[sonntag1, sonntag2, sonntag3, sonntag4, sonntag5, sonntagDauer]}
                                    />
                                    <AddPosition
                                        label="Samstag abend"
                                        timeTag={samstag4}
                                        setTimeTag={setSamstag4}
                                        mitarbeiter={mitarbeiter.filter(m => m.team === team && (!funk || m.funk === funk) && (!raeumungsposition || m.raeumungsposition === raeumungsposition))}
                                        freitagSlots={[freitag1, freitag2, freitag3, freitag4, freitag5, freitagDauer]}
                                        samstagSlots={[samstag1, samstag2, samstag3, samstag4, samstag5, samstagDauer]}
                                        sonntagSlots={[sonntag1, sonntag2, sonntag3, sonntag4, sonntag5, sonntagDauer]}
                                    />
                                    <AddPosition
                                        label="Samstag open end"
                                        timeTag={samstag5}
                                        setTimeTag={setSamstag5}
                                        mitarbeiter={mitarbeiter.filter(m => m.team === team && (!funk || m.funk === funk) && (!raeumungsposition || m.raeumungsposition === raeumungsposition))}
                                        freitagSlots={[freitag1, freitag2, freitag3, freitag4, freitag5, freitagDauer]}
                                        samstagSlots={[samstag1, samstag2, samstag3, samstag4, samstag5, samstagDauer]}
                                        sonntagSlots={[sonntag1, sonntag2, sonntag3, sonntag4, sonntag5, sonntagDauer]}
                                    />
                                    <AddPosition
                                        label="Samstag dauer"
                                        timeTag={samstagDauer}
                                        setTimeTag={setSamstagDauer}
                                        mitarbeiter={mitarbeiter.filter(m => m.team === team && (!funk || m.funk === funk) && (!raeumungsposition || m.raeumungsposition === raeumungsposition))}
                                        freitagSlots={[freitag1, freitag2, freitag3, freitag4, freitag5, freitagDauer]}
                                        samstagSlots={[samstag1, samstag2, samstag3, samstag4, samstag5, samstagDauer]}
                                        sonntagSlots={[sonntag1, sonntag2, sonntag3, sonntag4, sonntag5, sonntagDauer]}
                                    />
                                    <AddPosition
                                        label="Sonntag früh"
                                        timeTag={sonntag1}
                                        setTimeTag={setSonntag1}
                                        mitarbeiter={mitarbeiter.filter(m => m.team === team && (!funk || m.funk === funk) && (!raeumungsposition || m.raeumungsposition === raeumungsposition))}
                                        freitagSlots={[freitag1, freitag2, freitag3, freitag4, freitag5, freitagDauer]}
                                        samstagSlots={[samstag1, samstag2, samstag3, samstag4, samstag5, samstagDauer]}
                                        sonntagSlots={[sonntag1, sonntag2, sonntag3, sonntag4, sonntag5, sonntagDauer]}
                                    />
                                    <AddPosition
                                        label="Sonntag mittag"
                                        timeTag={sonntag2}
                                        setTimeTag={setSonntag2}
                                        mitarbeiter={mitarbeiter.filter(m => m.team === team && (!funk || m.funk === funk) && (!raeumungsposition || m.raeumungsposition === raeumungsposition))}
                                        freitagSlots={[freitag1, freitag2, freitag3, freitag4, freitag5, freitagDauer]}
                                        samstagSlots={[samstag1, samstag2, samstag3, samstag4, samstag5, samstagDauer]}
                                        sonntagSlots={[sonntag1, sonntag2, sonntag3, sonntag4, sonntag5, sonntagDauer]}
                                    />
                                    <AddPosition
                                        label="Sonntag mittag"
                                        timeTag={sonntag3}
                                        setTimeTag={setSonntag3}
                                        mitarbeiter={mitarbeiter.filter(m => m.team === team && (!funk || m.funk === funk) && (!raeumungsposition || m.raeumungsposition === raeumungsposition))}
                                        freitagSlots={[freitag1, freitag2, freitag3, freitag4, freitag5, freitagDauer]}
                                        samstagSlots={[samstag1, samstag2, samstag3, samstag4, samstag5, samstagDauer]}
                                        sonntagSlots={[sonntag1, sonntag2, sonntag3, sonntag4, sonntag5, sonntagDauer]}
                                    />
                                    <AddPosition
                                        label="Sonntag abend"
                                        timeTag={sonntag4}
                                        setTimeTag={setSonntag4}
                                        mitarbeiter={mitarbeiter.filter(m => m.team === team && (!funk || m.funk === funk) && (!raeumungsposition || m.raeumungsposition === raeumungsposition))}
                                        freitagSlots={[freitag1, freitag2, freitag3, freitag4, freitag5, freitagDauer]}
                                        samstagSlots={[samstag1, samstag2, samstag3, samstag4, samstag5, samstagDauer]}
                                        sonntagSlots={[sonntag1, sonntag2, sonntag3, sonntag4, sonntag5, sonntagDauer]}
                                    />
                                    <AddPosition
                                        label="Sonntag open end"
                                        timeTag={sonntag5}
                                        setTimeTag={setSonntag5}
                                        mitarbeiter={mitarbeiter.filter(m => m.team === team && (!funk || m.funk === funk) && (!raeumungsposition || m.raeumungsposition === raeumungsposition))}
                                        freitagSlots={[freitag1, freitag2, freitag3, freitag4, freitag5, freitagDauer]}
                                        samstagSlots={[samstag1, samstag2, samstag3, samstag4, samstag5, samstagDauer]}
                                        sonntagSlots={[sonntag1, sonntag2, sonntag3, sonntag4, sonntag5, sonntagDauer]}
                                    />
                                    <AddPosition
                                        label="Sonntag dauer"
                                        timeTag={sonntagDauer}
                                        setTimeTag={setSonntagDauer}
                                        mitarbeiter={mitarbeiter.filter(m => m.team === team && (!funk || m.funk === funk) && (!raeumungsposition || m.raeumungsposition === raeumungsposition))}
                                        freitagSlots={[freitag1, freitag2, freitag3, freitag4, freitag5, freitagDauer]}
                                        samstagSlots={[samstag1, samstag2, samstag3, samstag4, samstag5, samstagDauer]}
                                        sonntagSlots={[sonntag1, sonntag2, sonntag3, sonntag4, sonntag5, sonntagDauer]}
                                    />
                                </div>
                        )}
                        <div className="flex justify-end gap-2 mt-4">
                            <button type="button" className="btn" onClick={onClose}>Abbrechen</button>
                            <button type="submit"
                                    className="btn btn-primary">{initialData ? 'Speichern' : 'Hinzufügen'}</button>
                        </div>
                    </form>

                </div>
            </div>
        </div>
    );
};

export default AddEditPositionsModal;