// app/mitarbeiter/page.tsx
'use client';

import React, { useEffect, useState } from "react";
import { deleteDoc, collection, getDocs } from "@firebase/firestore";
import { auth, db } from "@/app/lib/firebase";
import { doc } from "firebase/firestore";
import getMitarbeiter from "@/app/lib/getMitarbeiter";
import { Mitarbeiter, DayWithTimeSlots, TimeSlot } from "@/app/lib/types";
import { useRouter } from "next/navigation";
import AddEditMitarbeiterModal from "@/app/components/AddEditMitarbeiter";
import TeamFilter from "@/app/components/TeamFilter";
import SearchInput from "@/app/components/SearchInput";
import ImportCSVToFirebase from "@/app/components/ImportCSVToFirebase";
import Pagination from "@/app/components/Pagination";
import {ExtraSchichtIcon, FunkIcon, RaeumungspositionIcon, TeamHeader, ElderIcon} from "@/app/components/Icons";

const ITEMS_PER_PAGE = 24;
const weekdays = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];


// NEUE HELPER-FUNKTION ZUR HANDHABUNG ALTER DATEN
const normalizeVerfuegbareSchichten = (data: any): DayWithTimeSlots[] => {
    if (Array.isArray(data)) {
        return data; // Bereits das neue Array-Format
    }
    if (typeof data === 'string') {
        // Altes String-Format parsen
        const schichtStrings = data.split(';').map(s => s.trim()).filter(s => s);
        const groupedSchichten: { [key: string]: string[] } = {};
        schichtStrings.forEach(schicht => {
            const [tag, ...zeitTeile] = schicht.split(' ');
            if (tag && zeitTeile.length > 0) {
                if (!groupedSchichten[tag]) {
                    groupedSchichten[tag] = [];
                }
                groupedSchichten[tag].push(zeitTeile.join(' '));
            }
        });

        const newFormat: DayWithTimeSlots[] = [];
        for (const tag in groupedSchichten) {
            const timeSlots: TimeSlot[] = groupedSchichten[tag].map(zeitString => {
                const [von, bis] = zeitString.split('-');
                return { von, bis };
            });
            newFormat.push({ tag, timeSlots });
        }
        return newFormat;
    }
    return []; // Fallback für alle anderen Fälle
};

