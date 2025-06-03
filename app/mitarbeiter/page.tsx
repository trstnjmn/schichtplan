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
import SearchInput from "@/app/components/SearchInput";
import ImportCSVToFirebase from "@/app/components/ImportCSVToFirebase";
import Pagination from "@/app/components/Pagination";
import {ExtraSchichtIcon, FunkIcon, RaeumungspositionIcon, TeamHeader} from "@/app/components/Icons"; // Importiere die Pagination-Komponente

const ITEMS_PER_PAGE = 24; // Definiere die Anzahl der Elemente pro Seite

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
    const [currentPage, setCurrentPage] = useState(1);

    const router = useRouter();

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged((user) => {
            if (!user) {
                router.push('/login');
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

    const filteredMitarbeiter = mitarbeiter
        .filter(item => {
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
        })
        .sort((a, b) => {
            const nameA = a.name ? a.name.toLowerCase() : '';
            const nameB = b.name ? b.name.toLowerCase() : '';
            return nameA.localeCompare(nameB);
        });

    // Funktion, um die aktuelle Seite zu ändern und nach oben zu scrollen
    const paginate = (pageNumber: number) => {
        setCurrentPage(pageNumber);
        window.scrollTo({ top: 0, behavior: 'smooth' }); // Füge diese Zeile hinzu
    };

    // Indizes der Mitarbeiter für die aktuelle Seite berechnen
    const indexOfLastItem = currentPage * ITEMS_PER_PAGE;
    const indexOfFirstItem = indexOfLastItem - ITEMS_PER_PAGE;
    const currentMitarbeiter = filteredMitarbeiter.slice(indexOfFirstItem, indexOfLastItem);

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
        setCurrentPage(1); // Nach dem Hinzufügen zur ersten Seite zurückkehren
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
                    // Nach dem Löschen die aktuelle Seite neu bewerten, um leere Seiten zu vermeiden
                    if (currentMitarbeiter.length === 1 && currentPage > 1) {
                        setCurrentPage(currentPage - 1);
                    }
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
                setCurrentPage(1); // Nach dem Löschen aller zur ersten Seite zurückkehren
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
            <div className="flex flex-wrap items-center mb-4 gap-4">
                <div>
                    <button className="btn btn-primary" onClick={openModal}>Neuen Mitarbeiter hinzufügen
                    </button>
                </div>
                <div>
                    <ImportCSVToFirebase/>
                </div>
                <div>
                    <button
                        className="btn btn-error my-4"
                        onClick={handleDeleteAll}
                        disabled={isDeletingAll || mitarbeiter.length === 0}
                    >
                        {isDeletingAll ?
                            <span className="loading loading-spinner loading-sm"></span> : 'Alle Mitarbeiter löschen'}
                    </button>
                </div>
            </div>
            <div className="flex flex-wrap items-center mb-4 gap-4">
                <SearchInput
                    searchTerm={searchTerm}
                    setSearchTerm={setSearchTerm}
                    placeholder="Name suchen ..."
                />
                <SearchInput
                    searchTerm={searchTermVerfuegbar}
                    setSearchTerm={setSearchTermVerfuegbar}
                    placeholder="verfügbare Schichten suchen ..."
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

            {/*
                <>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        {currentMitarbeiter.map((mitarbeiterItem) => (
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
                            </div>
                        ))}
                    </div>
                </>
            */}

                    <div className="rounded-lg pb-2 bg-white hidden md:block">
                        <div className="overflow-x-auto mt-2 w-full">
                            <table className="table-striped table">
                                <thead>
                                    <tr className="border-0 bg-base-300/20 *:first:rounded-s-md *:last:rounded-e-md">
                                    <th>Name</th>
                                    <th>Einsatz</th>
                                    <th>Verfügbare Schichten</th>
                                    <th>Aktionen</th>
                                </tr>
                                </thead>
                                <tbody>
                                {currentMitarbeiter.map((mitarbeiterItem) => (
                                    <tr key={mitarbeiterItem.mitarbeiterId}>
                                        <td className="text-xl font-bold">{mitarbeiterItem.name}</td>
                                        <td>
                                            <div className="flex flex-row items-center gap-1 mb-2">
                                                <TeamHeader teamHeader={mitarbeiterItem.team}/>
                                                {mitarbeiterItem.extraschicht && <ExtraSchichtIcon/>}
                                                {mitarbeiterItem.funk && <FunkIcon/>}
                                                {mitarbeiterItem.raeumungsposition && <RaeumungspositionIcon/>}
                                            </div>
                                        </td>
                                        <td className="">
                                            {(() => {
                                                const schichten = mitarbeiterItem.verfuegbareSchichten?.split(';')
                                                    .map(s => s.trim())
                                                    .filter(s => s !== '');

                                                const groupedSchichten: { [key: string]: string[] } = {};

                                                schichten?.forEach(schicht => {
                                                    const tag = schicht.split(' ')[0]; // Annahme: Der erste Teil ist der Tag
                                                    if (groupedSchichten[tag]) {
                                                        groupedSchichten[tag].push(schicht);
                                                    } else {
                                                        groupedSchichten[tag] = [schicht];
                                                    }
                                                });

                                                return Object.entries(groupedSchichten).map(([tag, schichtListe]) => (
                                                    <div key={tag} className="mb-2">
                                                        {schichtListe.join(', ')}
                                                    </div>
                                                ));
                                            })()}
                                        </td>
                                        <td>
                                            <button className="btn btn-circle btn-text btn-sm"
                                                    aria-label="Mitarbeiter bearbeiten"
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
                    </div>
                    <div className="rounded-lg pb-2 bg-white md:hidden">
                        <div className="overflow-x-auto mt-2 w-full">
                            <table className="table-striped table">
                                <thead>
                                <tr className="border-0 bg-base-300/20 *:first:rounded-s-md *:last:rounded-e-md">
                                    <th>Mitarbeiter</th>
                                </tr>
                                </thead>
                                <tbody>
                                {currentMitarbeiter.map((mitarbeiterItem) => (
                                    <tr key={mitarbeiterItem.mitarbeiterId} className="items-center">
                                        <td>
                                            <div className="flex flex-row items-center gap-1 mb-1">
                                                <p className="text-xl font-bold">{mitarbeiterItem.name}</p>
                                                <div className="flex flex-row gap-1 ml-4">
                                                    <button className="btn btn-circle btn-text btn-sm"
                                                            aria-label="Mitarbeiter bearbeiten"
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
                                            </div>
                                            <div className="flex flex-row items-center gap-1 mb-2">
                                                <TeamHeader teamHeader={mitarbeiterItem.team}/>
                                                {mitarbeiterItem.extraschicht && <ExtraSchichtIcon/>}
                                                {mitarbeiterItem.funk && <FunkIcon/>}
                                                {mitarbeiterItem.raeumungsposition && <RaeumungspositionIcon/>}
                                            </div>
                                            {(() => {
                                                const schichten = mitarbeiterItem.verfuegbareSchichten?.split(';')
                                                    .map(s => s.trim())
                                                    .filter(s => s !== '');

                                                const groupedSchichten: { [key: string]: string[] } = {};

                                                schichten?.forEach(schicht => {
                                                    const tag = schicht.split(' ')[0]; // Annahme: Der erste Teil ist der Tag
                                                    if (groupedSchichten[tag]) {
                                                        groupedSchichten[tag].push(schicht);
                                                    } else {
                                                        groupedSchichten[tag] = [schicht];
                                                    }
                                                });

                                                return Object.entries(groupedSchichten).map(([tag, schichtListe]) => (
                                                    <div key={tag} className="mb-2">
                                                        {schichtListe.join(', ')}
                                                    </div>
                                                ));
                                            })()}
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
            {filteredMitarbeiter.length > ITEMS_PER_PAGE && (
                <div className="mt-4 flex justify-center">
                    <Pagination
                        itemsPerPage={ITEMS_PER_PAGE}
                        totalItems={filteredMitarbeiter.length}
                        paginate={paginate}
                        currentPage={currentPage}
                    />
                </div>
            )}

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