'use client';

import React, { useState, useEffect } from 'react';
import { db } from '@/app/lib/firebase';
import { doc, addDoc, updateDoc, collection } from 'firebase/firestore';
import getTeams, { Teams } from "@/app/lib/getTeams";
import getMitarbeiter, {Mitarbeiter} from "@/app/lib/getMitarbeiter";
import {Positionen, positionsTage, Tag} from "@/app/lib/getPositionen";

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
    }, []);



    if (!isOpen) {
        return null;
    }

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center">
            <div className="bg-base-200 w-full  rounded-lg shadow-base-300/20 shadow-sm m-4">
                <h1 className="bg-base-300/10 rounded-t-lg p-4 text-xl font-bold">{initialData ? 'Positionen bearbeiten' : 'Neuen Positionen hinzufügen'}</h1>
                <div className="w-full p-4 overflow-auto max-h-[90vh]">
                <form onSubmit={handleSubmit} >
                    <div className="card p-4">
                    <div className="grid grid-cols-1 md:grid-cols-5 lg:grid-col-5 gap-4">
                        <div>
                            <input type="text" id="position" value={position}
                                   onChange={(e) => setPosition(e.target.value)}
                                   className="input max-w-sm"
                                   required
                                   placeholder="Positions Name"/>
                        </div>
                        <div>
                            <select id="team" value={team} onChange={(e) => setTeam(e.target.value)}
                                    className="input w-full">
                                <option value="">Team wählen...</option>
                                {teams.map((team) => (
                                    <option key={team.teamId} value={team.team}>{team.team}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="funk" className="label cursor-pointer flex flex-row items-center">
                                <input type="checkbox" id="funk" checked={funk}
                                       onChange={(e) => setFunk(e.target.checked)}
                                       className="checkbox"/>
                                <span className="label-text">Funk</span>
                            </label>
                        </div>
                        <div>
                            <label htmlFor="raeumungsposition"
                                   className="label cursor-pointer flex flex-row items-center">
                                <input type="checkbox" id="raeumungsposition" checked={raeumungsposition}
                                       onChange={(e) => setRaeumungsposition(e.target.checked)}
                                       className="checkbox"/>
                                <span className="label-text">Räumungsposition</span>
                            </label>
                        </div>
                        <div>
                            <textarea id="details" value={details} onChange={(e) => setDetails(e.target.value)}
                                      className="textarea max-w-sm"
                                      placeholder="Details"/>
                        </div>
                    </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-5 lg:grid-col-5 gap-4 my-4">
                        {positionsTage.map((tag, index) => (
                            <div key={index} className="card p-4">
                                <label htmlFor={`${tag.id}_von`} className="text-lg label-text">{tag.label}</label>
                                <div className="flex flex-row gap-4">
                                    <input
                                        type="time"
                                        id={`${tag.id}_von`}
                                        value={eval(tag.id).von}
                                        onChange={(e) => eval(`set${tag.id.charAt(0).toUpperCase() + tag.id.slice(1)}`)({
                                            ...eval(tag.id),
                                            von: e.target.value
                                        })}
                                        className="input w-full"
                                        placeholder="Uhrzeit von"
                                    />
                                    <input
                                        type="time"
                                        id={`${tag.id}_bis`}
                                        value={eval(tag.id).bis}
                                        onChange={(e) => eval(`set${tag.id.charAt(0).toUpperCase() + tag.id.slice(1)}`)({
                                            ...eval(tag.id),
                                            bis: e.target.value
                                        })}
                                        className="input w-full"
                                        placeholder="Uhrzeit bis"
                                    />
                                    <label htmlFor="funk" className="label cursor-pointer flex flex-row items-center">
                                        <input type="checkbox" id={`${tag.id}_pause`} checked={eval(tag.id).pause}
                                               onChange={(e) => eval(`set${tag.id.charAt(0).toUpperCase() + tag.id.slice(1)}`)({
                                                   ...eval(tag.id),
                                                   pause: e.target.value
                                               })}
                                               className="checkbox"/>
                                        <span className="label-text">Pause</span>
                                    </label>
                                </div>
                                <select id={`${tag.id}_mitarbeiter`} value={eval(tag.id).mitarbeiter}
                                        onChange={(e) => eval(`set${tag.id.charAt(0).toUpperCase() + tag.id.slice(1)}`)({
                                            ...eval(tag.id),
                                            mitarbeiter: e.target.value
                                        })}
                                        className="input w-full mt-4">
                                    <option value="">Mitarbeiter wählen...</option>
                                    {mitarbeiter.map((mitarbeiter: Mitarbeiter) => (
                                        <option key={mitarbeiter.mitarbeiterId}
                                                value={mitarbeiter.name}>{mitarbeiter.name}</option>
                                    ))}
                                </select>
                            </div>
                        ))}
                    </div>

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