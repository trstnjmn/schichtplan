"use client";

import React, { useEffect, useState, useRef } from "react";
import getTeams from "@/app/lib/getTeams";
import getAppSettings from "@/app/lib/getAppSettings";
import { addDoc, deleteDoc, updateDoc } from "firebase/firestore";
import { positionCollection, positionDoc } from "@/app/lib/firestorePaths";
import { useTenant } from "@/app/lib/TenantProvider";
import { Position, Teams, DayWithTimeSlots } from "@/app/lib/types";
import ShiftDivisionEditor from "@/app/components/ShiftDivisionEditor";
import ClientTipTap from "@/app/components/ClientTipTap";
import { useI18n } from "@/app/lib/i18n";
import { useDialogA11y } from "@/app/lib/useDialogA11y";

interface PositionModalProbs {
  isOpen: boolean;
  onClose: () => void;
  initialPosition: Position | null;
  onPositionAdded?: (newPosition: Position) => void;
  onPositionUpdated?: (updatedPosition: Position) => void;
  onPositionDeleted?: (deletedPositionId: string) => void;
}

const AddPosition = ({
  isOpen,
  onClose,
  initialPosition,
  onPositionAdded,
  onPositionUpdated,
  onPositionDeleted,
}: PositionModalProbs) => {
  const { t } = useI18n();
  const { tenantId } = useTenant();
  const [position, setPosition] = useState("");
  const [tags, setTags] = useState<DayWithTimeSlots[]>([]);
  const [funk, setFunk] = useState(false);
  const [elder, setElder] = useState(false);
  const [sitzplatz, setSitzplatz] = useState(false);
  const [openEnd, setOpenEnd] = useState(false);
  const [details, setDetails] = useState("");
  const [team, setTeam] = useState("");
  const [mitarbeiter, setMitarbeiter] = useState("");
  const [teams, setTeams] = useState<Teams[]>([]);
  const [wegweiser, setWegweiser] = useState("");
  const [wegweiserUrl, setWegweiserUrl] = useState("");
  const [language, setLanguage] = useState("");
  const [availableLanguages, setAvailableLanguages] = useState<string[]>([]);
  const [activeDays, setActiveDays] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const allDays = activeDays;

  useEffect(() => {
    if (initialPosition) {
      setPosition(initialPosition.position ?? "");
      setWegweiser(initialPosition.wegweiser ?? "");
      setWegweiserUrl(initialPosition.wegweiserUrl ?? "");
      setLanguage(initialPosition.language ?? "");

      if (initialPosition.tags) {
        setTags(initialPosition.tags);
      } else {
        setTags([]);
      }

      setFunk(initialPosition.funk ?? false);
      setElder(initialPosition.elder ?? false);
      setSitzplatz(initialPosition.sitzplatz ?? false);
      setOpenEnd(initialPosition.openEnd ?? false);
      setDetails(initialPosition.details ?? "");
      setTeam(initialPosition.team ?? "");
      setMitarbeiter(initialPosition.mitarbeiter ?? "");
    } else {
      setPosition("");
      setTags(activeDays.map((day) => ({ tag: day, timeSlots: [] })));
      setFunk(false);
      setElder(false);
      setSitzplatz(false);
      setOpenEnd(false);
      setDetails("");
      setTeam("");
      setMitarbeiter("");
      setWegweiser("");
      setWegweiserUrl("");
      setLanguage("");
    }
  }, [initialPosition, isOpen, activeDays]);

  useEffect(() => {
    if (!tenantId) return;

    const unsubTeams = getTeams(tenantId, (fetchedTeams) => {
      setTeams(fetchedTeams);
    });

    const unsubSettings = getAppSettings(tenantId, (settings) => {
      if (settings) {
        setAvailableLanguages(settings.languages || []);
        if (settings.activeDays && settings.activeDays.length > 0) {
          setActiveDays(settings.activeDays);
        }
      }
    });

    return () => {
      unsubTeams();
      unsubSettings();
    };
  }, [tenantId]);

  const handleRemoveTag = (dayToRemove: string) => {
    setTags(tags.filter((t) => t.tag !== dayToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    const positionsDataToSave = {
      position,
      tags,
      funk,
      elder,
      sitzplatz,
      openEnd,
      details,
      team,
      mitarbeiter: mitarbeiter,
      wegweiser,
      wegweiserUrl,
      language,
    };

    try {
      if (!tenantId) throw new Error("Kein Tenant ausgewählt.");

      if (initialPosition?.positionsId) {
        const positionsDocRef = positionDoc(
          tenantId,
          initialPosition.positionsId,
        );
        await updateDoc(positionsDocRef, positionsDataToSave);
        onPositionUpdated?.({
          positionsId: initialPosition.positionsId,
          ...positionsDataToSave,
        });
      } else {
        const docRef = await addDoc(
          positionCollection(tenantId),
          positionsDataToSave,
        );
        onPositionAdded?.({ positionsId: docRef.id, ...positionsDataToSave });
      }
      onClose();
    } catch (error) {
      window.alert(t("position.saveError"));
      console.error(
        "Fehler beim Hinzufügen/Aktualisieren der Position:",
        error,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (initialPosition?.positionsId) {
      try {
        if (!tenantId) return;
        const positionsDocRef = positionDoc(
          tenantId,
          initialPosition.positionsId,
        );
        await deleteDoc(positionsDocRef);
        onPositionDeleted?.(initialPosition.positionsId);
        onClose();
      } catch (error) {
        window.alert(t("position.deleteError"));
        console.error("Fehler beim Löschen der Position:", error);
      }
    }
  };

  const handleUpdateTags = (updatedDay: DayWithTimeSlots) => {
    setTags((prev) =>
      prev.map((t) => (t.tag === updatedDay.tag ? updatedDay : t)),
    );
  };

  const handleAddDay = (day: string) => {
    if (day && !tags.some((t) => t.tag === day)) {
      setTags((prevTags) => [...prevTags, { tag: day, timeSlots: [] }]);
    }
  };

  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogA11y(isOpen, dialogRef, onClose);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-base-300/60 flex items-center justify-center z-50 p-4"
      aria-hidden="true"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="position-modal-title"
        tabIndex={-1}
        className="modal-content max-h-11/12"
      >
        <div className="modal-header">
          <h2 id="position-modal-title" className="modal-title">
            {initialPosition?.positionsId
              ? t("position.editPosition", { name: position })
              : t("position.newPosition")}
          </h2>
          <button
            type="button"
            className="btn btn-text btn-circle btn-sm absolute end-3 top-3"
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
            <div className="grid md:grid-cols-2 grid-cols-1 gap-2">
              <div className="col-span-1">
                <div className="flex flex-col gap-2">
                  <div>
                    <input
                      type="text"
                      id="position"
                      className="input"
                      value={position}
                      onChange={(e) => setPosition(e.target.value)}
                      placeholder={t("position.positionName")}
                      required
                    />
                  </div>
                  <div>
                    <select
                      id="team"
                      className="select"
                      value={team}
                      onChange={(e) => setTeam(e.target.value)}
                    >
                      <option value="">{t("position.selectTeam")}</option>
                      {teams.map((team) => (
                        <option key={team.teamId} value={team.team}>
                          {team.team}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <select
                      id="language"
                      className="select"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                    >
                      <option value="">{t("position.selectLanguage")}</option>
                      {availableLanguages.length > 0 ? (
                        availableLanguages.map((lang) => (
                          <option key={lang} value={lang}>
                            {lang}
                          </option>
                        ))
                      ) : (
                        <option value="" disabled>
                          {t("position.noLanguagesDefined")}
                        </option>
                      )}
                    </select>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <div className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        className="checkbox checkbox-success bg-base-100"
                        checked={funk}
                        onChange={(e) => setFunk(e.target.checked)}
                      />
                      <label className="label-text">{t("position.funk")}</label>
                    </div>
                    <div className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        className="checkbox checkbox-secondary bg-base-100"
                        checked={sitzplatz}
                        onChange={(e) => setSitzplatz(e.target.checked)}
                      />
                      <label className="label-text">
                        {t("position.longShift")}
                      </label>
                    </div>
                    <div className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        className="checkbox checkbox-warning bg-base-100"
                        checked={openEnd}
                        onChange={(e) => setOpenEnd(e.target.checked)}
                      />
                      <label className="label-text">
                        {t("position.openEnd")}
                      </label>
                    </div>
                    <div className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        className="checkbox checkbox-primary bg-base-100"
                        checked={elder}
                        onChange={(e) => setElder(e.target.checked)}
                      />
                      <label className="label-text">
                        {t("position.elderPosition")}
                      </label>
                    </div>
                  </div>

                  <div>
                    <input
                      type="text"
                      id="wegweiser"
                      className="input"
                      value={wegweiser}
                      onChange={(e) => setWegweiser(e.target.value)}
                      placeholder={t("position.wegweiser")}
                    />
                  </div>
                  <div>
                    <ClientTipTap
                      initialContent={details}
                      onContentChange={(newContent) => setDetails(newContent)}
                      placeholder={t("position.detailsPlaceholder")}
                    />
                  </div>
                </div>
              </div>
              <div className="col-span-1 flex flex-col gap-1">
                <div>
                  <select
                    className="select select-bordered"
                    onChange={(e) => handleAddDay(e.target.value)}
                    value=""
                  >
                    <option value="">{t("position.addDay")}</option>
                    {allDays
                      .filter((day) => !tags.some((t) => t.tag === day))
                      .map((day) => (
                        <option key={day} value={day}>
                          {day}
                        </option>
                      ))}
                  </select>
                </div>
                {tags.length > 0 && (
                  <div className="flex flex-col gap-1">
                    {tags
                      .sort(
                        (a, b) =>
                          allDays.indexOf(a.tag) - allDays.indexOf(b.tag),
                      )
                      .map((tagWithTimeSlots) => (
                        <ShiftDivisionEditor
                          key={tagWithTimeSlots.tag}
                          dayWithTimeSlots={tagWithTimeSlots}
                          onUpdate={handleUpdateTags}
                          onRemove={handleRemoveTag}
                        />
                      ))}
                  </div>
                )}
              </div>
            </div>

            <div className="modal-footer  p-0 mt-4">
              <button type="button" className="btn" onClick={onClose}>
                {t("common.cancel")}
              </button>
              {initialPosition?.positionsId && (
                <button
                  type="button"
                  className="btn btn-error"
                  onClick={handleDelete}
                >
                  {t("common.delete")}
                </button>
              )}
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="loading loading-spinner"></span>
                    {initialPosition?.positionsId
                      ? t("common.saving")
                      : t("common.adding")}
                  </>
                ) : initialPosition?.positionsId ? (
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

export default AddPosition;
