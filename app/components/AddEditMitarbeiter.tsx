"use client";

import React, { useState, useEffect } from "react";
import { db } from "@/app/lib/firebase";
import {
  doc,
  addDoc,
  updateDoc,
  collection,
  getDocs,
} from "firebase/firestore";
import { useData } from "@/app/lib/DataProvider";
import { WEEKDAYS_DATE_MAPPING as weekdays } from "@/app/lib/weekdays";
import {
  Mitarbeiter,
  DayWithTimeSlots,
  AssignmentDetails,
} from "@/app/lib/types";
import DayTimeSlotEditor from "@/app/components/DayTimeSlotEditor";

interface AddEditMitarbeiterModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: Mitarbeiter;
  onMitarbeiterAdded: (newMitarbeiter: Mitarbeiter) => void;
  onMitarbeiterUpdated: (updatedMitarbeiter: Mitarbeiter) => void;
}

const AddEditMitarbeiterModal = ({
  isOpen,
  onClose,
  initialData,
  onMitarbeiterAdded,
  onMitarbeiterUpdated,
}: AddEditMitarbeiterModalProps) => {
  const { teams, settings } = useData();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [name, setName] = useState("");
  const [extraschicht, setExtraschicht] = useState(false);
  const [funk, setFunk] = useState(false);
  const [raeumungsposition, setRaeumungsposition] = useState(false);
  const [elder, setElder] = useState(false);
  const [verfuegbareSchichten, setVerfuegbareSchichten] = useState<
    DayWithTimeSlots[]
  >([]);
  const [details, setDetails] = useState("");
  const [team, setTeam] = useState("");
  const [languages, setLanguages] = useState<string[]>([]);

  useEffect(() => {
    if (initialData) {
      setName(initialData.name);
      setExtraschicht(initialData.extraschicht);
      setFunk(initialData.funk);
      setRaeumungsposition(initialData.raeumungsposition);
      setElder(initialData.elder);
      setVerfuegbareSchichten(initialData.verfuegbareSchichten || []);
      setDetails(initialData.details);
      setTeam(initialData.team);
      setLanguages(initialData.languages || []);
    } else {
      resetForm();
    }
  }, [initialData, isOpen]);

  const resetForm = () => {
    setName("");
    setExtraschicht(false);
    setFunk(false);
    setRaeumungsposition(false);
    setVerfuegbareSchichten(
      weekdays.map((day) => ({ tag: day, timeSlots: [] })),
    );
    setDetails("");
    setTeam("");
    setElder(false);
    setLanguages([]);
  };

  const handleAddDay = (day: string) => {
    if (day && !verfuegbareSchichten.some((t) => t.tag === day)) {
      setVerfuegbareSchichten([
        ...verfuegbareSchichten,
        { tag: day, timeSlots: [] },
      ]);
    }
  };

  const handleRemoveDay = (dayToRemove: string) => {
    setVerfuegbareSchichten(
      verfuegbareSchichten.filter((t) => t.tag !== dayToRemove),
    );
  };

  const handleLanguageChange = (language: string, isChecked: boolean) => {
    if (isChecked) {
      setLanguages((prev) => [...prev, language]);
    } else {
      setLanguages((prev) => prev.filter((lang) => lang !== language));
    }
  };

  const toMinutes = (time: string) => {
    const [h, m] = time.split(":").map(Number);
    return h * 60 + m;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    const mitarbeiterData: Mitarbeiter = {
      name,
      extraschicht,
      funk,
      raeumungsposition,
      elder,
      verfuegbareSchichten,
      details,
      team,
      languages,
    };

    try {
      if (initialData?.mitarbeiterId) {
        const mitarbeiterDocRef = doc(
          db,
          "mitarbeiter",
          initialData.mitarbeiterId,
        );

        await updateDoc(mitarbeiterDocRef, mitarbeiterData);

        const removedEntries: string[] = [];
        const positionsSnap = await getDocs(collection(db, "position"));

        for (const posDoc of positionsSnap.docs) {
          const posData = posDoc.data();
          const posAssignments = posData.assignments as
            | Record<string, AssignmentDetails>
            | undefined;
          if (!posAssignments) continue;

          const updatedAssignments: Record<string, AssignmentDetails> = {};
          let hasChanges = false;

          for (const [timeSlotKey, details] of Object.entries(posAssignments)) {
            if (details?.mitarbeiterId !== initialData.mitarbeiterId) {
              updatedAssignments[timeSlotKey] = details;
              continue;
            }

            const matchesCriteria =
              (!posData.team || team === posData.team) &&
              (!posData.funk || funk) &&
              (!posData.raeumungsposition || raeumungsposition) &&
              (!posData.elder || elder);

            if (!matchesCriteria) {
              removedEntries.push(
                `${posData.position || "Position"} (${timeSlotKey})`,
              );
              hasChanges = true;
              continue;
            }

            const [day] = timeSlotKey.split("-");
            const availableDay = verfuegbareSchichten.find(
              (d) => d.tag === day,
            );

            if (!availableDay) {
              removedEntries.push(`${posData.position || "Position"} (${day})`);
              hasChanges = true;
              continue;
            }

            const tsIndex = parseInt(timeSlotKey.split("-")[1]);
            const posTags = (posData.tags || []) as DayWithTimeSlots[];
            const posDay = posTags.find((t) => t.tag === day);
            const assignedTs = posDay?.timeSlots?.[tsIndex];

            if (!assignedTs) {
              removedEntries.push(`${posData.position || "Position"} (${day})`);
              hasChanges = true;
              continue;
            }

            const slotStart = toMinutes(assignedTs.von);
            const slotEnd = toMinutes(assignedTs.bis);
            const fits = availableDay.timeSlots.some((avTs) => {
              const avStart = toMinutes(avTs.von);
              const avEnd = toMinutes(avTs.bis);
              return slotStart >= avStart && slotEnd <= avEnd;
            });

            if (!fits) {
              removedEntries.push(
                `${posData.position || "Position"} (${day} ${assignedTs.von}-${assignedTs.bis})`,
              );
              hasChanges = true;
              continue;
            }

            updatedAssignments[timeSlotKey] = details;
          }

          if (hasChanges) {
            const posDocRef = doc(db, "position", posDoc.id);
            await updateDoc(posDocRef, { assignments: updatedAssignments });
          }
        }

        if (removedEntries.length > 0) {
          window.alert(
            `Die Verfügbarkeit wurde geändert. Folgende Zuweisungen wurden entfernt, da sie nicht mehr gültig sind:\n- ${removedEntries.join("\n- ")}`,
          );
        }

        onMitarbeiterUpdated({
          mitarbeiterId: initialData.mitarbeiterId,
          ...mitarbeiterData,
        });
      } else {
        const mitarbeiterCollectionRef = collection(db, "mitarbeiter");
        const docRef = await addDoc(mitarbeiterCollectionRef, mitarbeiterData);
        onMitarbeiterAdded({ mitarbeiterId: docRef.id, ...mitarbeiterData });
      }
      onClose();
      resetForm();
    } catch (error) {
      window.alert("Fehler beim Hinzufügen / Aktualisieren des Mitarbeiters:");
      console.error(
        "Fehler beim Hinzufügen / Aktualisieren des Mitarbeiters:",
        error,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const handleUpdateSchichten = (updatedDay: DayWithTimeSlots) => {
    setVerfuegbareSchichten((prev) =>
      prev.map((d) => (d.tag === updatedDay.tag ? updatedDay : d)),
    );
  };

  return (
    <div className="fixed inset-0 bg-base-300/60 flex items-center justify-center z-50 p-4">
      <div className="modal-content">
        <div className="modal-header">
          <h1 className="modal-title">
            {initialData
              ? "Mitarbeiter bearbeiten"
              : "Neuen Mitarbeiter hinzufügen"}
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
            <div className="grid grid-cols-1 md:grid-cols-4 xl:grid-cols-8 gap-4">
              <div>
                <input
                  type="text"
                  id="name"
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="Name"
                />
              </div>
              <div>
                <select
                  id="team"
                  className="input"
                  value={team}
                  onChange={(e) => setTeam(e.target.value)}
                >
                  <option value="">Team auswählen ...</option>
                  {teams.map((team) => (
                    <option key={team.teamId} value={team.team}>
                      {team.team}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-1">
                <input
                  type="checkbox"
                  className="checkbox checkbox-secondary bg-base-100"
                  checked={extraschicht}
                  onChange={(e) => setExtraschicht(e.target.checked)}
                />
                <label className="label-text">Extraschicht</label>
              </div>
              <div className="flex items-center gap-1">
                <input
                  type="checkbox"
                  className="checkbox checkbox-success bg-base-100"
                  checked={funk}
                  onChange={(e) => setFunk(e.target.checked)}
                />
                <label className="label-text">Funkposition</label>
              </div>
              <div className="flex items-center gap-1">
                <input
                  type="checkbox"
                  className="checkbox checkbox-warning bg-base-100"
                  checked={raeumungsposition}
                  onChange={(e) => setRaeumungsposition(e.target.checked)}
                />
                <label className="label-text">Räumungshelfer</label>
              </div>
              <div className="flex items-center gap-1">
                <input
                  type="checkbox"
                  className="checkbox checkbox-primary bg-base-100"
                  checked={elder}
                  onChange={(e) => setElder(e.target.checked)}
                />
                <label className="label-text">Ältester</label>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 xl:grid-cols-8 gap-4">
              {(settings?.languages?.length ?? 0) > 0 ? (
                settings?.languages?.map((lang) => (
                  <div key={lang} className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      className="checkbox bg-base-100"
                      checked={languages.includes(lang)}
                      onChange={(e) =>
                        handleLanguageChange(lang, e.target.checked)
                      }
                    />
                    <label className="label-text">{lang}</label>
                  </div>
                ))
              ) : (
                <div className="text-sm text-gray-500">
                  Keine Sprachen in den App-Einstellungen definiert.
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              <div>
                <select
                  className="select select-bordered"
                  onChange={(e) => handleAddDay(e.target.value)}
                  value=""
                >
                  <option value="">Tag hinzufügen ...</option>
                  {weekdays
                    .filter(
                      (day) => !verfuegbareSchichten.some((t) => t.tag === day),
                    )
                    .map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                </select>
              </div>
            </div>
            <div>
              {verfuegbareSchichten.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                  {verfuegbareSchichten
                    .sort((a, b) => {
                      return weekdays.indexOf(a.tag) - weekdays.indexOf(b.tag);
                    })
                    .map((dayWithTimeSlots) => (
                      <DayTimeSlotEditor
                        key={dayWithTimeSlots.tag}
                        dayWithTimeSlots={dayWithTimeSlots}
                        onUpdate={handleUpdateSchichten}
                        onRemove={handleRemoveDay}
                      />
                    ))}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="details" className="label-text">
                Details:
              </label>
              <textarea
                id="details"
                placeholder="Details"
                className="textarea"
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
              />
            </div>
            <div className="modal-footer  p-0 mt-4">
              <button type="button" className="btn" onClick={onClose}>
                Abbrechen
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="loading loading-spinner"></span>
                    {initialData ? "Speichern..." : "Hinzufügen..."}
                  </>
                ) : initialData ? (
                  "Speichern"
                ) : (
                  "Hinzufügen"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AddEditMitarbeiterModal;
