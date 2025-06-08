'use client';

import React, { useEffect, useState } from 'react';
import { MitarbeiterMitZuweisungen, Position } from "@/app/lib/types";
import getMitarbeiter from '@/app/lib/getMitarbeiter';
import getPosition from '@/app/lib/getPosition';
import TeamFilter from "@/app/components/TeamFilter";
import MitarbeiterCardUebersicht from "@/app/components/MitarbeiterCardUebersicht";
import PositionenGruppe from "@/app/components/PositionenGruppe";
import SearchInput from "@/app/components/SearchInput";
import Pagination from "@/app/components/Pagination";
import Link from "next/link";

const initialMitarbeiterMitZuweisungen: MitarbeiterMitZuweisungen[] = [];
const initialPositionen: Position[] = [];

const ITEMS_PER_PAGE = 24;

export default function Home() {
    const [mitarbeiterListe, setMitarbeiterListe] = useState<MitarbeiterMitZuweisungen[]>(initialMitarbeiterMitZuweisungen);
    const [positionenListe, setPositionenListe] = useState<Position[]>(initialPositionen);
    const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>('');
    const [searchTermMitarbeiter, setSearchTermMitarbeiter] = useState<string>('');
    const [openPositions, setOpenPositions] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);

    useEffect(() => {
        getMitarbeiter((mitarbeiter) => {
            setMitarbeiterListe(mitarbeiter as MitarbeiterMitZuweisungen[]);
        });
        getPosition((positionen) => {
            setPositionenListe(positionen);
        });
        const savedTeamFilter = sessionStorage.getItem('selectedTeam');
        if (savedTeamFilter) {
            setTeamFilterPositionen(savedTeamFilter);
        }
    }, []);

    mitarbeiterListe.sort((a, b) => {
        if (a.name < b.name) {
            return -1;
        }
        if (a.name > b.name) {
            return 1;
        }
        return 0;
    });

    const gefiltertePositionen = positionenListe.filter(position =>
        !teamFilterPositionen || position.team === teamFilterPositionen
    );

    const gefilterteMitarbeiterNachTeamUndSuche = mitarbeiterListe.filter(mitarbeiter =>
        (!teamFilterPositionen || mitarbeiter.team === teamFilterPositionen) &&
        (!searchTermMitarbeiter || mitarbeiter.name.toLowerCase().includes(searchTermMitarbeiter.toLowerCase()) ||
        mitarbeiter.freitagZuweisung1?.position.toLowerCase().includes(searchTermMitarbeiter.toLowerCase()) ||
        mitarbeiter.freitagZuweisung2?.position.toLowerCase().includes(searchTermMitarbeiter.toLowerCase()) ||
        mitarbeiter.freitagZuweisung3?.position.toLowerCase().includes(searchTermMitarbeiter.toLowerCase()) ||
        mitarbeiter.samstagZuweisung1?.position.toLowerCase().includes(searchTermMitarbeiter.toLowerCase()) ||
        mitarbeiter.samstagZuweisung2?.position.toLowerCase().includes(searchTermMitarbeiter.toLowerCase()) ||
        mitarbeiter.samstagZuweisung3?.position.toLowerCase().includes(searchTermMitarbeiter.toLowerCase()) ||
        mitarbeiter.sonntagZuweisung1?.position.toLowerCase().includes(searchTermMitarbeiter.toLowerCase()) ||
        mitarbeiter.sonntagZuweisung2?.position.toLowerCase().includes(searchTermMitarbeiter.toLowerCase()) ||
        mitarbeiter.sonntagZuweisung3?.position.toLowerCase().includes(searchTermMitarbeiter.toLowerCase())
        )
    );

    // Pagination Logik für Mitarbeiter
    const indexOfLastMitarbeiter = currentPage * ITEMS_PER_PAGE;
    const indexOfFirstMitarbeiter = indexOfLastMitarbeiter - ITEMS_PER_PAGE;
    const currentMitarbeiter = gefilterteMitarbeiterNachTeamUndSuche.slice(indexOfFirstMitarbeiter, indexOfLastMitarbeiter);

    const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

    return (
        <div className="p-4 bg-base-200">
                <div className="flex flex-wrap gap-4 items-center mb-4">
                    {(teamFilterPositionen === '' || teamFilterPositionen === 'Blau') && (
                        <Link
                            href='https://drive.google.com/drive/folders/1VRGjuPUksf4v5PN4b5qnpn1mYTeQ0sqs?usp=drive_link'
                            target='_blank'
                            className='btn btn-accent'
                        >
                            <span>Infos Team Blau</span>
                        </Link>
                    )}
                    {(teamFilterPositionen === '' || teamFilterPositionen === 'Rot') && (
                        <Link
                            href='https://drive.google.com/drive/folders/1k1I6oxm7OJxfi_3Yw5ryXUeAGAjFi2cN?usp=drive_link'
                            target='_blank'
                            className='btn btn-accent'
                        >
                            <span>Infos Team Rot</span>
                        </Link>
                    )}
                    {(teamFilterPositionen === '' || teamFilterPositionen === 'Gelb') && (
                        <Link
                            href='https://drive.google.com/drive/folders/1f0hnWX8Rmz6U_aMjjezktCuK4p5eNjPa?usp=drive_link'
                            target='_blank'
                            className='btn btn-accent'
                        >
                            <span>Infos Team Gelb</span>
                        </Link>
                    )}
                    <TeamFilter
                        filterValue={teamFilterPositionen}
                        onChange={setTeamFilterPositionen}
                    />
                    <SearchInput
                        searchTerm={searchTermMitarbeiter}
                        setSearchTerm={setSearchTermMitarbeiter}
                        placeholder="Suchen ..."
                    />
                    <label className="flex flex-row">
                        <input className="checkbox mr-2 bg-white" type="checkbox" checked={openPositions}
                               onChange={() => setOpenPositions(!openPositions)}/>
                        Offene Schichten Anzeigen
                    </label>
                </div>
                {openPositions && (
                    <div className="mb-4">
                        <PositionenGruppe
                            type="unassigned"
                            mitarbeiterListe={mitarbeiterListe}
                            positionenListe={gefiltertePositionen}
                            teamFilterPositionen={teamFilterPositionen}
                        />
                    </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                    {currentMitarbeiter.map(mitarbeiter => (
                        <MitarbeiterCardUebersicht key={mitarbeiter.mitarbeiterId} mitarbeiter={mitarbeiter}
                                                   positionenListe={positionenListe}/>
                    ))}
                    {gefilterteMitarbeiterNachTeamUndSuche.length === 0 && <p>Keine Mitarbeiter gefunden.</p>}
                </div>
                {gefilterteMitarbeiterNachTeamUndSuche.length > ITEMS_PER_PAGE && (
                    <div className="mt-4 flex justify-center">
                        <Pagination
                            itemsPerPage={ITEMS_PER_PAGE}
                            totalItems={gefilterteMitarbeiterNachTeamUndSuche.length}
                            paginate={paginate}
                            currentPage={currentPage}
                        />
                    </div>
                )}
        </div>
    );
}