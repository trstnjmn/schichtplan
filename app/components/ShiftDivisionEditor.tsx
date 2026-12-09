"use client";

import React, { useState, useEffect } from "react";
import { DayWithTimeSlots, TimeSlot } from "@/app/lib/types";
import { PlusIcon, TrashIcon } from "@/app/components/Icons";
import { useI18n } from "@/app/lib/i18n";

interface ShiftDivisionEditorProps {
  dayWithTimeSlots: DayWithTimeSlots;
  onUpdate: (dayWithTimeSlots: DayWithTimeSlots) => void;
  onRemove: (tag: string) => void;
}

const parseTime = (t: string): number => {
  if (!t) return 0;
  const [h, m] = t.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};

const formatTime = (minutes: number): string => {
  const rounded = Math.round(minutes);
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

const ShiftDivisionEditor = ({
  dayWithTimeSlots,
  onUpdate,
  onRemove,
}: ShiftDivisionEditorProps) => {
  const { t } = useI18n();
  const [newVonTime, setNewVonTime] = useState("");
  const [newBisTime, setNewBisTime] = useState("");
  const [error, setError] = useState("");

  const von = dayWithTimeSlots.von ?? "";
  const bis = dayWithTimeSlots.bis ?? "";
  const teile = dayWithTimeSlots.teile ?? 1;

  useEffect(() => {
    const slots = dayWithTimeSlots.timeSlots;
    if (slots.length > 0) {
      const firstVon = slots[0].von;
      const lastBis = slots[slots.length - 1].bis;
      const count = slots.length;
      if (von !== firstVon || bis !== lastBis || teile !== count) {
        onUpdate({
          ...dayWithTimeSlots,
          von: firstVon,
          bis: lastBis,
          teile: count,
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayWithTimeSlots.timeSlots.length]);

  const vonMin = parseTime(von);
  const bisMin = parseTime(bis);
  const slotStartMin = dayWithTimeSlots.timeSlots.length
    ? Math.min(...dayWithTimeSlots.timeSlots.map((ts) => parseTime(ts.von)))
    : vonMin;
  const slotEndMin = dayWithTimeSlots.timeSlots.length
    ? Math.max(...dayWithTimeSlots.timeSlots.map((ts) => parseTime(ts.bis)))
    : bisMin;
  const rangeStartMin = slotStartMin || bisMin || 8 * 60;
  const rangeEndMin = slotEndMin || vonMin || 20 * 60;
  const rangeMin = Math.max(1, Math.min(rangeStartMin, rangeEndMin));
  const rangeMax = Math.max(rangeMin + 1, Math.max(rangeStartMin, rangeEndMin));
  const totalMin = rangeMax - rangeMin;

  const generatedSlots: TimeSlot[] = (() => {
    if (!von || !bis || bisMin <= vonMin || !teile || teile < 1 || teile > 24) {
      return [];
    }
    const part = (bisMin - vonMin) / teile;
    const slots: TimeSlot[] = [];
    for (let i = 0; i < teile; i++) {
      slots.push({
        von: formatTime(vonMin + part * i),
        bis: formatTime(vonMin + part * (i + 1)),
      });
    }
    return slots;
  })();

  const handleApplyDivision = () => {
    if (generatedSlots.length === 0) {
      setError("Bitte gültige Zeiten und eine Anzahl von 1-24 angeben.");
      return;
    }
    setError("");
    onUpdate({
      ...dayWithTimeSlots,
      von,
      bis,
      teile,
      timeSlots: generatedSlots,
    });
  };

  const handleUpdateDivision = (
    field: "von" | "bis" | "teile",
    value: string | number,
  ) => {
    setError("");
    onUpdate({ ...dayWithTimeSlots, [field]: value });
  };

  const handleAddTimeSlot = () => {
    if (!newVonTime || !newBisTime) {
      setError("Bitte gib beide Zeiten an.");
      return;
    }

    const vonDate = new Date(`2000/01/01 ${newVonTime}`);
    const bisDate = new Date(`2000/01/01 ${newBisTime}`);

    if (bisDate <= vonDate) {
      setError("Die Endzeit muss nach der Startzeit liegen.");
      return;
    }

    setError("");

    const newTimeSlot: TimeSlot = { von: newVonTime, bis: newBisTime };
    const updatedTimeSlots = [...dayWithTimeSlots.timeSlots, newTimeSlot];
    onUpdate({ ...dayWithTimeSlots, timeSlots: updatedTimeSlots });

    setNewVonTime(newBisTime);
    setNewBisTime("");
  };

  const handleRemoveTimeSlot = (index: number) => {
    const updatedTimeSlots = dayWithTimeSlots.timeSlots.filter(
      (_, i) => i !== index,
    );
    onUpdate({ ...dayWithTimeSlots, timeSlots: updatedTimeSlots });
  };

  const handleTimeSlotChange = (
    index: number,
    field: keyof TimeSlot,
    value: string,
  ) => {
    const updatedTimeSlots = [...dayWithTimeSlots.timeSlots];
    updatedTimeSlots[index] = { ...updatedTimeSlots[index], [field]: value };

    if (field === "bis" && index < updatedTimeSlots.length - 1) {
      updatedTimeSlots[index + 1] = {
        ...updatedTimeSlots[index + 1],
        von: value,
      };
    }

    onUpdate({ ...dayWithTimeSlots, timeSlots: updatedTimeSlots });
  };

  return (
    <div className="card p-4 border bg-base-100 shadow-xl rounded-lg relative">
      <div className="flex justify-between items-center mb-3">
        <h4 className="text-lg font-semibold">{dayWithTimeSlots.tag}</h4>
        <button
          type="button"
          className="btn btn-text btn-error"
          onClick={() => onRemove(dayWithTimeSlots.tag)}
        >
          Tag entfernen <TrashIcon />
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 items-end mb-2">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-base-content/70">Tagesbeginn</span>
          <input
            type="time"
            className="input"
            value={von}
            onChange={(e) => handleUpdateDivision("von", e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-base-content/70">Tagesende</span>
          <input
            type="time"
            className="input"
            value={bis}
            onChange={(e) => handleUpdateDivision("bis", e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-base-content/70">Anzahl Schichten</span>
          <input
            type="number"
            className="input"
            min={1}
            max={24}
            value={teile}
            onChange={(e) => {
              const parsed = parseInt(e.target.value, 10);
              handleUpdateDivision("teile", Number.isNaN(parsed) ? 1 : parsed);
            }}
          />
        </label>
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleApplyDivision}
        >
          Teilen
        </button>
      </div>

      <div className="mb-3">
        <div className="flex justify-between text-xs text-base-content/70 mb-1">
          <span>{formatTime(rangeMin)}</span>
          <span>{formatTime(rangeMax)}</span>
        </div>
        <div className="relative h-7 overflow-hidden">
          {dayWithTimeSlots.timeSlots.length > 0
            ? dayWithTimeSlots.timeSlots.map((ts, index) => {
                const left = ((parseTime(ts.von) - rangeMin) / totalMin) * 100;
                const width = Math.max(
                  ((parseTime(ts.bis) - parseTime(ts.von)) / totalMin) * 100,
                  1.5,
                );
                return (
                  <div
                    key={index}
                    className="absolute top-0.5 bottom-0.5 rounded border border-primary bg-primary/25 flex items-center justify-center"
                    style={{ left: `${left}%`, width: `${width}%` }}
                  >
                    <span className="text-sm leading-none text-base-content/80 truncate px-1">
                      {ts.von}-{ts.bis}
                    </span>
                  </div>
                );
              })
            : generatedSlots.length > 0 && (
                <div className="flex h-full">
                  {generatedSlots.map((ts, index) => {
                    const left =
                      ((parseTime(ts.von) - rangeMin) / totalMin) * 100;
                    const width = Math.max(
                      ((parseTime(ts.bis) - parseTime(ts.von)) / totalMin) *
                        100,
                      1.5,
                    );
                    return (
                      <div
                        key={index}
                        className="absolute top-0.5 bottom-0.5 rounded border border-dashed border-base-content/40 bg-base-content/10 flex items-center justify-center"
                        style={{ left: `${left}%`, width: `${width}%` }}
                      >
                        <span className="text-[10px] leading-none text-base-content/70 truncate px-1">
                          {ts.von}-{ts.bis}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
        </div>
        {dayWithTimeSlots.timeSlots.length > 0 &&
          generatedSlots.length > 0 &&
          JSON.stringify(dayWithTimeSlots.timeSlots) !==
            JSON.stringify(generatedSlots) && (
            <p className="text-xs text-base-content/70 mt-1">
              {generatedSlots.length} gleichmäßige Teile werden nach Klick auf
              „Gerecht aufteilen“ übernommen.
            </p>
          )}
      </div>

      <div className="flex flex-col gap-2 mb-2">
        {dayWithTimeSlots.timeSlots.map((timeSlot, index) => (
          <div key={index} className="flex gap-2 items-center justify-between">
            <input
              type="time"
              className="input"
              aria-label={t("common.timeFrom")}
              value={timeSlot.von}
              onChange={(e) =>
                handleTimeSlotChange(index, "von", e.target.value)
              }
            />
            <span className="text-sm">-</span>
            <input
              type="time"
              className="input"
              aria-label={t("common.timeTo")}
              value={timeSlot.bis}
              onChange={(e) =>
                handleTimeSlotChange(index, "bis", e.target.value)
              }
            />
            <button
              type="button"
              className="btn btn-text btn-error"
              aria-label={t("common.remove")}
              onClick={() => handleRemoveTimeSlot(index)}
            >
              <TrashIcon />
            </button>
          </div>
        ))}
      </div>
      <div className="flex gap-2 items-center justify-between">
        <input
          type="time"
          className="input"
          placeholder={t("common.timeFrom")}
          aria-label={t("common.timeFrom")}
          value={newVonTime}
          onChange={(e) => {
            setNewVonTime(e.target.value);
            setError("");
          }}
        />
        <span className="text-sm">-</span>
        <input
          type="time"
          className="input"
          placeholder={t("common.timeTo")}
          aria-label={t("common.timeTo")}
          value={newBisTime}
          onChange={(e) => {
            setNewBisTime(e.target.value);
            setError("");
          }}
          onBlur={handleAddTimeSlot}
        />
        <button
          type="button"
          className="btn btn-text btn-primary"
          aria-label={t("common.addTimeSlot")}
          onClick={handleAddTimeSlot}
        >
          <PlusIcon />
        </button>
      </div>
      {error && (
        <p role="alert" className="text-error text-sm mt-2">
          {error}
        </p>
      )}
    </div>
  );
};

export default ShiftDivisionEditor;
