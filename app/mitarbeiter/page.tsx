'use client';

import React, { useEffect, useState } from "react";
import { deleteDoc } from "@firebase/firestore";
import {db} from "@/app/lib/firebase";
import AddEditMitarbeiterModal from "@/app/mitarbeiter/AddEditMitarbeiter";
import { doc } from "firebase/firestore";
import getMitarbeiter, { Mitarbeiter } from "@/app/lib/getMitarbeiter";
import getTeams, { Teams } from "@/app/lib/getTeams";
import DeleteConfirmationModal from "@/app/components/DeleteConfirmationModal";
import useAuth from "@/app/login/getAuth";

export default function Page() {
    useAuth();

    const [mitarbeiter, setMitarbeiter] = useState<Mitarbeiter[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [searchTermVerfuegbar, setSearchTermVerfuegbar] = useState('');
    const [selectedTeam, setSelectedTeam] = useState('');
    const [filterExtraschicht, setFilterExtraschicht] = useState(false);
    const [filterFunk, setFilterFunk] = useState(false);
    const [filterRaeumungsposition, setFilterRaeumungsposition] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingMitarbeiter, setEditingMitarbeiter] = useState<Mitarbeiter | undefined>(undefined);
    const [teams, setTeams] = useState<Teams[]>([]);
    const [isDeleteConfirmationOpen, setIsDeleteConfirmationOpen] = useState(false);
    const [mitarbeiterToDelete, setMitarbeiterToDelete] = useState<Mitarbeiter | null>(null);

    useEffect(() => {

        getTeams((fetchedTeams) => {
            setTeams(fetchedTeams);
        });
        getMitarbeiter((fetchedMitarbeiter) => {
            setMitarbeiter(fetchedMitarbeiter);
        });
    }, []);

    useEffect(() => {
        console.log(mitarbeiter);
    }, [mitarbeiter]);

    const filteredMitarbeiter = mitarbeiter.filter(item => {
        const normalizedName = item.name ? item.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : '';
        const normalizedSearchTerm = searchTerm.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const normalizedVerfuegbareSchichten = item.verfuegbareSchichten
            ? item.verfuegbareSchichten.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            : '';
        const normalizedSearchTermVerfuegbar = searchTermVerfuegbar.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

        return (
            (selectedTeam ? item.team === selectedTeam : true) &&
            (filterExtraschicht ? item.extraschicht : true) &&
            (filterFunk ? item.funk : true) &&
            (filterRaeumungsposition ? item.raeumungsposition : true) &&
            (normalizedName.toLowerCase().includes(normalizedSearchTerm.toLowerCase())) &&
            (normalizedVerfuegbareSchichten.toLowerCase().includes(normalizedSearchTermVerfuegbar.toLowerCase()))
        );
    });

    const openModal = () => {
        setEditingMitarbeiter(undefined);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingMitarbeiter(undefined);
    };

    const handleEdit = (mitarbeiterItem: Mitarbeiter) => {
        setEditingMitarbeiter(mitarbeiterItem);
        setIsModalOpen(true);
    };

    const handleMitarbeiterAdded = (newMitarbeiter: Mitarbeiter) => {
        setMitarbeiter(prevMitarbeiter => [...prevMitarbeiter, newMitarbeiter]);
    };

    const handleMitarbeiterUpdated = (updatedMitarbeiter: Mitarbeiter) => {
        setMitarbeiter(prevMitarbeiter =>
            prevMitarbeiter.map(m => (m.id === updatedMitarbeiter.id ? updatedMitarbeiter : m))
        );
    }

    const handleDelete = async () => {
        if (mitarbeiterToDelete?.mitarbeiterId) {
            try {
                // Löschen des Mitarbeiters mit einer gültigen ID
                await deleteDoc(doc(db, 'mitarbeiter', mitarbeiterToDelete.mitarbeiterId));

                // Lokalen Zustand aktualisieren, indem der Mitarbeiter entfernt wird
                setMitarbeiter(prevMitarbeiter =>
                    prevMitarbeiter.filter(m => m.mitarbeiterId !== mitarbeiterToDelete.mitarbeiterId)
                );

                console.log('Mitarbeiter erfolgreich gelöscht!');
            } catch (error) {
                console.error('Fehler beim Löschen des Mitarbeiters:', error);
            } finally {
                setIsDeleteConfirmationOpen(false);
                setMitarbeiterToDelete(null);
            }
        } else {
            console.error('Keine gültige Mitarbeiter-ID zum Löschen vorhanden');
        }
    };



    return (
        <div className="p-4 bg-base-200">
            <button className="btn btn-primary my-4" onClick={openModal}>Neuen Mitarbeiter hinzufügen</button>
            <div className="">
                <table className="table">
                    <thead>
                    <tr className="items-center border-0 bg-base-300/20 *:first:rounded-s-md *:last:rounded-e-md">
                        <th className="max-w-32 truncate"><input type="search" className="input" placeholder="Name" id="leadingIconDefault"
                                   value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                        </th>
                        <th className="max-w-16 truncate"><select value={selectedTeam} className="input w-full" onChange={(e) => setSelectedTeam(e.target.value)}>
                            <option value="" >Teams</option>
                            {teams.map((team) => (
                                <option key={team.teamId} value={team.team}>{team.team}</option>
                            ))}
                        </select></th>
                        <th className="max-w-16 truncate"><label>
                            <input className="checkbox mr-2 bg-white" type="checkbox" checked={filterExtraschicht}
                                   onChange={() => setFilterExtraschicht(!filterExtraschicht)} />
                            Extraschicht
                        </label></th>
                        <th className="max-w-16 truncate"><label>
                            <input className="checkbox mr-2  bg-white" type="checkbox" checked={filterFunk}
                                   onChange={() => setFilterFunk(!filterFunk)} />
                            Funk
                        </label></th>
                        <th className="max-w-16 truncate"><label>
                            <input className="checkbox mr-2  bg-white" type="checkbox" checked={filterRaeumungsposition}
                                   onChange={() => setFilterRaeumungsposition(!filterRaeumungsposition)} />
                            Räumungsposition
                        </label></th>
                        <th className="max-w-32 truncate"><input type="search" className="input" placeholder="Verfügbar" id="leadingIconDefault"
                                   value={searchTermVerfuegbar}
                                   onChange={(e) => setSearchTermVerfuegbar(e.target.value)} />
                        </th>
                        <th className="max-w-32 truncate">Details</th>
                        <th className="max-w-16 truncate">Aktion</th>
                    </tr>
                    </thead>
                    <tbody>
                    {filteredMitarbeiter.map((mitarbeiterItem) => (
                        <tr key={mitarbeiterItem.name} className="row-hover" >
                            <td className="max-w-32 truncate">{mitarbeiterItem.name}</td>
                            <td className="truncate">{mitarbeiterItem.team}</td>
                            <td className="truncate" >{mitarbeiterItem.extraschicht ? 'Ja' : ''}</td>
                            <td className="truncate">{mitarbeiterItem?.funk && (
                                <span className="icon-[tabler--headset] size-5"></span>
                            )}</td>
                            <td className="truncate">{mitarbeiterItem?.raeumungsposition && (
                                <span className="icon-[tabler--alert-triangle] size-5"></span>
                            )}</td>
                            <td className="max-w-32 truncate">{mitarbeiterItem.verfuegbareSchichten}</td>
                            <td className="max-w-32 truncate">{mitarbeiterItem.details}</td>
                            <td className="truncate">
                                <button className="btn btn-circle btn-text btn-sm" aria-label="Mitarbeiter bearbeiten"
                                        onClick={() => handleEdit(mitarbeiterItem)}>
                                    <span className="icon-[tabler--pencil] size-5"></span>
                                </button>
                                <button
                                    className="btn btn-circle btn-text btn-sm"
                                    aria-label="Löschen"
                                    onClick={() => {
                                        setMitarbeiterToDelete(mitarbeiterItem);
                                        setIsDeleteConfirmationOpen(true);
                                    }}
                                >
                                    <span className="icon-[tabler--trash] size-5"></span>
                                </button>
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>

                {/*
                <div className="grid lg:grid-cols-6 gap-4 mt-4">
                    {filteredMitarbeiter.map((mitarbeiterItem) => (
                        <div className="card group hover:shadow-sm sm:max-w-sm flex flex-col"
                             key={mitarbeiterItem.mitarbeiterId}>
                            <div className="flex flex-col bg-base-300/10 rounded-t-lg p-4 text-xl font-bold">
                                <h5 className="card-title">{mitarbeiterItem.name}</h5>
                                <div className="flex justify-end gap-2 items-center">
                                    <p className="mr-auto">{mitarbeiterItem.team}</p>
                                    {mitarbeiterItem?.funk && (
                                        <span className="icon-[tabler--headset] size-5"></span>
                                    )}
                                    {mitarbeiterItem?.raeumungsposition && (
                                        <span className="icon-[tabler--alert-triangle] size-5"></span>
                                    )}
                                </div>
                            </div>

                            <div className="p-4 flex-grow overflow-auto max-h-[27vh]">
                                <h6>Verfügbare Schichten:</h6>
                                    <div>
                                        {mitarbeiterItem.verfuegbareSchichten.split(';').map((schicht, index) => (
                                            <span key={index}
                                                 className="badge badge-soft badge-secondary mr-2 mb-2">{schicht}</span>

                                        ))}
                                    </div>
                                {mitarbeiterItem.details && (
                                    <div className="mb-4">
                                        <h6 className="mt-4">Details:</h6>
                                        <p className="textarea">{mitarbeiterItem.details}</p>
                                    </div>
                                )}
                            </div>

                            <div className="card-actions flex justify-end items-center mt-auto p-2">
                                <button
                                    className="btn btn-circle btn-text btn-sm"
                                    aria-label="Mitarbeiter bearbeiten"
                                    onClick={() => handleEdit(mitarbeiterItem)}
                                >
                                    <span className="icon-[tabler--pencil] size-5"></span>
                                </button>
                                <button
                                    className="btn btn-circle btn-text btn-sm"
                                    aria-label="Löschen"
                                    onClick={() => {
                                        setMitarbeiterToDelete(mitarbeiterItem);
                                        setIsDeleteConfirmationOpen(true);
                                    }}
                                >
                                    <span className="icon-[tabler--trash] size-5"></span>
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
                */}

            </div>
            <AddEditMitarbeiterModal
                isOpen={isModalOpen}
                onClose={closeModal}
                initialData={editingMitarbeiter}
                onMitarbeiterAdded={handleMitarbeiterAdded}
                onMitarbeiterUpdated={handleMitarbeiterUpdated}
            />

            <DeleteConfirmationModal
                isOpen={isDeleteConfirmationOpen}
                onClose={() => setIsDeleteConfirmationOpen(false)}
                onConfirm={handleDelete}
                message={`Möchtest du den Mitarbeiter ${mitarbeiterToDelete?.name} wirklich löschen?`}
                itemName={mitarbeiterToDelete?.name || 'Unbekannter Mitarbeiter'} // Dynamischer Name des Mitarbeiters
            />
        </div>
    );
}
