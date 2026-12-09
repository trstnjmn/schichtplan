"use client";

import React, { useState, useEffect, useRef } from "react";
import { db } from "@/app/lib/firebase";
import { deleteField, setDoc, getDocs, writeBatch } from "firebase/firestore";
import { AppSettings as AppSettingsType } from "@/app/lib/types";
import { useData } from "@/app/lib/DataProvider";
import { TrashIcon, EditIcon } from "@/app/components/Icons";
import ClientTipTap from "@/app/components/ClientTipTap";
import { WEEKDAYS_DISPLAY as weekdays } from "@/app/lib/weekdays";
import { useI18n } from "@/app/lib/i18n";
import { useTenant } from "@/app/lib/TenantProvider";
import {
  mitarbeiterCollection,
  positionCollection,
  publicAccessDoc,
  settingsDoc,
} from "@/app/lib/firestorePaths";
import {
  DEFAULT_OFFENE_SCHICHTEN_PRO_MITARBEITER,
  defaultAppSettings,
} from "@/app/lib/defaultSettings";
import { sha256Hex } from "@/app/lib/password";

// Signatur der tatsächlich gespeicherten Felder. Ein Snapshot-Echo nach dem
// Save darf den Auto-Save nicht erneut auslösen.
function saveSignature(settings: AppSettingsType): string {
  return JSON.stringify({
    appName: settings.appName,
    active: settings.active,
    languages: settings.languages,
    links: settings.links,
    parkausweisLimit: settings.parkausweisLimit,
    activeDays: [...(settings.activeDays || [])].sort(
      (a, b) => weekdays.indexOf(a) - weekdays.indexOf(b),
    ),
    startDate: settings.startDate,
    endDate: settings.endDate,
    info: settings.info || "",
    offeneSchichtenProMitarbeiter:
      settings.offeneSchichtenProMitarbeiter ??
      DEFAULT_OFFENE_SCHICHTEN_PRO_MITARBEITER,
  });
}

