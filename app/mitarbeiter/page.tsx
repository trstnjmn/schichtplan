'use client';

import React, { useEffect, useState } from "react";
import { deleteDoc } from "@firebase/firestore";
import {auth, db} from "@/app/lib/firebase";
import { doc } from "firebase/firestore";
import getMitarbeiter from "@/app/lib/getMitarbeiter";
import getTeams from "@/app/lib/getTeams";
import { Mitarbeiter, Teams } from "@/app/lib/types";
import {TeamHeader, TeamIcon} from "@/app/components/Icons";
import {getAuth} from "@firebase/auth";
import {useRouter} from "next/navigation";
import AddEditMitarbeiterModal from "@/app/components/AddEditMitarbeiter";

export default function MitarbeiterSeite() {
    const user = getAuth();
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

    const router = useRouter();

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((user) => {
            if (!user) {
                console.log("Benutzer nicht authentifiziert (Client-Seite Home)");
                router.push('/login');
            } else {
                console.log("Benutzer authentifiziert (Client-Seite Home):", user);
            }
        });

        // Cleanup-Funktion, um den Listener zu entfernen, wenn die Komponente unmounted wird
        return () => unsubscribe();
    }, [router]);

    useEffect(() => {
        getTeams((fetchedTeams) => {
            setTeams(fetchedTeams);
        });
        getMitarbeiter((fetchedMitarbeiter) => {
            setMitarbeiter(fetchedMitarbeiter);
        });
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
            prevMitarbeiter.map(m => (m.mitarbeiterId === updatedMitarbeiter.mitarbeiterId ? updatedMitarbeiter : m))
        );
    }

    const handleDelete = async (mitarbeiterToDelete: Mitarbeiter) => {
        if (mitarbeiterToDelete?.mitarbeiterId) {
            if (window.confirm(`Möchtest du den Mitarbeiter ${mitarbeiterToDelete.name} wirklich löschen?`)) {
                try {
                    await deleteDoc(doc(db, 'mitarbeiter', mitarbeiterToDelete.mitarbeiterId));
                    setMitarbeiter(prevMitarbeiter => prevMitarbeiter.filter(m => m.mitarbeiterId !== mitarbeiterToDelete.mitarbeiterId));
                    console.log('Mitarbeiter erfolgreich gelöscht!');
                } catch (error) {
                    console.error('Fehler beim Löschen des Mitarbeiters:', error);
                }
            }
        } else {
            console.error('Keine gültige Mitarbeiter-ID zum Löschen vorhanden');
        }
    };

    return (
        <div className="p-4 bg-base-200">
            {user && (
                <button className="btn btn-primary my-4" onClick={openModal}>Neuen Mitarbeiter hinzufügen</button>
            )}
            <div className="">
                <div className="flex flex-row items-center mb-4 gap-4">
                    <div>
                        <input type="search" className="input" placeholder="Name"
                               id="leadingIconDefault"
                               value={searchTerm}
                               onChange={(e) => setSearchTerm(e.target.value)}/>
                    </div>
                    <div>
                        <select value={selectedTeam} className="input w-full"
                                onChange={(e) => setSelectedTeam(e.target.value)}>
                            <option value="">Teams</option>
                            {teams.map((team) => (
                                <option key={team.teamId} value={team.team}>{team.team}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <input type="search" className="input" placeholder="Verfügbar"
                               id="leadingIconDefault"
                               value={searchTermVerfuegbar}
                               onChange={(e) => setSearchTermVerfuegbar(e.target.value)}/>
                    </div>
                    <div>
                        <label>
                            <input className="checkbox mr-2 bg-white" type="checkbox" checked={filterExtraschicht}
                                   onChange={() => setFilterExtraschicht(!filterExtraschicht)}/>Extraschicht</label>
                    </div>
                    <div>
                        <label>
                            <input className="checkbox mr-2  bg-white" type="checkbox" checked={filterFunk}
                                   onChange={() => setFilterFunk(!filterFunk)}/>
                            Funk
                        </label>
                    </div>
                    <div>
                        <label>
                            <input className="checkbox mr-2  bg-white" type="checkbox" checked={filterRaeumungsposition}
                                   onChange={() => setFilterRaeumungsposition(!filterRaeumungsposition)}/>
                            Räumungsposition
                        </label>
                    </div>

                </div>
                <table className="table">
                    <thead>
                    <tr className="items-center border-0 bg-base-300/20 *:first:rounded-s-md *:last:rounded-e-md">
                        <th className="max-w-32 truncate">Name</th>
                        <th className="max-w-16 truncate">Team</th>
                        <th className="max-w-32 truncate">Einsetzbar</th>
                        <th className="max-w-32 truncate">Verfügbar</th>
                        <th className="max-w-32 truncate">Details</th>
                        <th className="max-w-16 truncate">Aktion</th>
                    </tr>
                    </thead>
                    <tbody>
                    {filteredMitarbeiter.map((mitarbeiterItem) => (
                        <tr key={mitarbeiterItem.mitarbeiterId} className="row-hover">
                            <td className="max-w-32 truncate">{mitarbeiterItem.name}</td>
                            <td className="flex flex-row gap-4 items-center">
                                <TeamIcon team={mitarbeiterItem.team}/>
                                <TeamHeader teamHeader={mitarbeiterItem.team}/>
                            </td>
                            <td>{
                                mitarbeiterItem.extraschicht && (
                                    <span className="icon-[tabler--clock-plus] size-5 mr-2" title="Extraschicht"></span>)}
                                {mitarbeiterItem?.funk && (
                                    <span className="icon-[tabler--headset] size-5 text-green-600 mr-2"
                                          title="Funk"></span>
                                )}
                                {mitarbeiterItem?.raeumungsposition && (
                                    <span className="icon-[tabler--alert-triangle] size-5 text-orange-600"
                                          title="Räumungsordner"></span>
                                )}
                            </td>
                            <td className="max-w-32 truncate">{mitarbeiterItem.verfuegbareSchichten}</td>
                            <td className="max-w-32 truncate">{mitarbeiterItem.details}</td>
                            <td className="truncate">
                                <button className="btn btn-circle btn-text btn-sm" aria-label="Mitarbeiter bearbeiten"
                                        title="Mitarbeiter bearbeiten"
                                        onClick={() => handleEdit(mitarbeiterItem)}>
                                    <span className="icon-[tabler--pencil] size-5"></span>
                                </button>
                                <button
                                    className="btn btn-circle btn-text btn-sm"
                                    aria-label="Löschen"
                                    title="Löschen"
                                    onClick={() => handleDelete(mitarbeiterItem)}
                                >
                                    <span className="icon-[tabler--trash] size-5"></span>
                                </button>
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>

            </div>
            <AddEditMitarbeiterModal
                isOpen={isModalOpen}
                onClose={closeModal}
                initialData={editingMitarbeiter}
                onMitarbeiterAdded={handleMitarbeiterAdded}
                onMitarbeiterUpdated={handleMitarbeiterUpdated}
            />
        </div>
    );
}