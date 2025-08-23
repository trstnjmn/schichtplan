'use client';

import React, { useState, useEffect } from "react";
import { Teams as TeamType } from "@/app/lib/types";
import { db, auth } from '@/app/lib/firebase';
import { useRouter } from "next/navigation";
import { doc, deleteDoc, collection, onSnapshot, query } from "firebase/firestore";
import AddTeam from "@/app/components/AddTeam";
import { TeamHeader } from "@/app/components/Icons"; // Assuming you have this icon

export default function TeamsList() {
    const [teams, setTeams] = useState<TeamType[]>([]);
    const [editingTeam, setEditingTeam] = useState<TeamType | undefined>(undefined);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);

    const router = useRouter();

    useEffect(() => {
        auth.onAuthStateChanged((user) => {
            if (!user) {
                router.push('/login');
            } else {
                setCurrentUserId(user.uid);
            }
        });

        return;
    }, [router]);

    useEffect(() => {
        if (!db || !currentUserId) {
            console.warn("Firestore DB oder Benutzer-ID nicht verfügbar. Teams können nicht geladen werden.");
            return;
        }

        const teamsCollectionRef = collection(db, 'team');
        const q = query(teamsCollectionRef);

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const fetchedTeams: TeamType[] = snapshot.docs.map((doc) => ({
                teamId: doc.id,
                team: doc.data().team || '',
                links: doc.data().links || [],
            }));

            const sortierteTeams = fetchedTeams.sort((a, b) =>
                a.team.localeCompare(b.team)
            );
            setTeams(sortierteTeams);
        }, (err) => {
            console.error('Fehler beim Laden der Teams: ' + err.message);
        });

        return () => unsubscribe();
    }, [currentUserId]);

    const openModal = () => {
        setEditingTeam(undefined);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingTeam(undefined);
    };

    const handleEdit = (team: TeamType) => {
        setEditingTeam(team);
        setIsModalOpen(true);
    };

    const handleDelete = async (teamToDelete: TeamType) => {
        if (!db) {
            console.error("Firestore DB nicht verfügbar für das Löschen von Teams.");
            return;
        }

        if (teamToDelete?.teamId) {
            if (window.confirm(`Möchtest du das Team ${teamToDelete.team} wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.`)) {
                try {
                    const teamsCollectionRef = collection(db, 'team');
                    const teamDocRef = doc(teamsCollectionRef, teamToDelete.teamId);
                    await deleteDoc(teamDocRef);
                    console.log(`Team "${teamToDelete.team}" erfolgreich gelöscht.`);
                } catch (error) {
                    console.error('Fehler beim Löschen des Teams:', error);
                }
            }
        } else {
            console.error('Keine gültige Team-ID zum Löschen vorhanden');
        }
    };

    const handleTeamAdded = () => {
        closeModal();
    };

    const handleTeamUpdated = () => {
        closeModal();
    };

    return (
        <div className='p-4 bg-base-200'>
            <div className='grid grid-cols-1 md:grid-cols-4 gap-4 mb-4'>
                <h2 className="text-2xl font-bold col-span-4">Teams</h2>
                <button
                    className='btn btn-primary'
                    onClick={openModal}
                >
                    Neues Team hinzufügen
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
                {teams.length > 0 ? (
                    teams.map((team) => (
                        <div key={team.teamId} className="card bg-base-100 shadow-xl rounded-lg p-4">
                            <div className="card-body p-0">
                                <div className="flex justify-between items-center mb-2">
                                    <div className="flex items-center gap-2">
                                        <h3 className="card-title text-xl font-bold">{team.team}</h3>
                                        <TeamHeader teamHeader={team.team} />
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <button
                                            className='btn btn-circle btn-ghost btn-sm'
                                            aria-label='Team bearbeiten'
                                            title='Team bearbeiten'
                                            onClick={() => handleEdit(team)}
                                        >
                                            <span className='icon-[tabler--pencil] size-5'></span>
                                        </button>
                                        <button
                                            className='btn btn-circle btn-ghost btn-sm text-error'
                                            aria-label='Team löschen'
                                            title='Team löschen'
                                            onClick={() => handleDelete(team)}
                                        >
                                            <span className='icon-[tabler--trash] size-5'></span>
                                        </button>
                                    </div>
                                </div>
                                <div className="divider my-0"></div>
                                <div className="mt-2">
                                    <p className="font-semibold text-sm mb-1">Links:</p>
                                    {team.links && team.links.length > 0 ? (
                                        <div className='flex flex-col gap-1'>
                                            {team.links.map((link, index) => (
                                                <a
                                                    key={index}
                                                    href={link.url}
                                                    target='_blank'
                                                    rel='noopener noreferrer'
                                                    className='link link-hover link-primary text-sm truncate'
                                                    title={link.url}
                                                >
                                                    <span className="icon-[tabler--link] mr-1"></span>
                                                    {link.name}
                                                </a>
                                            ))}
                                        </div>
                                    ) : (
                                        <span className='text-sm italic text-gray-500'>Keine Links vorhanden</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="col-span-full text-center p-8 text-gray-500">
                        Keine Teams gefunden. Füge ein neues Team hinzu, um loszulegen!
                    </div>
                )}
            </div>

            <AddTeam
                isOpen={isModalOpen}
                onClose={closeModal}
                initialData={editingTeam}
                onTeamAdded={handleTeamAdded}
                onTeamUpdated={handleTeamUpdated}
            />
        </div>
    );
}