export default function AppSettings() {
  const { t } = useI18n();
  const { tenantId } = useTenant();
  // Einziger Listener: DataProvider. Lokaler State ist nur der bearbeitbare
  // Entwurf, der bei Server-Änderungen synchronisiert wird.
  const { settings: settingsFromContext, dataLoaded } = useData();
  const [settings, setSettings] = useState<AppSettingsType | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const [newLanguage, setNewLanguage] = useState("");
  const [editingLanguageIndex, setEditingLanguageIndex] = useState<
    number | null
  >(null);
  const [newLinkTitle, setNewLinkTitle] = useState("");
  const [newLinkUrl, setNewLinkUrl] = useState("");
  const [editingLinkIndex, setEditingLinkIndex] = useState<number | null>(null);
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");

  const isInitialLoad = useRef(true);
  const savedSignatureRef = useRef<string | null>(null);

  useEffect(() => {
    if (!settingsFromContext) return;
    const nextSignature = saveSignature(settingsFromContext);
    setSettings((prev) =>
      prev &&
      saveSignature(prev) === nextSignature &&
      (prev.appPassword || "") === (settingsFromContext.appPassword || "") &&
      (prev.appPasswordHash || "") ===
        (settingsFromContext.appPasswordHash || "")
        ? prev
        : settingsFromContext,
    );
    savedSignatureRef.current = nextSignature;
  }, [settingsFromContext]);

  // Wie zuvor: fehlende Settings mit Defaults anlegen.
  useEffect(() => {
    if (!tenantId || !dataLoaded || settingsFromContext) return;
    setDoc(settingsDoc(tenantId), defaultAppSettings()).catch(console.error);
  }, [tenantId, dataLoaded, settingsFromContext]);

  useEffect(() => {
    if (settings?.appPassword && !newPassword) {
      setNewPassword(settings.appPassword);
    }
  }, [settings?.appPassword, newPassword]);

  const handleRemovePassword = async () => {
    if (!tenantId) return;
    try {
      await setDoc(
        settingsDoc(tenantId),
        {
          appPassword: deleteField(),
          appPasswordHash: deleteField(),
        },
        { merge: true },
      );
      await setDoc(publicAccessDoc(tenantId), {
        appPasswordHash: deleteField(),
      });
      setNewPassword("");
      setPasswordError("");
    } catch (error) {
      console.error("Fehler beim Entfernen des Passworts:", error);
      setPasswordError((error as Error).message);
    }
  };

  useEffect(() => {
    if (isInitialLoad.current) {
      isInitialLoad.current = false;
      if (settings && tenantId) {
        savedSignatureRef.current = saveSignature(settings);
      }
      return;
    }

    if (!settings || !tenantId) return;
    const signature = saveSignature(settings);
    if (savedSignatureRef.current === signature) return;

    const timeoutId = setTimeout(async () => {
      setSaveStatus("saving");
      try {
        await setDoc(
          settingsDoc(tenantId),
          {
            appName: settings.appName,
            active: settings.active,
            languages: settings.languages,
            links: settings.links,
            parkausweisLimit: settings.parkausweisLimit,
            // Kopie sortieren – nie den State direkt mutieren.
            activeDays: [...(settings.activeDays || [])].sort(
              (a, b) => weekdays.indexOf(a) - weekdays.indexOf(b),
            ),
            startDate: settings.startDate,
            endDate: settings.endDate,
            info: settings.info || "",
            offeneSchichtenProMitarbeiter:
              settings.offeneSchichtenProMitarbeiter ??
              DEFAULT_OFFENE_SCHICHTEN_PRO_MITARBEITER,
          },
          { merge: true },
        );
        // Öffentlich lesbar, damit die Info auch auf /meine-schichten
        // für Nutzer ohne Admin-Zugriff auf die Settings erscheint.
        await setDoc(
          publicAccessDoc(tenantId),
          { info: settings.info || "" },
          { merge: true },
        );
        savedSignatureRef.current = signature;
        setSaveStatus("saved");
      } catch (error) {
        console.error("Fehler beim Speichern der Einstellungen:", error);
        setSaveStatus("error");
      }
    }, 1000);
    return () => clearTimeout(timeoutId);
  }, [settings, tenantId]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setSettings((prevSettings) => {
      if (!prevSettings) return null;
      return {
        ...prevSettings,
        [name]: type === "checkbox" ? checked : value,
      };
    });
  };

  const handleDemandInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const parsed = Number(e.target.value);
    const next =
      Number.isFinite(parsed) && parsed >= 1
        ? Math.round(parsed)
        : DEFAULT_OFFENE_SCHICHTEN_PRO_MITARBEITER;
    setSettings((prevSettings) =>
      prevSettings
        ? { ...prevSettings, offeneSchichtenProMitarbeiter: next }
        : prevSettings,
    );
  };

  const handleSavePassword = async () => {
    if (!tenantId) return;
    try {
      const password = newPassword || settings?.appPassword || "";
      const hash = password ? await sha256Hex(password) : "";
      await setDoc(
        settingsDoc(tenantId),
        {
          appPassword: password || deleteField(),
          appPasswordHash: hash || deleteField(),
        },
        { merge: true },
      );
      // Nur der Hash ist öffentlich lesbar (für den Gäste-Login).
      await setDoc(publicAccessDoc(tenantId), {
        appPasswordHash: hash || deleteField(),
      });
      setNewPassword("");
      setPasswordError("");
    } catch (error) {
      console.error("Fehler beim Speichern des Passworts:", error);
      setPasswordError((error as Error).message);
    }
  };

  const cascadeLanguageUpdate = async (oldLang: string, newLang?: string) => {
    if (!tenantId) return;
    try {
      const batch = writeBatch(db);

      const mitarbeiterSnap = await getDocs(mitarbeiterCollection(tenantId));
      mitarbeiterSnap.docs.forEach((doc) => {
        const langs: string[] = doc.data().languages || [];
        if (langs.includes(oldLang)) {
          const updated = newLang
            ? langs.map((l) => (l === oldLang ? newLang : l))
            : langs.filter((l) => l !== oldLang);
          batch.update(doc.ref, { languages: updated });
        }
      });

      const positionSnap = await getDocs(positionCollection(tenantId));
      positionSnap.docs.forEach((doc) => {
        if (doc.data().language === oldLang) {
          batch.update(doc.ref, { language: newLang || "" });
        }
      });

      await batch.commit();
    } catch (error) {
      console.error("Fehler beim Aktualisieren der Sprach-Referenzen:", error);
    }
  };

  const handleAddOrUpdateLanguage = () => {
    if (!newLanguage.trim() || !settings) return;

    const oldLang =
      editingLanguageIndex !== null
        ? settings.languages[editingLanguageIndex]
        : null;

    setSettings((prev) => {
      if (!prev) return null;
      let updatedLanguages: string[];
      if (editingLanguageIndex !== null) {
        updatedLanguages = [...prev.languages];
        updatedLanguages[editingLanguageIndex] = newLanguage.trim();
      } else {
        if (prev.languages.includes(newLanguage.trim())) return prev;
        updatedLanguages = [...prev.languages, newLanguage.trim()];
      }
      return { ...prev, languages: updatedLanguages };
    });

    if (oldLang && oldLang !== newLanguage.trim()) {
      cascadeLanguageUpdate(oldLang, newLanguage.trim());
    }

    setNewLanguage("");
    setEditingLanguageIndex(null);
  };

  const handleEditLanguage = (index: number) => {
    if (!settings) return;
    setNewLanguage(settings.languages[index]);
    setEditingLanguageIndex(index);
  };

  const handleCancelEditLanguage = () => {
    setNewLanguage("");
    setEditingLanguageIndex(null);
  };

  const handleRemoveLanguage = (langToRemove: string) => {
    setSettings((prevSettings) => {
      if (!prevSettings) return null;
      return {
        ...prevSettings,
        languages: prevSettings.languages.filter(
          (lang) => lang !== langToRemove,
        ),
      };
    });
    cascadeLanguageUpdate(langToRemove);
  };

  const handleAddOrUpdateLink = () => {
    if (!newLinkTitle.trim() || !newLinkUrl.trim() || !settings) return;

    setSettings((prev) => {
      if (!prev) return null;
      if (editingLinkIndex !== null) {
        const updatedLinks = [...prev.links];
        updatedLinks[editingLinkIndex] = {
          title: newLinkTitle.trim(),
          link: newLinkUrl.trim(),
        };
        return { ...prev, links: updatedLinks };
      }
      return {
        ...prev,
        links: [
          ...prev.links,
          { title: newLinkTitle.trim(), link: newLinkUrl.trim() },
        ],
      };
    });

    setNewLinkTitle("");
    setNewLinkUrl("");
    setEditingLinkIndex(null);
  };

  const handleEditLink = (index: number) => {
    if (!settings) return;
    setNewLinkTitle(settings.links[index].title);
    setNewLinkUrl(settings.links[index].link);
    setEditingLinkIndex(index);
  };

  const handleCancelEditLink = () => {
    setNewLinkTitle("");
    setNewLinkUrl("");
    setEditingLinkIndex(null);
  };

  const handleRemoveLink = (index: number) => {
    setSettings((prev) =>
      prev
        ? {
            ...prev,
            links: prev.links.filter((_, i) => i !== index),
          }
        : null,
    );
    if (editingLinkIndex === index) {
      handleCancelEditLink();
    }
  };

  if (!dataLoaded) {
    return (
      <div className="text-center p-4">{t("settings.loadingSettings")}</div>
    );
  }

  if (!settings) {
    return (
      <div role="alert" className="text-center p-4 text-error">
        {t("error.loadingSettings")}
      </div>
    );
  }

  const getStatusMessage = () => {
    switch (saveStatus) {
      case "saving":
        return <span className="text-info">{t("settings.saving")}</span>;
      case "saved":
        return (
          <span role="status" className="text-success">
            {t("settings.saved")}
          </span>
        );
      case "error":
        return (
          <span role="alert" className="text-error">
            {t("common.error")}!
          </span>
        );
      default:
        return null;
    }
  };

  const shareLink = settings.appPassword
    ? `${window.location.origin}?tenant=${encodeURIComponent(tenantId || "")}&password=${encodeURIComponent(settings.appPassword)}`
    : "";

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">{t("settings.appName")}</h3>
          </div>
          <div className="card-body">
            <p className="text-base-content/70">{t("settings.appNameDesc")}</p>
            <div className="flex items-center gap-2 mb-2">
              <input
                type="text"
                id="appName"
                name="appName"
                className="input input-bordered w-full"
                value={settings.appName}
                onChange={handleInputChange}
                placeholder={t("settings.appNamePlaceholder")}
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                name="active"
                className="switch switch-primary"
                checked={settings.active}
                onChange={handleInputChange}
              />
              <p>{t("settings.activateApp")}</p>
            </div>
          </div>
          <div className="card-footer">
            <div>{getStatusMessage()}</div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">{t("settings.password")}</h3>
          </div>
          <div className="card-body">
            <p className="text-base-content/70">{t("settings.passwordDesc")}</p>
            <div className="space-y-2">
              <div className="flex items-center gap-2 mb-6">
                <input
                  type="text"
                  name="newPassword"
                  className="input input-bordered w-full font-mono"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={t("settings.passwordPlaceholder")}
                />
                <button
                  className="btn btn-primary"
                  onClick={handleSavePassword}
                  disabled={!newPassword}
                >
                  {t("common.save")}
                </button>
                {settings.appPassword && (
                  <button
                    className="btn btn-error btn-outline"
                    onClick={handleRemovePassword}
                  >
                    {t("settings.removePassword")}
                  </button>
                )}
              </div>
              {passwordError && (
                <p role="alert" className="text-error text-sm mt-2">
                  {passwordError}
                </p>
              )}
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-2">
                  <div className="flex gap-2">
                    <p className="font-bold">{t("settings.instanceLabel")}</p>
                    <p>{tenantId}</p>
                  </div>
                  <div className="flex gap-2">
                    <p className="font-bold">{t("settings.currentPassword")}</p>
                    <p>{settings.appPassword || t("common.none")}</p>
                  </div>
                </div>
                <button
                  className="btn btn-ghost"
                  disabled={!settings.appPassword}
                  onClick={() =>
                    navigator.clipboard.writeText(
                      `${t("settings.instanceLabel")} ${tenantId}\n${t("settings.currentPassword")} ${settings.appPassword}`,
                    )
                  }
                >
                  {t("common.copy")}
                </button>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <button
                    className="btn btn-secondary w-full"
                    disabled={!shareLink}
                    onClick={() => navigator.clipboard.writeText(shareLink)}
                  >
                    {t("settings.shareLink")} {t("common.copy")}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">{t("settings.parkingLimit")}</h3>
          </div>
          <div className="card-body flex flex-col gap-2">
            <p className="text-base-content/70">
              {t("settings.parkingLimitDesc")}
            </p>
            <input
              type="time"
              name="parkausweisLimit"
              className="input input-bordered w-full max-w-[140px]"
              value={settings.parkausweisLimit || "08:01"}
              onChange={handleInputChange}
            />
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">{t("settings.demandTitle")}</h3>
          </div>
          <div className="card-body flex flex-col gap-2">
            <p className="text-base-content/70">{t("settings.demandDesc")}</p>
            <label className="flex items-center gap-2">
              <span>{t("settings.demandLabel")}</span>
              <input
                type="number"
                min="1"
                step="1"
                name="offeneSchichtenProMitarbeiter"
                className="input input-bordered w-full max-w-[100px]"
                value={
                  settings.offeneSchichtenProMitarbeiter ??
                  DEFAULT_OFFENE_SCHICHTEN_PRO_MITARBEITER
                }
                onChange={handleDemandInputChange}
              />
            </label>
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">{t("settings.activePeriod")}</h3>
          </div>
          <div className="card-body">
            <p className=" text-base-content/70 mb-3">
              {t("settings.activePeriodDesc")}
            </p>
            <div className="flex flex-wrap gap-4">
              <div className="flex flex-col gap-1">
                <label className="label-text font-semibold">
                  {t("settings.from")}
                </label>
                <input
                  type="date"
                  className="input input-bordered"
                  value={settings.startDate || ""}
                  onChange={(e) =>
                    setSettings((prev) =>
                      prev ? { ...prev, startDate: e.target.value } : prev,
                    )
                  }
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="label-text font-semibold">
                  {t("settings.to")}
                </label>
                <input
                  type="date"
                  className="input input-bordered"
                  value={settings.endDate || ""}
                  onChange={(e) =>
                    setSettings((prev) =>
                      prev ? { ...prev, endDate: e.target.value } : prev,
                    )
                  }
                />
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">{t("settings.activeDays")}</h3>
          </div>
          <div className="card-body">
            <p className=" text-base-content/70 mb-3">
              {t("settings.activeDaysDesc")}
            </p>
            <div className="flex flex-wrap gap-2">
              {weekdays.map((day) => (
                <label
                  key={day}
                  className={`badge badge-xl cursor-pointer select-none focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary ${
                    settings.activeDays.includes(day)
                      ? "badge-primary"
                      : "badge-outline"
                  }`}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={settings.activeDays.includes(day)}
                    onChange={(e) => {
                      const newDays = e.target.checked
                        ? [...settings.activeDays, day]
                        : settings.activeDays.filter((d) => d !== day);
                      setSettings((prev) =>
                        prev ? { ...prev, activeDays: newDays } : prev,
                      );
                    }}
                  />
                  {day}
                </label>
              ))}
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">{t("settings.languages")}</h3>
          </div>
          <div className="card-body">
            <p className=" text-base-content/70 mb-3">
              {t("settings.languagesDesc")}
            </p>
            <div className="flex flex-wrap gap-2 mb-3 items-center">
              <input
                type="text"
                className="input input-bordered"
                value={newLanguage}
                onChange={(e) => setNewLanguage(e.target.value)}
                placeholder={
                  editingLanguageIndex !== null
                    ? t("settings.editLanguage")
                    : t("settings.newLanguagePlaceholder")
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddOrUpdateLanguage();
                  }
                }}
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn btn-primary w-full"
                  onClick={handleAddOrUpdateLanguage}
                >
                  {editingLanguageIndex !== null
                    ? t("common.save")
                    : t("common.add")}
                </button>
                {editingLanguageIndex !== null && (
                  <button
                    type="button"
                    className="btn btn-ghost w-full"
                    onClick={handleCancelEditLanguage}
                  >
                    {t("common.cancel")}
                  </button>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {settings.languages.length > 0 ? (
                settings.languages.map((lang, index) => (
                  <div
                    key={index}
                    className="badge badge-xl badge-outline gap-2 p-4"
                  >
                    <span>{lang}</span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => handleEditLanguage(index)}
                        className="btn btn-text btn-xs p-0"
                        aria-label={t("settings.editLanguage")}
                        title={t("settings.editLanguage")}
                      >
                        <EditIcon />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveLanguage(lang)}
                        className="btn btn-text text-error btn-xs p-0"
                        aria-label={t("settings.deleteLanguage")}
                        title={t("settings.deleteLanguage")}
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <span className="text-muted italic">
                  {t("settings.noLanguages")}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">{t("settings.links")}</h3>
          </div>
          <div className="card-body">
            <p className="text-base-content/70 mb-3">
              {t("settings.linksDesc")}
            </p>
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
                  {editingLinkIndex !== null
                    ? t("common.save")
                    : t("common.add")}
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
              {settings.links.length > 0 ? (
                settings.links.map((l, index) => (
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
                <span className=" text-muted italic">
                  {t("settings.noLinks")}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="card md:col-span-2 xl:col-span-3">
          <div className="card-header">
            <h3 className="card-title">{t("settings.info")}</h3>
          </div>
          <div className="card-body">
            <p className="text-base-content/70">{t("settings.infoDesc")}</p>
            <ClientTipTap
              initialContent={settings.info || ""}
              onContentChange={(content) =>
                setSettings((prev) =>
                  prev ? { ...prev, info: content } : prev,
                )
              }
              placeholder={t("settings.infoPlaceholder")}
            />
          </div>
          <div className="card-footer">
            <div>{getStatusMessage()}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
