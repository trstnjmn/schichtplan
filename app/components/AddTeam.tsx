"use client";

import React, { useState, useEffect } from "react";
import { Teams, Link } from "@/app/lib/types";
import { db, auth } from "@/app/lib/firebase";
import {
  doc,
  addDoc,
  collection,
  writeBatch,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { TrashIcon } from "@/app/components/Icons";
import { useI18n } from "@/app/lib/i18n";

interface AddTeamProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: Teams;
  onTeamAdded: (newTeam: Teams) => void;
  onTeamUpdated: (updatedTeam: Teams) => void;
}

const AddTeam = ({
  isOpen,
  onClose,
  initialData,
  onTeamAdded,
  onTeamUpdated,
}: AddTeamProps) => {
  const { t } = useI18n();
  const [teamName, setTeamName] = useState("");
  const [links, setLinks] = useState<Link[]>([]);
  const [newLinkTitle, setNewLinkTitle] = useState("");
  const [newLinkUrl, setNewLinkUrl] = useState("");
  const [color, setColor] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialData) {
      setTeamName(initialData.team);
      setColor(initialData.color || "");

      setLinks(
        initialData.links?.map((link) => ({
          title: link.title || "",
          link: link.link || "",
        })) || [],
      );
    } else {
      setTeamName("");
      setLinks([]);
      setColor("");
    }
    setNewLinkTitle("");
    setNewLinkUrl("");
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleAddLink = () => {
    if (newLinkTitle.trim() && newLinkUrl.trim()) {
      setLinks([...links, { title: newLinkTitle, link: newLinkUrl }]);
      setNewLinkTitle("");
      setNewLinkUrl("");
    }
  };

  const handleRemoveLink = (index: number) => {
    setLinks(links.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    if (!teamName.trim()) {
      console.error("Teamname darf nicht leer sein.");
      return;
    }

    const userId = auth.currentUser?.uid;
    if (!db || !userId) {
      console.error(
        "Benutzer ist nicht authentifiziert oder Firestore-Datenbank nicht verfügbar.",
      );
      return;
    }

    const teamsCollectionRef = collection(db, "team");

    try {
      const teamDataToSave = { team: teamName, links: links, color: color };

      if (initialData) {
        const teamDocRef = doc(teamsCollectionRef, initialData.teamId);
        const batch = writeBatch(db);

        batch.update(teamDocRef, teamDataToSave);

        const mitarbeiterCollectionRef = collection(db, "mitarbeiter");
        const mitarbeiterQuery = query(
          mitarbeiterCollectionRef,
          where("team", "==", initialData.team),
        );
        const mitarbeiterSnapshot = await getDocs(mitarbeiterQuery);
        mitarbeiterSnapshot.docs.forEach((mitarbeiterDoc) => {
          batch.update(doc(mitarbeiterCollectionRef, mitarbeiterDoc.id), {
            team: teamName,
          });
        });

        const positionCollectionRef = collection(db, "position");
        const positionQuery = query(
          positionCollectionRef,
          where("team", "==", initialData.team),
        );
        const positionSnapshot = await getDocs(positionQuery);
        positionSnapshot.docs.forEach((positionDoc) => {
          batch.update(doc(positionCollectionRef, positionDoc.id), {
            team: teamName,
          });
        });

        await batch.commit();

        onTeamUpdated({ ...initialData, ...teamDataToSave });
        onClose();
      } else {
        const docRef = await addDoc(teamsCollectionRef, teamDataToSave);

        const newTeam: Teams = { teamId: docRef.id, ...teamDataToSave };
        onTeamAdded(newTeam);
        onClose();
      }
    } catch (error) {
      console.error("Fehler beim Speichern des Teams:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-base-300/60 flex items-center justify-center z-50 p-4">
      <div className="modal-content">
        <div
          className="w-full h-12 rounded-lg"
          style={{ backgroundColor: color || "#000000" }}
        ></div>
        <div className="modal-header">
          <h1 className="modal-title">
            {initialData
              ? t("teams.editTitle", { name: teamName })
              : t("teams.addTitle")}
          </h1>
          <button
            type="button"
            className="btn btn-text btn-circle btn-sm absolute end-3 top-3"
            aria-label="Close"
            data-overlay="#slide-up-animated-modal"
            onClick={onClose}
          >
            <span className="icon-[tabler--x] size-4"></span>
          </button>
        </div>
        <div className="modal-body">
          <form
            onSubmit={handleSubmit}
            className="needs-validation peer grid gap-4"
          >
            <div>
              <label htmlFor="teamName" className="label-text">
                {t("teams.nameLabel")}
              </label>
              <input
                type="text"
                id="teamName"
                className="input"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder={t("teams.namePlaceholder")}
                required
              />
            </div>
            <div>
              <label htmlFor="color" className="label-text">
                {t("teams.colorLabel")}
              </label>
              <div className="flex gap-2 mt-2">
                <input
                  type="color"
                  className="w-32 h-10 cursor-pointer"
                  value={color || "#000000"}
                  onChange={(e) => setColor(e.target.value)}
                  title={t("teams.colorTitle")}
                />
                <input
                  type="text"
                  className="input"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  placeholder={t("teams.colorPlaceholder")}
                />
              </div>
            </div>

            <div>
              <label className="label-text">
                {t("teams.importantLinksLabel")}
              </label>
              {links.map((link, index) => (
                <div
                  key={link.link + link.title + index}
                  className="card p-2 flex flex-row w-full items-center justify-center mb-4"
                >
                  <a
                    href={link.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link link-primary flex-grow truncate"
                  >
                    {link.title}
                  </a>
                  <button
                    type="button"
                    className="btn btn-text btn-error"
                    onClick={() => handleRemoveLink(index)}
                  >
                    <TrashIcon />
                  </button>
                </div>
              ))}
              <div className="flex gap-2 mt-2">
                <input
                  type="text"
                  className="input"
                  value={newLinkTitle}
                  onChange={(e) => setNewLinkTitle(e.target.value)}
                  placeholder={t("teams.linkTitlePlaceholder")}
                />
                <input
                  type="url"
                  className="input"
                  value={newLinkUrl}
                  onChange={(e) => setNewLinkUrl(e.target.value)}
                  placeholder={t("teams.linkUrlPlaceholder")}
                />
                <button
                  type="button"
                  className="btn btn-accent"
                  onClick={handleAddLink}
                >
                  {t("teams.addLink")}
                </button>
              </div>
            </div>

            <div className="modal-footer p-0 mt-4">
              <button
                type="button"
                className="btn"
                onClick={() => {
                  onClose();
                  setTeamName("");
                  setLinks([]);
                  setNewLinkTitle("");
                  setNewLinkUrl("");
                }}
              >
                {t("common.cancel")}
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="loading loading-spinner"></span>
                    {t("common.saving")}
                  </>
                ) : (
                  t("common.save")
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AddTeam;
