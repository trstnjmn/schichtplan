"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { addDoc, updateDoc, getDocs } from "firebase/firestore";
import {
  mitarbeiterCollection,
  mitarbeiterDoc,
  positionCollection,
  positionDoc,
} from "@/app/lib/firestorePaths";
import { useTenant } from "@/app/lib/TenantProvider";
import { useData } from "@/app/lib/DataProvider";
import { WEEKDAYS_DATE_MAPPING as weekdays } from "@/app/lib/weekdays";
import {
  Mitarbeiter,
  DayWithTimeSlots,
  AssignmentDetails,
} from "@/app/lib/types";
import DayTimeSlotEditor from "@/app/components/DayTimeSlotEditor";
import { useI18n } from "@/app/lib/i18n";
import { useDialogA11y } from "@/app/lib/useDialogA11y";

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
  const { t } = useI18n();
  const { tenantId } = useTenant();
  const { teams, settings } = useData();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [name, setName] = useState("");
  const [extraschicht, setExtraschicht] = useState(false);
  const [funk, setFunk] = useState(false);
  const [elder, setElder] = useState(false);
  const [verfuegbareSchichten, setVerfuegbareSchichten] = useState<
    DayWithTimeSlots[]
  >([]);
  const [details, setDetails] = useState("");
  const [team, setTeam] = useState("");
  const [languages, setLanguages] = useState<string[]>([]);

  const resetForm = useCallback(() => {
    setName("");
    setExtraschicht(false);
    setFunk(false);
    setElder(false);
    const activeDays =
      settings?.activeDays && settings.activeDays.length > 0
        ? settings.activeDays
        : weekdays;
    setVerfuegbareSchichten(
      activeDays.map((day) => ({ tag: day, timeSlots: [] })),
    );
    setDetails("");
    setTeam("");
    setLanguages([]);
  }, [settings]);

  useEffect(() => {
    if (initialData) {
      setName(initialData.name);
      setExtraschicht(initialData.extraschicht);
      setFunk(initialData.funk);
      setElder(initialData.elder);
      setVerfuegbareSchichten(initialData.verfuegbareSchichten || []);
      setDetails(initialData.details);
      setTeam(initialData.team);
      setLanguages(initialData.languages || []);
    } else {
      resetForm();
    }
  }, [initialData, isOpen, resetForm]);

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
      elder,
      verfuegbareSchichten,
      details,
      team,
      languages,
    };

    try {
      if (!tenantId) throw new Error("Kein Tenant ausgewählt.");

      if (initialData?.mitarbeiterId) {
        const mitarbeiterDocRef = mitarbeiterDoc(
          tenantId,
          initialData.mitarbeiterId,
        );

        await updateDoc(mitarbeiterDocRef, mitarbeiterData);

        const removedEntries: string[] = [];
        const positionsSnap = await getDocs(positionCollection(tenantId));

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
              (!posData.funk || funk);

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
            const posDocRef = positionDoc(tenantId, posDoc.id);
            await updateDoc(posDocRef, { assignments: updatedAssignments });
          }
        }

        if (removedEntries.length > 0) {
          window.alert(
            t("employee.availabilityChanged", {
              entries: removedEntries.join("\n- "),
            }),
          );
        }

        onMitarbeiterUpdated({
          mitarbeiterId: initialData.mitarbeiterId,
          ...mitarbeiterData,
        });
      } else {
        const docRef = await addDoc(
          mitarbeiterCollection(tenantId),
          mitarbeiterData,
        );
        onMitarbeiterAdded({ mitarbeiterId: docRef.id, ...mitarbeiterData });
      }
      onClose();
      resetForm();
    } catch (error) {
      window.alert(t("employee.saveError"));
      console.error(
        "Fehler beim Hinzufügen / Aktualisieren des Mitarbeiters:",
        error,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogA11y(isOpen, dialogRef, onClose);

  if (!isOpen) return null;

  const handleUpdateSchichten = (updatedDay: DayWithTimeSlots) => {
    setVerfuegbareSchichten((prev) =>
      prev.map((d) => (d.tag === updatedDay.tag ? updatedDay : d)),
    );
  };

  return (
    <div
      className="fixed inset-0 bg-base-300/60 flex items-center justify-center z-50 p-4"
      aria-hidden="true"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="mitarbeiter-modal-title"
        tabIndex={-1}
        className="modal-content"
      >
        <div className="modal-header">
          <h2 id="mitarbeiter-modal-title" className="modal-title">
            {initialData
              ? t("employee.editEmployee", { name })
              : t("employee.newEmployee")}
          </h2>
          <button
            type="button"
            className="btn btn-text btn-circle absolute end-3 top-3"
            aria-label={t("common.close")}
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
            <div className="grid md:grid-cols-2 grid-cols-1 gap-4">
              <div className="col-span-1">
                <div className="flex flex-col gap-4">
                  <input
                    type="text"
                    id="name"
                    className="input w-full"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    placeholder={t("employee.name")}
                  />
                  <select
                    id="team"
                    className="input w-full"
                    value={team}
                    onChange={(e) => setTeam(e.target.value)}
                  >
                    <option value="">{t("employee.selectTeam")}</option>
                    {teams.map((team) => (
                      <option key={team.teamId} value={team.team}>
                        {team.team}
                      </option>
                    ))}
                  </select>

                  <div className="flex flex-warp gap-8">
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
                      <div className="text-sm text-muted">
                        {t("employee.noLanguagesDefined")}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      className="checkbox checkbox-secondary bg-base-100"
                      checked={extraschicht}
                      onChange={(e) => setExtraschicht(e.target.checked)}
                    />
                    <label className="label-text">
                      {t("employee.extraShift")}
                    </label>
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      className="checkbox checkbox-success bg-base-100"
                      checked={funk}
                      onChange={(e) => setFunk(e.target.checked)}
                    />
                    <label className="label-text">
                      {t("employee.funkPosition")}
                    </label>
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      className="checkbox checkbox-primary bg-base-100"
                      checked={elder}
                      onChange={(e) => setElder(e.target.checked)}
                    />
                    <label className="label-text">{t("employee.elder")}</label>
                  </div>
                  <textarea
                    id="details"
                    placeholder={t("employee.details")}
                    className="textarea"
                    rows={3}
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                  />
                </div>
              </div>
              <div className="col-span-1 flex flex-col gap-4">
                <select
                  className="select select-bordered"
                  onChange={(e) => handleAddDay(e.target.value)}
                  value=""
                >
                  <option value="">{t("employee.addDay")}</option>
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
                <div>
                  {verfuegbareSchichten.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {verfuegbareSchichten
                        .sort((a, b) => {
                          return (
                            weekdays.indexOf(a.tag) - weekdays.indexOf(b.tag)
                          );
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
              </div>
            </div>

            <div className="modal-footer  p-0 mt-4">
              <button type="button" className="btn" onClick={onClose}>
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
                    {initialData ? t("common.saving") : t("common.adding")}
                  </>
                ) : initialData ? (
                  t("common.save")
                ) : (
                  t("common.add")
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
