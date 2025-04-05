'use client'

import {useEffect, useState} from "react";
import {collection, deleteDoc, onSnapshot} from "@firebase/firestore";
import {db} from "@/app/lib/firebase";
import AddEditMitarbeiterModal, {Mitarbeiter} from "@/app/mitarbeiter/AddEditMitarbeiter";
import {doc} from "firebase/firestore";

export default function Page() {
        const [mitarbeiter, setMitarbeiter] = useState<Mitarbeiter[]>([]);
        const [loading, setLoading] = useState(true);
        const [error, setError] = useState<string | null>(null);
        const [searchTerm, setSearchTerm] = useState('');
        const [searchTermVerfuegbar, setSearchTermVerfuegbar] = useState('');
        const [selectedTeam, setSelectedTeam] = useState('');
        const [filterExtraschicht, setFilterExtraschicht] = useState(false);
        const [filterFunk, setFilterFunk] = useState(false);
        const [filterRaeumungsposition, setFilterRaeumungsposition] = useState(false);
        const [isModalOpen, setIsModalOpen] = useState(false);
        const [editingMitarbeiter, setEditingMitarbeiter] = useState<Mitarbeiter | undefined>(undefined);

    useEffect(() => {
        const mitarbeiterCollection = collection(db, 'mitarbeiter');

        const unsubscribe = onSnapshot(mitarbeiterCollection, (snapshot) => {
            const fetchedMitarbeiter: Mitarbeiter[] = snapshot.docs.map((doc) => ({
                mitarbeiterId: doc.id, // ensure mitarbeiterId is captured
                name: doc.data().name || '', // provide default values if fields are missing
                extraschicht: doc.data().extraschicht || false,
                funk: doc.data().funk || false,
                raeumungsposition: doc.data().raeumungsposition || false,
                verfuegbareSchichten: doc.data().verfuegbareSchichten || '',
                details: doc.data().details || '',
                team: doc.data().team || '',
            }));
            setMitarbeiter(fetchedMitarbeiter);
            setLoading(false);
        }, (err) => {
            setError('Fehler beim Laden der Daten: ' + err.message);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const uniqueTeams = Array.from(new Set(mitarbeiter.map(item => item.team)));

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
        };

        const handleDelete = async (id: string) => {
            try {
                await deleteDoc(doc(db, 'mitarbeiter', id));
                setMitarbeiter(prevMitarbeiter => prevMitarbeiter.filter(m => m.id !== id));
                console.log('Mitarbeiter erfolgreich gelöscht!');
            } catch (error) {
                console.error('Fehler beim Löschen des Mitarbeiters:', error);
            }
        };

        if (loading) {
            return <p>Daten werden geladen...</p>;
        }

        if (error) {
            return <p>Fehler: {error}</p>;
        }


    return (
        <div className="px-4">
            <button className="btn btn-primary my-4" onClick={openModal}>Neuen Mitarbeiter hinzufügen</button>
            <div className="w-full overflow-x-auto">
                <table className="table">
                    <thead>
                    <tr className="items-center border-0 bg-base-300/20 *:first:rounded-s-md *:last:rounded-e-md">
                        <th><input type="search" className="input" placeholder="Name" id="leadingIconDefault"
                                   value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}/>
                        </th>
                        <th><select value={selectedTeam} onChange={(e) => setSelectedTeam(e.target.value)}>
                            <option value="">Teams</option>
                            {uniqueTeams.map((team) => (
                                <option key={team} value={team}>{team}</option>
                            ))}
                        </select></th>
                        <th><label>
                            <input className="checkbox mr-2 bg-white" type="checkbox" checked={filterExtraschicht}
                                   onChange={() => setFilterExtraschicht(!filterExtraschicht)}/>
                            Extraschicht
                        </label></th>
                        <th><label>
                            <input className="checkbox mr-2  bg-white" type="checkbox" checked={filterFunk}
                                   onChange={() => setFilterFunk(!filterFunk)}/>
                            Funk
                        </label></th>
                        <th><label>
                            <input className="checkbox mr-2  bg-white" type="checkbox" checked={filterRaeumungsposition}
                                   onChange={() => setFilterRaeumungsposition(!filterRaeumungsposition)}/>
                            Räumungsposition
                        </label></th>
                        <th><input type="search" className="input" placeholder="Verfügbar" id="leadingIconDefault"
                                   value={searchTermVerfuegbar}
                                   onChange={(e) => setSearchTermVerfuegbar(e.target.value)}/>
                        </th>
                        <th>Details</th>
                        <th></th>
                    </tr>
                    </thead>
                    <tbody>
                    {filteredMitarbeiter.map((mitarbeiterItem) => (
                        <tr key={mitarbeiterItem.mitarbeiterId} className="row-hover">
                            <td>{mitarbeiterItem.name}</td>
                            <td>{mitarbeiterItem.team}</td>
                            <td>{mitarbeiterItem.extraschicht ? 'Ja' : 'Nein'}</td>
                            <td>{mitarbeiterItem.funk ? 'Ja' : 'Nein'}</td>
                            <td>{mitarbeiterItem.raeumungsposition ? 'Ja' : 'Nein'}</td>
                            <td>{mitarbeiterItem.verfuegbareSchichten}</td>
                            <td>{mitarbeiterItem.details}</td>
                            <td className="flex justify-between">
                                <button className="btn btn-circle btn-text btn-sm" aria-label="Mitarbeiter bearbeiten"
                                        onClick={() => handleEdit(mitarbeiterItem)}>
                                    <span className="icon-[tabler--pencil] size-5"></span>
                                </button>
                                <button
                                    className="btn btn-circle btn-text btn-sm"
                                    aria-label="Löschen"
                                    onClick={() => {
                                        if (mitarbeiterItem.mitarbeiterId) {
                                            handleDelete(mitarbeiterItem.mitarbeiterId).then();
                                        }
                                    }}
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

    )
}