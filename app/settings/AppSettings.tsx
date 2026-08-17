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

const settingsDocId = "app_settings";

export default function AppSettings() {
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
    return <div className="text-center p-4">Lade Einstellungen...</div>;
  }

  if (!settings) {
    return (
      <div className="text-center p-4 text-error">
        Fehler beim Laden der Einstellungen.
      </div>
    );
  }

  const getStatusMessage = () => {
    switch (saveStatus) {
      case "saving":
        return <span className="text-info">Speichert...</span>;
      case "saved":
        return <span className="text-success">Gespeichert!</span>;
      case "error":
        return <span className="text-error">Fehler!</span>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
        <div className="card bg-base-100 shadow-md p-4 rounded-lg">
          <h2 className="card-title text-lg mb-4">Allgemeine Einstellungen</h2>
          <div className="flex items-center justify-between gap-2 mb-2">
            <label className="label-text w-32">App-Name:</label>
            <input
              type="text"
              id="appName"
              name="appName"
              className="input input-bordered w-full max-w-xs"
              value={settings.appName}
              onChange={handleInputChange}
              placeholder="Name der App"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <label className="label-text">Parkausweis-Limit:</label>
            <input
              type="time"
              name="parkausweisLimit"
              className="input input-bordered w-full max-w-[140px]"
              value={settings.parkausweisLimit || "08:30"}
              onChange={handleInputChange}
            />
          </div>
          <div className="flex items-center gap-2 mb-2">
            <input
              type="checkbox"
              name="active"
              className="checkbox checkbox-primary bg-base-100"
              checked={settings.active}
              onChange={handleInputChange}
            />
            <label className="label-text">
              App aktivieren (für alle Benutzer sichtbar)
            </label>
          </div>
          <div className="mt-2 text-sm">{getStatusMessage()}</div>
        </div>

        <div className="card bg-base-100 shadow-md p-4 rounded-lg">
          <h2 className="card-title text-lg mb-4">Zugangs-Passwort</h2>
          <p className="text-sm text-gray-500 mb-3">
            Das Passwort, das Benutzer beim Betreten der App eingeben müssen.
          </p>
          <div className="flex items-center justify-between gap-2 mb-3">
            <label className="label-text w-32">Passwort:</label>
            <input
              type="text"
              name="appPassword"
              className="input input-bordered w-full max-w-xs font-mono"
              value={settings.appPassword || ""}
              onChange={handleInputChange}
              placeholder="Passwort festlegen"
            />
          </div>
          {settings.appPassword && (
            <div className="mt-2">
              <p className="text-sm text-gray-500 mb-1">Freigabe-Link:</p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  className="input input-bordered input-sm w-full font-mono text-xs"
                  value={
                    typeof window !== "undefined"
                      ? `${window.location.origin}?password=${encodeURIComponent(settings.appPassword)}`
                      : ""
                  }
                  onClick={(e) => (e.target as HTMLInputElement).select()}
                />
                <button
                  className="btn btn-sm btn-ghost"
                  onClick={() => {
                    const url = `${window.location.origin}?password=${encodeURIComponent(settings.appPassword || "")}`;
                    navigator.clipboard.writeText(url);
                  }}
                >
                  Kopieren
                </button>
              </div>
              <p className="text-xs text-gray-400 mt-1">
                Wer diesen Link öffnet, wird direkt eingeloggt.
              </p>
            </div>
          )}
        </div>

        <div className="card bg-base-100 shadow-md p-4 rounded-lg">
          <h2 className="card-title text-lg mb-4">Aktiver Zeitraum</h2>
          <p className="text-sm text-gray-500 mb-3">
            Nur innerhalb dieses Zeitraums werden aktive Schichten farbig
            hervorgehoben.
          </p>
          <div className="flex flex-wrap gap-4">
            <div className="flex flex-col gap-1">
              <label className="label-text font-semibold">Von</label>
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
              <label className="label-text font-semibold">Bis</label>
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

        <div className="card bg-base-100 shadow-md p-4 rounded-lg">
          <h2 className="card-title text-lg mb-4">Aktive Tage</h2>
          <p className="text-sm text-gray-500 mb-3">
            Wähle aus, an welchen Tagen der Schichtplan angezeigt und aktiv sein
            soll.
          </p>
          <div className="flex flex-wrap gap-2">
            {weekdays.map((day) => (
              <label
                key={day}
                className={`badge badge-lg cursor-pointer select-none ${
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

        <div className="card bg-base-100 shadow-md p-4 rounded-lg">
          <h2 className="card-title text-lg mb-4">Sprachen</h2>
          <div className="flex flex-wrap gap-2 mb-4 items-center">
            <input
              type="text"
              className="input input-bordered"
              value={newLanguage}
              onChange={(e) => setNewLanguage(e.target.value)}
              placeholder={
                editingLanguageIndex !== null
                  ? "Sprache bearbeiten"
                  : "Neue Sprache hinzufügen"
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
                className="btn btn-primary"
                onClick={handleAddOrUpdateLanguage}
              >
                {editingLanguageIndex !== null ? "Speichern" : "Hinzufügen"}
              </button>
              {editingLanguageIndex !== null && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={handleCancelEditLanguage}
                >
                  Abbrechen
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {settings.languages.length > 0 ? (
              settings.languages.map((lang, index) => (
                <div
                  key={index}
                  className="badge badge-lg badge-outline gap-2 p-4"
                >
                  <span>{lang}</span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => handleEditLanguage(index)}
                      className="btn btn-text btn-xs p-0"
                      aria-label="Sprache bearbeiten"
                      title="Sprache bearbeiten"
                    >
                      <EditIcon />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveLanguage(lang)}
                      className="btn btn-text text-error btn-xs p-0"
                      aria-label="Sprache löschen"
                      title="Sprache löschen"
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <span className="text-sm text-gray-500 italic">
                Noch keine Sprachen hinzugefügt.
              </span>
            )}
          </div>
        </div>

        <div className="card bg-base-100 shadow-md p-4 rounded-lg">
          <h2 className="card-title text-lg mb-4">Links</h2>
          <div className="flex flex-wrap gap-2 mb-4 items-center">
            <input
              type="text"
              className="input input-bordered"
              value={newLinkTitle}
              onChange={(e) => setNewLinkTitle(e.target.value)}
              placeholder="Titel"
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
                className="btn btn-primary"
                onClick={handleAddOrUpdateLink}
              >
                {editingLinkIndex !== null ? "Speichern" : "Hinzufügen"}
              </button>
              {editingLinkIndex !== null && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={handleCancelEditLink}
                >
                  Abbrechen
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            {settings.links.length > 0 ? (
              settings.links.map((l, index) => (
                <div
                  key={index}
                  className="badge badge-lg badge-outline gap-2 p-4"
                >
                  {l.title}
                  <div className="flex gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEditLink(index)}
                      className="btn btn-text btn-sm p-0"
                      aria-label="Link bearbeiten"
                      title="Link bearbeiten"
                    >
                      <EditIcon />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveLink(index)}
                      className="btn btn-text text-error btn-sm p-0"
                      aria-label="Link löschen"
                      title="Link löschen"
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <span className="text-sm text-gray-500 italic">
                Noch keine Links hinzugefügt.
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
