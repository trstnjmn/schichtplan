"use client";

import React, { useState, useEffect, useRef } from "react";
import { db, auth } from "@/app/lib/firebase";
import {
  doc,
  onSnapshot,
  updateDoc,
  setDoc,
  collection,
  getDocs,
  writeBatch,
} from "firebase/firestore";
import { AppSettings as AppSettingsType } from "@/app/lib/types";
import { useRouter } from "next/navigation";
import { TrashIcon, EditIcon } from "@/app/components/Icons";
import { WEEKDAYS_DISPLAY as weekdays } from "@/app/lib/weekdays";
import { useI18n } from "@/app/lib/i18n";

const settingsDocId = "app_settings";

export default function AppSettings() {
  const { t } = useI18n();
  const [settings, setSettings] = useState<AppSettingsType | null>(null);
  const [isLoading, setIsLoading] = useState(true);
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

  const router = useRouter();
  const isInitialLoad = useRef(true);

  useEffect(() => {
    const unsubscribeAuth = auth.onAuthStateChanged((user) => {
      if (!user) {
        router.push("/login");
      }
    });
    return () => unsubscribeAuth();
  }, [router]);

  useEffect(() => {
    if (!db) return;

    const settingsDocRef = doc(db, "settings", settingsDocId);

    const unsubscribe = onSnapshot(
      settingsDocRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data() as AppSettingsType;
          setSettings({
            active: data.active ?? false,
            appName: data.appName ?? "",
            languages: data.languages ?? [],
            links: data.links ?? [],
            parkausweisLimit: data.parkausweisLimit ?? "08:30",
            activeDays: (Array.isArray(data.activeDays) &&
            data.activeDays.length > 0
              ? data.activeDays
              : [...weekdays]
            ).sort(
              (a: string, b: string) =>
                weekdays.indexOf(a) - weekdays.indexOf(b),
            ),
            startDate: data.startDate ?? "",
            endDate: data.endDate ?? "",
            appPassword: data.appPassword ?? "",
          });
        } else {
          const defaultSettings = {
            active: true,
            appName: "Meine App",
            languages: [],
            links: [],
            parkausweisLimit: "08:30",
            activeDays: [...weekdays],
            startDate: "",
            endDate: "",
            appPassword: "",
          };
          setDoc(settingsDocRef, defaultSettings).catch(console.error);
          setSettings(defaultSettings);
        }
        setIsLoading(false);
      },
      (error) => {
        console.error("Fehler beim Laden der App-Einstellungen:", error);
        setIsLoading(false);
      },
    );

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (isInitialLoad.current) {
      isInitialLoad.current = false;
      return;
    }

    if (!settings || !db) return;

    const handleSave = async () => {
      setSaveStatus("saving");
      const settingsDocRef = doc(db, "settings", settingsDocId);
      try {
        await updateDoc(settingsDocRef, {
          appName: settings.appName,
          active: settings.active,
          languages: settings.languages,
          links: settings.links,
          parkausweisLimit: settings.parkausweisLimit,
          activeDays: settings.activeDays.sort(
            (a, b) => weekdays.indexOf(a) - weekdays.indexOf(b),
          ),
          startDate: settings.startDate,
          endDate: settings.endDate,
          appPassword: settings.appPassword || "",
        });
        setSaveStatus("saved");
      } catch (error) {
        console.error("Fehler beim Speichern der Einstellungen:", error);
        setSaveStatus("error");
      }
    };

    const timeoutId = setTimeout(handleSave, 1000);
    return () => clearTimeout(timeoutId);
  }, [settings]);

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

  const cascadeLanguageUpdate = async (oldLang: string, newLang?: string) => {
    if (!db) return;
    try {
      const batch = writeBatch(db);

      const mitarbeiterSnap = await getDocs(collection(db, "mitarbeiter"));
      mitarbeiterSnap.docs.forEach((doc) => {
        const langs: string[] = doc.data().languages || [];
        if (langs.includes(oldLang)) {
          const updated = newLang
            ? langs.map((l) => (l === oldLang ? newLang : l))
            : langs.filter((l) => l !== oldLang);
          batch.update(doc.ref, { languages: updated });
        }
      });

      const positionSnap = await getDocs(collection(db, "position"));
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

  if (isLoading) {
    return (
      <div className="text-center p-4">{t("settings.loadingSettings")}</div>
    );
  }

  if (!settings) {
    return (
      <div className="text-center p-4 text-error">
        {t("error.loadingSettings")}
      </div>
    );
  }

  const getStatusMessage = () => {
    switch (saveStatus) {
      case "saving":
        return <span className="text-info">{t("settings.saving")}</span>;
      case "saved":
        return <span className="text-success">{t("settings.saved")}</span>;
      case "error":
        return <span className="text-error">{t("common.error")}!</span>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <div className="card">
          <div className="card-header">
            <h5 className="card-title">{t("settings.appName")}</h5>
          </div>
          <div className="card-body">
            <p className="text-base-content/60">{t("settings.appNameDesc")}</p>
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
            <h5 className="card-title">{t("settings.password")}</h5>
          </div>
          <div className="card-body">
            <p className="text-base-content/60">{t("settings.passwordDesc")}</p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                name="appPassword"
                className="input input-bordered w-full font-mono"
                value={settings.appPassword || ""}
                onChange={handleInputChange}
                placeholder={t("settings.passwordPlaceholder")}
              />
            </div>
            {settings.appPassword && (
              <div className="mt-2">
                <p>{t("settings.shareLink")}</p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    className="input input-bordered w-full font-mono"
                    value={
                      typeof window !== "undefined"
                        ? `${window.location.origin}?password=${encodeURIComponent(settings.appPassword)}`
                        : ""
                    }
                    onClick={(e) => (e.target as HTMLInputElement).select()}
                  />
                  <button
                    className="btn btn-ghost"
                    onClick={() => {
                      const url = `${window.location.origin}?password=${encodeURIComponent(settings.appPassword || "")}`;
                      navigator.clipboard.writeText(url);
                    }}
                  >
                    {t("common.copy")}
                  </button>
                </div>
                <p className=" text-base-content/60 mt-1">
                  {t("settings.shareLinkDesc")}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h5 className="card-title">{t("settings.parkingLimit")}</h5>
          </div>
          <div className="card-body flex flex-col gap-2">
            <p className="text-base-content/60">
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
            <h5 className="card-title">{t("settings.activePeriod")}</h5>
          </div>
          <div className="card-body">
            <p className=" text-base-content/60 mb-3">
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
            <h5 className="card-title">{t("settings.activeDays")}</h5>
          </div>
          <div className="card-body">
            <p className=" text-base-content/60 mb-3">
              {t("settings.activeDaysDesc")}
            </p>
            <div className="flex flex-wrap gap-2">
              {weekdays.map((day) => (
                <label
                  key={day}
                  className={`badge badge-xl cursor-pointer select-none ${
                    settings.activeDays.includes(day)
                      ? "badge-primary"
                      : "badge-outline"
                  }`}
                >
                  <input
                    type="checkbox"
                    className="hidden"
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
            <h5 className="card-title">{t("settings.languages")}</h5>
          </div>
          <div className="card-body">
            <p className=" text-base-content/60 mb-3">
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
                <span className="text-gray-500 italic">
                  {t("settings.noLanguages")}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h5 className="card-title">{t("settings.links")}</h5>
          </div>
          <div className="card-body">
            <p className="text-base-content/60 mb-3">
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
                <span className=" text-gray-500 italic">
                  {t("settings.noLinks")}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
