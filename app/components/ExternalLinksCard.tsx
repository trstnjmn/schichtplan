"use client";

import React, { useState } from "react";
import { setDoc } from "firebase/firestore";
import { settingsDoc } from "@/app/lib/firestorePaths";
import { useData } from "@/app/lib/DataProvider";
import { useTenant } from "@/app/lib/TenantProvider";
import { useI18n } from "@/app/lib/i18n";
import { Link } from "@/app/lib/types";
import { EditIcon, TrashIcon } from "@/app/components/Icons";

/** Externe Links der Abteilung – nur für Admins bearbeitbar. */
export default function ExternalLinksCard() {
  const { settings } = useData();
  const { tenantId } = useTenant();
  const { t } = useI18n();
  const [newLinkTitle, setNewLinkTitle] = useState("");
  const [newLinkUrl, setNewLinkUrl] = useState("");
  const [editingLinkIndex, setEditingLinkIndex] = useState<number | null>(null);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );

  const links = settings?.links || [];

  const saveLinks = async (next: Link[]) => {
    if (!tenantId) return;
    setStatus("saving");
    try {
      await setDoc(settingsDoc(tenantId), { links: next }, { merge: true });
      setStatus("saved");
    } catch (error) {
      console.error("Fehler beim Speichern der Links:", error);
      setStatus("error");
    }
  };

  const handleAddOrUpdateLink = () => {
    if (!newLinkTitle.trim() || !newLinkUrl.trim()) return;
    const entry = { title: newLinkTitle.trim(), link: newLinkUrl.trim() };
    const next = [...links];
    if (editingLinkIndex !== null) next[editingLinkIndex] = entry;
    else next.push(entry);
    void saveLinks(next);
    setNewLinkTitle("");
    setNewLinkUrl("");
    setEditingLinkIndex(null);
  };

  const handleEditLink = (index: number) => {
    setNewLinkTitle(links[index].title);
    setNewLinkUrl(links[index].link);
    setEditingLinkIndex(index);
  };

  const handleCancelEditLink = () => {
    setNewLinkTitle("");
    setNewLinkUrl("");
    setEditingLinkIndex(null);
  };

  const handleRemoveLink = (index: number) => {
    void saveLinks(links.filter((_, i) => i !== index));
    if (editingLinkIndex === index) handleCancelEditLink();
  };

  return (
    <div className="card">
      <div className="card-header">
        <h5 className="card-title">{t("settings.links")}</h5>
      </div>
      <div className="card-body">
        <p className="text-base-content/70 mb-3">{t("settings.linksDesc")}</p>
        <div className="flex flex-wrap gap-2 mb-3 items-center">
          <input
            type="text"
            className="input input-bordered"
            value={newLinkTitle}
            onChange={(e) => setNewLinkTitle(e.target.value)}
            placeholder={t("settings.titlePlaceholder")}
          />
          <input
            type="url"
            className="input input-bordered"
            value={newLinkUrl}
            onChange={(e) => setNewLinkUrl(e.target.value)}
            placeholder="https://..."
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddOrUpdateLink();
              }
            }}
          />
          <div className="flex gap-2">
            <button
              type="button"
              className="btn btn-primary w-full"
              onClick={handleAddOrUpdateLink}
            >
              {editingLinkIndex !== null ? t("common.save") : t("common.add")}
            </button>
            {editingLinkIndex !== null && (
              <button
                type="button"
                className="btn btn-ghost w-full"
                onClick={handleCancelEditLink}
              >
                {t("common.cancel")}
              </button>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          {links.length > 0 ? (
            links.map((l, index) => (
              <div
                key={index}
                className="badge badge-xl badge-outline gap-2 p-4"
              >
                {l.title}
                <div className="flex gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleEditLink(index)}
                    className="btn btn-text btn-sm p-0"
                    aria-label={t("settings.editLink")}
                    title={t("settings.editLink")}
                  >
                    <EditIcon />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveLink(index)}
                    className="btn btn-text text-error btn-sm p-0"
                    aria-label={t("settings.deleteLink")}
                    title={t("settings.deleteLink")}
                  >
                    <TrashIcon />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <span className="text-muted italic">{t("settings.noLinks")}</span>
          )}
        </div>
      </div>
      <div className="card-footer">
        {status === "saving" && (
          <span className="text-info">{t("settings.saving")}</span>
        )}
        {status === "saved" && (
          <span role="status" className="text-success">
            {t("settings.saved")}
          </span>
        )}
        {status === "error" && (
          <span role="alert" className="text-error">
            {t("common.error")}!
          </span>
        )}
      </div>
    </div>
  );
}
