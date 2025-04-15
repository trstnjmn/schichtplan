'use client';

import React, { useEffect, useState } from "react";
import { deleteDoc, collection, getDocs } from "@firebase/firestore";
import { auth, db } from "@/app/lib/firebase";
import { doc } from "firebase/firestore";
import getMitarbeiter from "@/app/lib/getMitarbeiter";
import { Mitarbeiter } from "@/app/lib/types";
import { useRouter } from "next/navigation";
import AddEditMitarbeiterModal from "@/app/components/AddEditMitarbeiter";
import TeamFilter from "@/app/components/TeamFilter";
import { CardHeader } from "@/app/components/CardHeader";
import SearchInput from "@/app/components/SearchInput";
import ImportCSVToFirebase from "@/app/components/ImportCSVToFirebase";

export default function MitarbeiterSeite() {
    const [mitarbeiter, setMitarbeiter] = useState<Mitarbeiter[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [searchTermVerfuegbar, setSearchTermVerfuegbar] = useState('');
    const [filterExtraschicht, setFilterExtraschicht] = useState(false);
    const [filterFunk, setFilterFunk] = useState(false);
    const [filterRaeumungsposition, setFilterRaeumungsposition] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingMitarbeiter, setEditingMitarbeiter] = useState<Mitarbeiter | undefined>(undefined);
    const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>('');
    const [isDeletingAll, setIsDeletingAll] = useState(false);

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

        return () => unsubscribe();
    }, [router]);

    useEffect(() => {
        getMitarbeiter((fetchedMitarbeiter) => {
            setMitarbeiter(fetchedMitarbeiter);
        });
        const savedTeamFilter = sessionStorage.getItem('selectedTeam');
        if (savedTeamFilter) {
            setTeamFilterPositionen(savedTeamFilter);
        }
    }, []);

    const filteredMitarbeiter = mitarbeiter.filter(item => {
        const normalizedName = item.name ? item.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : '';
        const normalizedSearchTerm = searchTerm.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const normalizedVerfuegbareSchichten = item.verfuegbareSchichten
            ? item.verfuegbareSchichten.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            : '';
        const normalizedSearchTermVerfuegbar = searchTermVerfuegbar.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

        return (
            (teamFilterPositionen ? item.team === teamFilterPositionen : true) &&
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

    const handleDeleteAll = async () => {
        if (window.confirm('Bist du sicher, dass du **alle** Mitarbeiter löschen möchtest? Diese Aktion ist unwiderruflich!')) {
            setIsDeletingAll(true);
            try {
                const mitarbeiterCollectionRef = collection(db, 'mitarbeiter');
                const snapshot = await getDocs(mitarbeiterCollectionRef);
                const deletePromises = snapshot.docs.map(docSnapshot => deleteDoc(doc(db, 'mitarbeiter', docSnapshot.id)));
                await Promise.all(deletePromises);
                setMitarbeiter([]);
                console.log('Alle Mitarbeiter erfolgreich gelöscht!');
            } catch (error) {
                console.error('Fehler beim Löschen aller Mitarbeiter:', error);
            } finally {
                setIsDeletingAll(false);
            }
        }
    };


    return (
        <div className="p-4 bg-base-200">
            <div className="flex flex-col md:flex-row md:items-center mb-4 gap-4">
                <div>
                    <button className="btn btn-primary my-4" onClick={openModal}>Neuen Mitarbeiter hinzufügen
                    </button>
                </div>
                <div>
                    <ImportCSVToFirebase />
                </div>
                <div>
                    <button
                        className="btn btn-error my-4"
                        onClick={handleDeleteAll}
                        disabled={isDeletingAll || mitarbeiter.length === 0}
                    >
                        {isDeletingAll ? <span className="loading loading-spinner loading-sm"></span> : 'Alle Mitarbeiter löschen'}
                    </button>
                </div>
            </div>
            <div className="flex flex-col md:flex-row md:items-center mb-4 gap-4">
                <SearchInput
                    searchTerm={searchTerm}
                    setSearchTerm={setSearchTerm}
                    placeholder="Ordner suchen ..."
                />
                <SearchInput
                    searchTerm={searchTermVerfuegbar}
                    setSearchTerm={setSearchTermVerfuegbar}
                    placeholder="Schicht suchen ..."
                />
                <TeamFilter
                    filterValue={teamFilterPositionen}
                    onChange={setTeamFilterPositionen}
                />
                <div className="flex md:flex-row gap-4">
                    <label className="flex flex-row">
                        <input className="checkbox mr-2 bg-white" type="checkbox" checked={filterExtraschicht}
                               onChange={() => setFilterExtraschicht(!filterExtraschicht)}/>Extraschicht</label>
                    <label className="flex flex-row">
                        <input className="checkbox mr-2  bg-white" type="checkbox" checked={filterFunk}
                               onChange={() => setFilterFunk(!filterFunk)}/>
                        Funk
                    </label>

                    <label className="flex flex-row">
                        <input className="checkbox mr-2  bg-white" type="checkbox" checked={filterRaeumungsposition}
                               onChange={() => setFilterRaeumungsposition(!filterRaeumungsposition)}/>
                        Räumungsposition
                    </label>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {filteredMitarbeiter.map((mitarbeiterItem) => (
                    <div key={mitarbeiterItem.mitarbeiterId} className="card">
                        <CardHeader item={mitarbeiterItem}/>
                        <div className="card-actions justify-end items-center px-4 py-2">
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
                        </div>
                        {mitarbeiterItem.details && (
                            <div className="p-4">
                                <p><strong>Info:</strong></p>
                                <p>{mitarbeiterItem.details}</p>
                            </div>
                        )}

                    </div>
                ))}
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