// settings.tsx
'use client';

import React, { useState, useEffect } from "react";
import { Teams as TeamType } from "@/app/lib/types";
import { db, auth } from '@/app/lib/firebase';
import { useRouter } from "next/navigation";
import { doc, deleteDoc, collection, onSnapshot, query } from "firebase/firestore";
import AddTeam from "@/app/components/AddTeam";


export default function TeamsList() {
    const [teams, setTeams] = useState<TeamType[]>([]);
    const [editingTeam, setEditingTeam] = useState<TeamType | undefined>(undefined);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);

    const router = useRouter();

    useEffect(() => {
        const unsubscribeAuth = auth.onAuthStateChanged((user) => {
            if (!user) {
                router.push('/login');
            } else {
                setCurrentUserId(user.uid);
            }
        });

        return () => unsubscribeAuth();
    }, [router]);

    useEffect(() => {
        let unsubscribeFromTeams: (() => void) | undefined;

        if (db && currentUserId) {
            const teamsCollectionRef = collection(db, 'team');
            const q = query(teamsCollectionRef);

            unsubscribeFromTeams = onSnapshot(q, (snapshot) => {
                const fetchedTeams: TeamType[] = snapshot.docs.map((doc) => ({
                    teamId: doc.id,
                    team: doc.data().team || '',
                    // Passen Sie dies an, um das links-Array zu lesen
                    links: doc.data().links || [],
                }));

                const sortierteTeams = fetchedTeams.sort((a, b) =>
                    a.team.localeCompare(b.team)
                );
                setTeams(sortierteTeams);
            }, (err) => {
                console.error('Fehler beim Laden der Teams: ' + err.message);
            });
        } else {
            console.warn("Firestore DB oder Benutzer-ID nicht verfügbar. Teams können nicht geladen werden.");
        }

        return () => {
            if (unsubscribeFromTeams) {
                unsubscribeFromTeams();
            }
        };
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
        if (!db || !currentUserId) {
            console.error("Firestore DB oder Benutzer-ID nicht verfügbar für das Löschen von Teams.");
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

    const handleTeamAdded = (newTeam: TeamType) => {
        console.log("Neues Team hinzugefügt:", newTeam);
        closeModal();
    };

    const handleTeamUpdated = (updatedTeam: TeamType) => {
        console.log("Team aktualisiert:", updatedTeam);
        closeModal();
    };

    return (
        <div className='p-4 bg-base-200'>
            <div className='flex flex-wrap gap-4 items-center mb-4'>
                <button
                    className='btn btn-primary'
                    onClick={openModal}
                >
                    Neues Team hinzufügen
                </button>
            </div>

            <div className='card rounded-lg my-4'>
                <div className='overflow-x-auto w-full rounded-lg'>
                    <table className='table-striped table'>
                        <thead>
                        <tr className='bg-base-300/20 card-title rounded-lg'>
                            <th>Team</th>
                            <th className='hidden md:block'>Link</th>
                            <th>Aktionen</th>
                        </tr>
                        </thead>
                        <tbody>
                        {teams.map((team) => (
                            <tr key={team.teamId}>
                                <td className='text-xl font-bold'>
                                    {team.team}
                                </td>
                                <td className='hidden md:block'>
                                    {team.links && team.links.length > 0 ? (
                                        <div className='flex flex-row gap-2'>
                                            {team.links.map((link, index) => (
                                                <a
                                                    key={index}
                                                    href={link.url}
                                                    target='_blank'
                                                    rel='noopener noreferrer'
                                                    className='link  link-primary truncate'
                                                    title={link.url}
                                                >
                                                    {link.name}
                                                </a>
                                            ))}
                                        </div>
                                    ) : (
                                        'N/A'
                                    )}
                                </td>
                                <td>
                                    <button
                                        className='btn btn-circle btn-text'
                                        aria-label='Team bearbeiten'
                                        title='Team bearbeiten'
                                        onClick={() => handleEdit(team)}
                                    >
                                        <span className='icon-[tabler--pencil] size-5'></span>
                                    </button>
                                    <button
                                        className='btn btn-circle btn-text btn-error'
                                        aria-label='Team löschen'
                                        title='Team löschen'
                                        onClick={() => handleDelete(team)}
                                    >
                                        <span className='icon-[tabler--trash] size-5'></span>
                                    </button>
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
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