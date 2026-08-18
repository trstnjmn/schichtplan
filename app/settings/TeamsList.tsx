"use client";

import React, { useState, useEffect } from "react";
import { Teams as TeamType } from "@/app/lib/types";
import { db, auth } from "@/app/lib/firebase";
import { useRouter } from "next/navigation";
import {
  doc,
  collection,
  onSnapshot,
  query,
  writeBatch,
  where,
  getDocs,
} from "firebase/firestore";
import AddTeam from "@/app/components/AddTeam";
import { EditIcon, TrashIcon } from "@/app/components/Icons";
import { useI18n } from "@/app/lib/i18n";

export default function TeamsList() {
  const { t } = useI18n();
  const [teams, setTeams] = useState<TeamType[]>([]);
  const [teamsLoading, setTeamsLoading] = useState(true);
  const [editingTeam, setEditingTeam] = useState<TeamType | undefined>(
    undefined,
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const router = useRouter();

  useEffect(() => {
    auth.onAuthStateChanged((user) => {
      if (!user) {
        router.push("/login");
      } else {
        setCurrentUserId(user.uid);
      }
    });

    return;
  }, [router]);

  useEffect(() => {
    if (!db || !currentUserId) {
      console.warn(
        "Firestore DB oder Benutzer-ID nicht verfügbar. Teams können nicht geladen werden.",
      );
      return;
    }

    const teamsCollectionRef = collection(db, "team");
    const q = query(teamsCollectionRef);

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const fetchedTeams: TeamType[] = snapshot.docs.map((doc) => ({
          teamId: doc.id,
          team: doc.data().team || "",
          links: doc.data().links || [],
          color: doc.data().color || [],
        }));

        const sortierteTeams = fetchedTeams.sort((a, b) =>
          a.team.localeCompare(b.team),
        );
        setTeams(sortierteTeams);
        setTeamsLoading(false);
      },
      (_err) => {
        setTeamsLoading(false);
        console.error("Fehler beim Laden der Teams: " + _err.message);
      },
    );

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
      if (
        window.confirm(t("teams.deleteConfirm", { name: teamToDelete.team }))
      ) {
        try {
          const batch = writeBatch(db);

          const teamDocRef = doc(db, "team", teamToDelete.teamId);
          batch.delete(teamDocRef);

          const mitarbeiterSnap = await getDocs(
            query(
              collection(db, "mitarbeiter"),
              where("team", "==", teamToDelete.team),
            ),
          );
          mitarbeiterSnap.docs.forEach((doc) => {
            batch.update(doc.ref, { team: "" });
          });

          const positionSnap = await getDocs(
            query(
              collection(db, "position"),
              where("team", "==", teamToDelete.team),
            ),
          );
          positionSnap.docs.forEach((doc) => {
            batch.update(doc.ref, { team: "" });
          });

          await batch.commit();
        } catch (error) {
          console.error("Fehler beim Löschen des Teams:", error);
        }
      }
    } else {
      console.error("Keine gültige Team-ID zum Löschen vorhanden");
    }
  };

  const handleTeamAdded = () => {
    closeModal();
  };

  const handleTeamUpdated = () => {
    closeModal();
  };

  return (
    <div className="bg-base-200">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
        <button className="btn btn-primary" onClick={openModal}>
          {t("teams.addTeam")}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
        {teamsLoading ? (
          <div className="col-span-full flex justify-center items-center py-8">
            <span className="loading loading-spinner loading-lg text-primary"></span>
            <span className="ml-2">{t("teams.loading")}</span>
          </div>
        ) : teams.length > 0 ? (
          teams.map((team) => (
            <div key={team.teamId} className="card bg-base-100 shadow-xl p-4">
              <div className="flex items-center justify-between gap-2 p-0">
                <h2 className="card-title">
                  <span className="font-base">{t("teams.teamLabel")}</span>
                  {team.team}
                </h2>
                <div className="flex items-center gap-1">
                  <button
                    className="btn btn-text"
                    aria-label={t("teams.editTeam")}
                    title={t("teams.editTeam")}
                    onClick={() => handleEdit(team)}
                  >
                    <EditIcon />
                  </button>
                  <button
                    className="btn btn-text text-error"
                    aria-label={t("teams.deleteTeam")}
                    title={t("teams.deleteTeam")}
                    onClick={() => handleDelete(team)}
                  >
                    <TrashIcon />
                  </button>
                </div>
              </div>
              <div className="card-body p-0">
                <div
                  className="h-1 w-full rounded-lg"
                  style={{ backgroundColor: team.color || "#000000" }}
                ></div>
                <div>
                  <p className="font-semibold text-sm mb-1">
                    {t("teams.linksLabel")}
                  </p>
                  {team.links && team.links.length > 0 ? (
                    <div className="flex flex-col gap-1">
                      {team.links.map((link, index) => (
                        <a
                          key={index}
                          href={link.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link link-hover link-primary truncate"
                          title={link.link}
                        >
                          <span className="icon-[tabler--link] mr-1"></span>
                          {link.title}
                        </a>
                      ))}
                    </div>
                  ) : (
                    <span className="text-sm italic text-gray-500">
                      {t("teams.noLinks")}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full text-center p-8 text-gray-500">
            {t("teams.noTeams")}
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