export default function MitarbeiterSeite() {
    const [mitarbeiter, setMitarbeiter] = useState<Mitarbeiter[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [searchTermVerfuegbar, setSearchTermVerfuegbar] = useState('');
    const [filterExtraschicht, setFilterExtraschicht] = useState(false);
    const [filterFunk, setFilterFunk] = useState(false);
    const [filterRaeumungsposition, setFilterRaeumungsposition] = useState(false);
    const [filterElder, setFilterElder] = useState(false);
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

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, searchTermVerfuegbar, filterExtraschicht, filterFunk, filterRaeumungsposition, filterElder, teamFilterPositionen]);


    const filteredMitarbeiter = mitarbeiter
        .filter(item => {
            const normalizedName = item.name ? item.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : '';
            const normalizedSearchTerm = searchTerm.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

            const normalizedSchichtenArray = normalizeVerfuegbareSchichten(item.verfuegbareSchichten);

            const normalizedVerfuegbareSchichtenString = normalizedSchichtenArray
                .map(schicht => `${schicht.tag} ${schicht.timeSlots.map(ts => `${ts.von}-${ts.bis}`).join(' ')}`)
                .join(' ')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '');
            const normalizedSearchTermVerfuegbar = searchTermVerfuegbar.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

            return (
                (teamFilterPositionen ? item.team === teamFilterPositionen : true) &&
                (filterExtraschicht ? item.extraschicht : true) &&
                (filterFunk ? item.funk : true) &&
                (filterRaeumungsposition ? item.raeumungsposition : true) &&
                (filterElder ? item.elder : true) &&
                (normalizedName.toLowerCase().includes(normalizedSearchTerm.toLowerCase())) &&
                (normalizedVerfuegbareSchichtenString.toLowerCase().includes(normalizedSearchTermVerfuegbar.toLowerCase()))
            );
        })
        .sort((a, b) => {
            const nameA = a.name ? a.name.toLowerCase() : '';
            const nameB = b.name ? b.name.toLowerCase() : '';
            return nameA.localeCompare(nameB);
        });

    const paginate = (pageNumber: number) => {
        setCurrentPage(pageNumber);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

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
        setCurrentPage(1);
    };

    const handleMitarbeiterUpdated = (updatedMitarbeiter: Mitarbeiter) => {
        setMitarbeiter(prevMitarbeiter =>
            prevMitarbeiter.map(m => (m.mitarbeiterId === updatedMitarbeiter.mitarbeiterId ? updatedMitarbeiter : m))
        );
    }

    const handleDelete = async (mitarbeiterToDelete: Mitarbeiter) => {
        if (mitarbeiterToDelete?.mitarbeiterId) {
            const confirmDelete = window.confirm(`Möchten Sie den Mitarbeiter "${mitarbeiterToDelete.name}" wirklich löschen?`);
            if (confirmDelete) {
                try {
                    await deleteDoc(doc(db, 'mitarbeiter', mitarbeiterToDelete.mitarbeiterId));
                    setMitarbeiter(prevMitarbeiter => prevMitarbeiter.filter(m => m.mitarbeiterId !== mitarbeiterToDelete.mitarbeiterId));
                    console.log('Mitarbeiter erfolgreich gelöscht!');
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
        const confirmDelete = window.confirm('Möchten Sie wirklich ALLE Mitarbeiter löschen? Diese Aktion kann nicht rückgängig gemacht werden.');
        if (confirmDelete) {
            setIsDeletingAll(true);
            try {
                const mitarbeiterCollectionRef = collection(db, 'mitarbeiter');
                const snapshot = await getDocs(mitarbeiterCollectionRef);
                const deletePromises = snapshot.docs.map(docSnapshot => deleteDoc(doc(db, 'mitarbeiter', docSnapshot.id)));
                await Promise.all(deletePromises);
                setMitarbeiter([]);
                setCurrentPage(1);
                console.log('Alle Mitarbeiter erfolgreich gelöscht!');
            } catch (error) {
                console.error('Fehler beim Löschen aller Mitarbeiter:', error);
            } finally {
                setIsDeletingAll(false);
            }
        }
    };

    const downloadTable = () => {
        if (mitarbeiter.length === 0) {
            alert('Keine Mitarbeiterdaten zum Herunterladen vorhanden.');
            return;
        }

        const headers = ['Name', 'Team'];
        const data = mitarbeiter.map(m => [m.name || '', m.team || '']);
        const rows = [headers, ...data];
        const tsvContent = rows.map(row => row.join('\t')).join('\n');
        const blob = new Blob([tsvContent], { type: 'text/tab-separated-values;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.setAttribute('download', 'mitarbeiter_uebersicht.tsv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className='p-4 bg-base-200'>
            <div className='flex flex-wrap items-center mb-4 gap-4'>
                <button
                    className='btn btn-primary'
                    onClick={openModal}>
                    Neuen Mitarbeiter hinzufügen
                </button>
                <button
                    className='btn btn-primary'
                    onClick={() => downloadTable()}>
                    Als Tabelle herunterladen
                </button>
                <div>
                    <ImportCSVToFirebase/>
                </div>
                <button
                    className='btn btn-error'
                    onClick={handleDeleteAll}
                    disabled={isDeletingAll || mitarbeiter.length === 0}
                >
                    {isDeletingAll ?
                        <span className='loading loading-spinner loading-sm'></span> : 'Alle Mitarbeiter löschen'}
                </button>
            </div>
            <div className='flex flex-wrap items-center mb-4 gap-4'>
                <SearchInput
                    searchTerm={searchTerm}
                    setSearchTerm={setSearchTerm}
                    placeholder="Ordner suchen ..."
                />
                <SearchInput
                    searchTerm={searchTermVerfuegbar}
                    setSearchTerm={setSearchTermVerfuegbar}
                    placeholder="Schichten suchen ..."
                />

                <TeamFilter
                    filterValue={teamFilterPositionen}
                    onChange={setTeamFilterPositionen}
                />
            </div>
            <div className='flex flex-wrap gap-4 items-center mb-4'>
                <label className='flex flex-row gap-1'>
                    <input
                        className='checkbox checkbox-secondary bg-white'
                        type='checkbox'
                        checked={filterExtraschicht}
                        onChange={() => setFilterExtraschicht(!filterExtraschicht)}/>
                    Extraschicht
                </label>
                <label className='flex flex-row gap-1'>
                    <input
                        className='checkbox checkbox-success bg-white'
                        type='checkbox'
                        checked={filterFunk}
                        onChange={() => setFilterFunk(!filterFunk)}/>
                    Funkpositionen
                </label>

                <label className='flex flex-row gap-1'>
                    <input
                        className='checkbox checkbox-warning bg-white'
                        type="checkbox"
                        checked={filterRaeumungsposition}
                        onChange={() => setFilterRaeumungsposition(!filterRaeumungsposition)}/>
                    Räumungshelfer
                </label>
                <label className='flex flex-row gap-1'>
                    <input
                        className='checkbox checkbox-info bg-white'
                        type='checkbox'
                        checked={filterElder}
                        onChange={() => setFilterElder(!filterElder)}/>
                    Ältester
                </label>
            </div>
            <div className='card rounded-lg hidden md:block'>
                <div className='overflow-x-auto w-full rounded-lg'>
                    <table className='table-striped table'>
                        <thead>
                        <tr className='bg-base-300/20 card-title rounded-lg'>
                            <th>Name</th>
                            <th>Einsatz</th>
                            <th>Verfügbare Zeiten</th>
                            <th>Aktionen</th>
                        </tr>
                        </thead>
                        <tbody>
                        {currentMitarbeiter.map((mitarbeiterItem) => {
                            const normalizedSchichten = normalizeVerfuegbareSchichten(mitarbeiterItem.verfuegbareSchichten);
                            return (
                                <tr key={mitarbeiterItem.mitarbeiterId}>
                                    <td className='text-xl font-bold'>{mitarbeiterItem.name}</td>
                                    <td>
                                        <div className='flex flex-row items-center gap-2'>
                                            <TeamHeader teamHeader={mitarbeiterItem.team}/>
                                            {mitarbeiterItem.extraschicht && <ExtraSchichtIcon/>}
                                            {mitarbeiterItem.funk && <FunkIcon/>}
                                            {mitarbeiterItem.raeumungsposition && <RaeumungspositionIcon/>}
                                            {mitarbeiterItem.elder && <ElderIcon/>}
                                        </div>
                                    </td>
                                    <td>
                                        {normalizedSchichten
                                            .sort((a, b) => weekdays.indexOf(a.tag) - weekdays.indexOf(b.tag))
                                            .map((dayWithTimeSlots) => (
                                                <div key={dayWithTimeSlots.tag}>
                                                    <span className='font-bold'>{dayWithTimeSlots.tag}:</span>{' '}
                                                    {dayWithTimeSlots.timeSlots.map((timeSlot, index) => (
                                                        <span key={index}>
                                                            {timeSlot.von} - {timeSlot.bis}
                                                            {index < dayWithTimeSlots.timeSlots.length - 1 && ', '}
                                                        </span>
                                                    ))}
                                                </div>
                                            ))}
                                    </td>
                                    <td>
                                        <button className='btn btn-circle btn-text'
                                                aria-label='Mitarbeiter bearbeiten'
                                                title='Mitarbeiter bearbeiten'
                                                onClick={() => handleEdit(mitarbeiterItem)}>
                                            <span className='icon-[tabler--pencil] size-5'></span>
                                        </button>
                                        <button
                                            className='btn btn-circle btn-text btn-error'
                                            aria-label='Mitarbeiter Löschen'
                                            title='Löschen'
                                            onClick={() => handleDelete(mitarbeiterItem)}
                                        >
                                            <span className='icon-[tabler--trash] size-5'></span>
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                        </tbody>
                    </table>
                </div>
            </div>
            <div className="card rounded-lg md:hidden">
                <div className="overflow-x-auto w-full rounded-lg">
                    <table className="table-striped table">
                        <thead>
                        <tr className='bg-base-300/20 card-title rounded-lg'>
                            <th>Mitarbeiter</th>
                        </tr>
                        </thead>
                        <tbody>
                        {currentMitarbeiter.map((mitarbeiterItem) => {
                            const normalizedSchichten = normalizeVerfuegbareSchichten(mitarbeiterItem.verfuegbareSchichten);
                            return (
                                <tr key={mitarbeiterItem.mitarbeiterId} className='items-center'>
                                    <td>
                                        <div className='flex flex-row items-center gap-1 mb-2'>
                                            <p className='text-xl font-bold'>{mitarbeiterItem.name}</p>
                                            <div className="flex flex-row ml-4">
                                                <button className='btn btn-circle btn-text'
                                                        aria-label='Mitarbeiter bearbeiten'
                                                        title='Mitarbeiter bearbeiten'
                                                        onClick={() => handleEdit(mitarbeiterItem)}>
                                                    <span className='icon-[tabler--pencil] size-5'></span>
                                                </button>
                                                <button
                                                    className='btn btn-circle btn-text btn-error'
                                                    aria-label='Mitarbeiter Löschen'
                                                    title='Löschen'
                                                    onClick={() => handleDelete(mitarbeiterItem)}
                                                >
                                                    <span className='icon-[tabler--trash] size-5'></span>
                                                </button>
                                            </div>
                                        </div>
                                        <div className='flex flex-row items-center gap-2 mb-2'>
                                            <TeamHeader teamHeader={mitarbeiterItem.team}/>
                                            {mitarbeiterItem.extraschicht && <ExtraSchichtIcon/>}
                                            {mitarbeiterItem.funk && <FunkIcon/>}
                                            {mitarbeiterItem.raeumungsposition && <RaeumungspositionIcon/>}
                                            {mitarbeiterItem.elder && <ElderIcon/>}
                                        </div>
                                        {normalizedSchichten
                                            .sort((a, b) => weekdays.indexOf(a.tag) - weekdays.indexOf(b.tag))
                                            .map((dayWithTimeSlots) => (
                                                <div key={dayWithTimeSlots.tag} className='mb-2'>
                                                    <span className='font-bold'>{dayWithTimeSlots.tag}:</span>{' '}
                                                    {dayWithTimeSlots.timeSlots.map((timeSlot, index) => (
                                                        <span key={index}>
                                                            {timeSlot.von} - {timeSlot.bis}
                                                            {index < dayWithTimeSlots.timeSlots.length - 1 && ', '}
                                                        </span>
                                                    ))}
                                                </div>
                                            ))}
                                    </td>
                                </tr>
                            );
                        })}
                        </tbody>
                    </table>
                </div>
            </div>
            {filteredMitarbeiter.length > ITEMS_PER_PAGE && (
                <div className='mt-4 flex justify-center'>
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