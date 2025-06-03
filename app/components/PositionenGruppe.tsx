'use client';

import React, { useEffect, useState } from 'react';
import { Position, MitarbeiterMitZuweisungen } from "@/app/lib/types";
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import { FunkIcon, RaeumungspositionIcon, TeamHeader} from "@/app/components/Icons";
import Pagination from "@/app/components/Pagination";

const ITEMS_PER_PAGE = 2; // Define the number of elements per page

interface PositionenGruppeProps {
    mitarbeiterListe: MitarbeiterMitZuweisungen[];
    positionenListe: Position[];
    teamFilterPositionen: string;
    searchTerm?: string;
    type: 'unassigned' | 'assigned' | 'all';
}

const PositionenGruppe: React.FC<PositionenGruppeProps> = ({
                                                               mitarbeiterListe: initialMitarbeiterListe,
                                                               positionenListe: initialPositionenListe,
                                                               teamFilterPositionen,
                                                               searchTerm,
                                                               type,
                                                           }) => {
    const [mitarbeiterListe, setMitarbeiterListe] = useState<MitarbeiterMitZuweisungen[]>(initialMitarbeiterListe);
    const [currentPage, setCurrentPage] = useState(1); // State for the current page

    useEffect(() => {
        getMitarbeiter((mitarbeiter) => {
            setMitarbeiterListe(mitarbeiter as MitarbeiterMitZuweisungen[]);
        });
    }, []);

    // --- Filtering Logic ---
    const gefiltertePositionenNachTeam = initialPositionenListe.filter(position =>
        !teamFilterPositionen || position.team === teamFilterPositionen
    );

    const gefiltertePositionenNachSuche = gefiltertePositionenNachTeam.filter(position =>
        !searchTerm ||
        position.position.toLowerCase().includes(searchTerm.toLowerCase()) ||
        position.schicht.toLowerCase().includes(searchTerm.toLowerCase()) ||
        position.von.toLowerCase().includes(searchTerm.toLowerCase()) ||
        position.bis.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const unzugewiesenePositionen = gefiltertePositionenNachSuche.filter(position => {
        return !mitarbeiterListe.some(mitarbeiter => {
            const tage = ['Freitag', 'Samstag', 'Sonntag'];
            for (const tag of tage) {
                for (let i = 1; i <= (mitarbeiter.extraschicht ? 3 : 1); i++) {
                    const zuweisungsFeld = `${tag.toLowerCase()}Zuweisung${i}`;
                    const zuweisung = mitarbeiter[zuweisungsFeld] as Position | null;
                    if (zuweisung && zuweisung.positionsId === position.positionsId) {
                        return true;
                    }
                }
            }
            return false;
        });
    });

    const zugewiesenePositionen = gefiltertePositionenNachSuche.filter(position => !unzugewiesenePositionen.includes(position));

    let positionenToShow: Position[];
    if (type === 'unassigned') {
        positionenToShow = unzugewiesenePositionen;
    } else if (type === 'assigned') {
        positionenToShow = zugewiesenePositionen;
    } else {
        positionenToShow = gefiltertePositionenNachSuche; // Show all filtered positions
    }

    // --- Grouping and Sorting Logic ---
    const positionenGruppiert = positionenToShow.reduce((acc, position) => {
        acc[position.position] = acc[position.position] || [];
        acc[position.position].push(position);
        return acc;
    }, {} as Record<string, Position[]>);

    const sortiertePositionenGruppen = Object.entries(positionenGruppiert)
        .sort(([posA], [posB]) => posA.localeCompare(posB))
        .map(([positionName, positionen]) => ({
            positionName,
            positionen: [...positionen].sort((a, b) => {
                const schichtVergleich = a.schicht.localeCompare(b.schicht);
                if (schichtVergleich !== 0) {
                    return schichtVergleich;
                }
                return a.von.localeCompare(b.von);
            }),
        }));

    // --- Pagination Logic (Crucial change here) ---
    // Calculate the indices for slicing the array
    const indexOfLastItem = currentPage * ITEMS_PER_PAGE;
    const indexOfFirstItem = indexOfLastItem - ITEMS_PER_PAGE;
    // Slice the array to get only the items for the current page
    const currentItems = sortiertePositionenGruppen.slice(indexOfFirstItem, indexOfLastItem);

    // Function to change the current page and scroll to top
    const paginate = (pageNumber: number) => {
        setCurrentPage(pageNumber);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <div>
            <h3 className="text-base-content text-2xl my-4"></h3>
            <div className="rounded-lg pb-2 bg-white">
                <div className="overflow-x-auto mt-2 w-full">
                    <table className="table-striped table">
                        <thead>
                        <tr className="border-0 bg-base-300/20 *:first:rounded-s-md *:last:rounded-e-md">
                            <th>Schicht</th>
                            <th className="hidden md:table-cell">Zeit</th>
                            <th className="hidden md:table-cell">Zugewiesen an</th>
                        </tr>
                        </thead>
                        <tbody>
                        {/* Iterate over currentItems for the table rows */}
                        {currentItems.map((gruppe) => (
                            <React.Fragment key={gruppe.positionName}>
                                {gruppe.positionen.map((position) => {
                                    // Find assigned Mitarbeiter if available
                                    const zugewiesenAnName = (type === 'assigned' || type === 'all') ? mitarbeiterListe.find(mitarbeiter => {
                                        const tage = ['Freitag', 'Samstag', 'Sonntag'];
                                        for (const tag of tage) {
                                            for (let i = 1; i <= (mitarbeiter.extraschicht ? 3 : 1); i++) {
                                                const zuweisungsFeld = `${tag.toLowerCase()}Zuweisung${i}`;
                                                const zuweisung = mitarbeiter[zuweisungsFeld] as Position | null;
                                                if (zuweisung && zuweisung.positionsId === position.positionsId) {
                                                    return true;
                                                }
                                            }
                                        }
                                        return false;
                                    })?.name : null;

                                    return (
                                        <tr key={position.positionsId}>
                                            <td>
                                                <div className="flex flex-row items-center gap-1 mb-1">
                                                    <p><strong>{position.position}</strong></p>
                                                    <TeamHeader teamHeader={position.team}/>
                                                    {position.funk && <FunkIcon/>}
                                                    {position.raeumungsposition && <RaeumungspositionIcon/>}
                                                </div>
                                                <p className="md:hidden mb-1">{position.schicht} {position.von} {position.bis}</p>
                                                <p className="md:hidden">{zugewiesenAnName || <span className="badge badge-outline badge-error">Nicht zugewiesen</span>} </p>
                                            </td>
                                            <td className="hidden md:table-cell">{position.schicht} {position.von} {position.bis}</td>
                                            <td className="hidden md:table-cell">{zugewiesenAnName || <span className="badge badge-outline badge-error">Nicht zugewiesen</span>}</td>
                                        </tr>
                                    );
                                })}
                            </React.Fragment>
                        ))
                        }
                        </tbody>
                    </table>
                </div>

                {/*
                <h3 className="text-base-content text-2xl my-4">Schichten:</h3>
                {currentItems.map((gruppe) => (
                    <div key={gruppe.positionName} className="mb-4">
                        <div className={`grid grid-cols-1 md:grid-cols-4 lg:col-spans-6 gap-4 mb-4`}>
                            {gruppe.positionen.map(position => {
                                const zugewiesenAnName = (type === 'assigned' || type === 'all') ? mitarbeiterListe.find(mitarbeiter => {
                                    const tage = ['Freitag', 'Samstag', 'Sonntag'];
                                    for (const tag of tage) {
                                        for (let i = 1; i <= (mitarbeiter.extraschicht ? 3 : 1); i++) {
                                            const zuweisungsFeld = `${tag.toLowerCase()}Zuweisung${i}`;
                                            const zuweisung = mitarbeiter[zuweisungsFeld] as Position | null;
                                            if (zuweisung && zuweisung.positionsId === position.positionsId) {
                                                return true;
                                            }
                                        }
                                    }
                                    return false;
                                })?.name : null;

                                return (
                                    <PositionCardUebersicht
                                        key={position.positionsId}
                                        position={position}
                                        zugewiesenAn={zugewiesenAnName || ''}
                                    />
                                );
                            })}
                        </div>
                    </div>
                ))}
                {currentItems.length === 0 && (
                    <p>{`Keine ${type === 'unassigned' ? 'nicht zugewiesenen' : type === 'assigned' ? 'zugewiesenen' : 'Positionen'} in diesem Filter.`}</p>
                )}
                */}
            </div>


            {/* Conditionally render Pagination if there are more items than fit on one page */}
            {sortiertePositionenGruppen.length > ITEMS_PER_PAGE && (
                <div className="mt-4 flex justify-center">
                    <Pagination
                        itemsPerPage={ITEMS_PER_PAGE}
                        totalItems={sortiertePositionenGruppen.length} // Pass the total count of all filtered and grouped items
                        paginate={paginate}
                        currentPage={currentPage}
                    />
                </div>
            )}
        </div>
    );
};

export default PositionenGruppe;