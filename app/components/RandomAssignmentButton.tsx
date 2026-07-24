"use client";

import React, { useCallback, useMemo, useState } from "react";
import { writeBatch, doc } from "firebase/firestore";
import { db } from "@/app/lib/firebase";
import {
  Mitarbeiter,
  Position,
  AssignmentDetails,
  TimeSlot,
} from "@/app/lib/types";

const MAX_SHIFTS_PER_DAY = 2;
const MAX_SHIFTS_IN_3_DAYS = 4;
const MIN_BREAK_MINUTES = 15;

function getMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function overlaps(
  von1: string,
  bis1: string,
  von2: string,
  bis2: string,
): boolean {
  return (
    getMinutes(bis2) > getMinutes(von1) && getMinutes(von2) < getMinutes(bis1)
  );
}

function hasMinBreak(
  von1: string,
  bis1: string,
  von2: string,
  bis2: string,
): boolean {
  const end1 = getMinutes(bis1);
  const start2 = getMinutes(von2);
  const end2 = getMinutes(bis2);
  const start1 = getMinutes(von1);
  if (end1 <= start2) return start2 - end1 >= MIN_BREAK_MINUTES;
  if (end2 <= start1) return start1 - end2 >= MIN_BREAK_MINUTES;
  return false;
}

interface SlotInfo {
  positionsId: string;
  day: string;
  timeSlotKey: string;
  von: string;
  bis: string;
  team: string;
  funk: boolean;
  raeumungsposition: boolean;
  elder: boolean;
  language: string;
}

interface RandomAssignmentButtonProps {
  positionen: Position[];
  mitarbeiterListe: Mitarbeiter[];
  assignments: Record<string, Record<string, AssignmentDetails>>;
  setAssignmentsAction: React.Dispatch<
    React.SetStateAction<Record<string, Record<string, AssignmentDetails>>>
  >;
  handleOpenAlertModalAction: (message: string) => void;
  languageFilter?: string;
}

export default function RandomAssignmentButton({
  positionen,
  mitarbeiterListe,
  assignments,
  setAssignmentsAction,
  handleOpenAlertModalAction,
  languageFilter = "",
}: RandomAssignmentButtonProps) {
  const [isLoading, setIsLoading] = useState(false);

  // Which employees already work which positions (across all days)
  const employeePositionsMap = useMemo(() => {
    const map = new Map<string, Set<string>>();
    positionen.forEach((pos) => {
      if (!pos.assignments || !pos.positionsId) return;
      Object.values(pos.assignments).forEach((details) => {
        if (details?.mitarbeiterId) {
          if (!map.has(details.mitarbeiterId))
            map.set(details.mitarbeiterId, new Set());
          map.get(details.mitarbeiterId)!.add(pos.positionsId!);
        }
      });
    });
    return map;
  }, [positionen]);

  // Employee availability per day: employeeId -> day -> TimeSlot[]
  const availabilityMap = useMemo(() => {
    const map = new Map<string, Map<string, TimeSlot[]>>();
    mitarbeiterListe.forEach((m) => {
      if (!m.mitarbeiterId) return;
      const dayMap = new Map<string, TimeSlot[]>();
      (m.verfuegbareSchichten || []).forEach((s) => {
        dayMap.set(s.tag, s.timeSlots || []);
      });
      map.set(m.mitarbeiterId, dayMap);
    });
    return map;
  }, [mitarbeiterListe]);

  const handleRandomAssignment = useCallback(async () => {
    const confirmation = window.confirm(
      "Bist du sicher, dass du alle Mitarbeiter automatisch zuweisen möchtest?",
    );

    if (!confirmation) {
      return;
    }

    setIsLoading(true);

    // Build a lookup: for each employee, what are their existing slots (day -> { von, bis }[])
    // This comes from the original positionen data (not the working copy)
    const existingEmployeeSlots = new Map<
      string,
      Map<string, { von: string; bis: string }[]>
    >();
    positionen.forEach((pos) => {
      if (!pos.assignments || !pos.positionsId) return;
      Object.entries(pos.assignments).forEach(([timeSlotKey, details]) => {
        const mid = details?.mitarbeiterId;
        if (!mid) return;
        const [day] = timeSlotKey.split("-");
        const idx = parseInt(timeSlotKey.split("-")[1], 10);
        const ts = pos.tags?.find((t) => t.tag === day)?.timeSlots?.[idx];
        if (!ts) return;
        if (!existingEmployeeSlots.has(mid))
          existingEmployeeSlots.set(mid, new Map());
        const dayMap = existingEmployeeSlots.get(mid)!;
        if (!dayMap.has(day)) dayMap.set(day, []);
        dayMap.get(day)!.push({ von: ts.von, bis: ts.bis });
      });
    });

    // Per-day shift count for the 3-day window limit
    const existingDayCount = new Map<string, Map<string, number>>();
    positionen.forEach((pos) => {
      if (!pos.assignments || !pos.positionsId) return;
      Object.entries(pos.assignments).forEach(([timeSlotKey, details]) => {
        const mid = details?.mitarbeiterId;
        if (!mid) return;
        const [day] = timeSlotKey.split("-");
        if (!existingDayCount.has(mid)) existingDayCount.set(mid, new Map());
        const dayMap = existingDayCount.get(mid)!;
        dayMap.set(day, (dayMap.get(day) || 0) + 1);
      });
    });

    const mitarbeiterMap = new Map<string, Mitarbeiter>();
    mitarbeiterListe.forEach((m) => {
      if (m.mitarbeiterId) mitarbeiterMap.set(m.mitarbeiterId, m);
    });

    // Flatten all unassigned slots
    const normalizedLanguageFilter = languageFilter.trim().toLowerCase();

    const allSlots: SlotInfo[] = [];
    positionen.forEach((pos) => {
      if (pos.raeumungsposition || !pos.positionsId || !pos.tags) return;
      if (
        normalizedLanguageFilter &&
        normalizedLanguageFilter !== "keine sprache" &&
        pos.language?.trim().toLowerCase() !== normalizedLanguageFilter
      ) {
        return;
      }
      if (normalizedLanguageFilter === "keine sprache" && pos.language) {
        return;
      }
      pos.tags.forEach((tag) => {
        tag.timeSlots.forEach((ts, idx) => {
          const timeSlotKey = `${tag.tag}-${idx}`;
          if (assignments[pos.positionsId!]?.[timeSlotKey]?.mitarbeiterId)
            return;
          allSlots.push({
            positionsId: pos.positionsId!,
            day: tag.tag,
            timeSlotKey,
            von: ts.von,
            bis: ts.bis,
            team: pos.team || "",
            funk: pos.funk || false,
            raeumungsposition: pos.raeumungsposition || false,
            elder: pos.elder || false,
            language: pos.language || "",
          });
        });
      });
    });

    if (allSlots.length === 0) {
      handleOpenAlertModalAction("Keine offenen Schichten gefunden.");
      return;
    }

    // Working copy of assignments — we'll mutate this as we assign
    const workingAssignments: Record<
      string,
      Record<string, AssignmentDetails>
    > = {};
    positionen.forEach((p) => {
      if (p.positionsId) {
        workingAssignments[p.positionsId] = {
          ...(assignments[p.positionsId] || {}),
        };
      }
    });

    // For each candidate, check if they can take this slot given current state
    const canAssign = (
      mid: string,
      slot: SlotInfo,
      dayAssignCount: Map<string, Map<string, number>>,
    ): boolean => {
      const m = mitarbeiterMap.get(mid);
      if (!m) return false;

      // Criteria match
      if (slot.team && m.team !== slot.team) return false;
      if (slot.funk && !m.funk) return false;
      if (slot.elder && !m.elder) return false;
      if (
        slot.language &&
        !m.languages?.some(
          (language) =>
            language?.trim().toLowerCase() ===
            slot.language.trim().toLowerCase(),
        )
      ) {
        return false;
      }

      // Availability
      const dayAvail = availabilityMap.get(mid)?.get(slot.day);
      if (!dayAvail) return false;
      const fits = dayAvail.some(
        (ts) =>
          getMinutes(slot.von) >= getMinutes(ts.von) &&
          getMinutes(slot.bis) <= getMinutes(ts.bis),
      );
      if (!fits) return false;

      // Max 2 per day (existing + already assigned this round)
      const existingCount =
        existingEmployeeSlots.get(mid)?.get(slot.day)?.length || 0;
      const newCount = dayAssignCount.get(mid)?.get(slot.day) || 0;
      if (existingCount + newCount >= MAX_SHIFTS_PER_DAY) return false;

      // If any day has 2 shifts, all other days max 1
      const allDays = ["Freitag", "Samstag", "Sonntag"];
      const dayCountsFinal = allDays.map((d) => {
        if (d === slot.day) return existingCount + newCount + 1;
        const exist = existingEmployeeSlots.get(mid)?.get(d)?.length || 0;
        const nuew = dayAssignCount.get(mid)?.get(d) || 0;
        return exist + nuew;
      });
      if (dayCountsFinal.some((c) => c >= 2)) {
        const slotDayIdx = allDays.indexOf(slot.day);
        const otherDaysMaxOne = dayCountsFinal.every(
          (c, i) => i === slotDayIdx || c <= 1,
        );
        if (!otherDaysMaxOne) return false;
      }

      // Max 4 total across all 3 days (existing + newly assigned + this slot)
      let totalAllDays = 0;
      if (existingDayCount.has(mid)) {
        for (const c of existingDayCount.get(mid)!.values()) totalAllDays += c;
      }
      if (dayAssignCount.has(mid)) {
        for (const c of dayAssignCount.get(mid)!.values()) totalAllDays += c;
      }
      if (totalAllDays + 1 > MAX_SHIFTS_IN_3_DAYS) return false;

      // Min 15 min break with existing slots
      const existSlots = existingEmployeeSlots.get(mid)?.get(slot.day) || [];
      const hasExistingOverlap = existSlots.some(
        (s) =>
          overlaps(slot.von, slot.bis, s.von, s.bis) ||
          !hasMinBreak(slot.von, slot.bis, s.von, s.bis),
      );
      if (hasExistingOverlap) return false;

      // Min 15 min break with newly assigned slots this round
      for (const [posId, slots] of Object.entries(workingAssignments)) {
        for (const [tsKey, details] of Object.entries(slots)) {
          if (details?.mitarbeiterId !== mid) continue;
          if (!tsKey.startsWith(slot.day)) continue;
          const pos = positionen.find((p) => p.positionsId === posId);
          const idx = parseInt(tsKey.split("-")[1], 10);
          const ts = pos?.tags?.find((t) => t.tag === slot.day)?.timeSlots?.[
            idx
          ];
          if (
            ts &&
            (overlaps(slot.von, slot.bis, ts.von, ts.bis) ||
              !hasMinBreak(slot.von, slot.bis, ts.von, ts.bis))
          )
            return false;
        }
      }

      return true;
    };

    // Score candidates: higher = better
    const scoreCandidate = (
      mid: string,
      slot: SlotInfo,
      dayAssignCount: Map<string, Map<string, number>>,
    ): number => {
      let score = 0;

      // Already works this position → +5 (continuity!)
      if (employeePositionsMap.get(mid)?.has(slot.positionsId)) {
        score += 5;
      }

      // Language mismatch → -3
      if (slot.language) {
        const m = mitarbeiterMap.get(mid);
        if (!m?.languages?.includes(slot.language)) score -= 3;
      }

      // Same team (and not already at this position) → +1
      const m = mitarbeiterMap.get(mid);
      if (m?.team === slot.team) score += 1;

      // Prefer fewer shifts per day
      const existingCount =
        existingEmployeeSlots.get(mid)?.get(slot.day)?.length || 0;
      const newCount = dayAssignCount.get(mid)?.get(slot.day) || 0;
      score -= existingCount + newCount;

      // Prefer fewer shifts total across all 3 days
      let totalShifts = 0;
      if (existingDayCount.has(mid)) {
        for (const c of existingDayCount.get(mid)!.values()) totalShifts += c;
      }
      if (dayAssignCount.has(mid)) {
        for (const c of dayAssignCount.get(mid)!.values()) totalShifts += c;
      }
      score -= totalShifts;

      return score;
    };

    // Candidates for each slot, sorted by score
    const dayAssignCount = new Map<string, Map<string, number>>();
    const assignmentsMade: { posId: string; mid: string }[] = [];

    // Split sitzplatz slots from regular slots
    const sitzplatzSlots: SlotInfo[] = [];
    const regularSlots: SlotInfo[] = [];
    for (const slot of allSlots) {
      const pos = positionen.find((p) => p.positionsId === slot.positionsId);
      if (pos?.sitzplatz) {
        sitzplatzSlots.push(slot);
      } else {
        regularSlots.push(slot);
      }
    }

    // Group sitzplatz slots by position
    const sitzplatzGroups = new Map<string, SlotInfo[]>();
    for (const slot of sitzplatzSlots) {
      if (!sitzplatzGroups.has(slot.positionsId)) {
        sitzplatzGroups.set(slot.positionsId, []);
      }
      sitzplatzGroups.get(slot.positionsId)!.push(slot);
    }

    // Handle sitzplatz positions: assign ALL slots to the same best employee
    for (const [, slots] of sitzplatzGroups) {
      const candidates = mitarbeiterListe
        .filter((m) => m.mitarbeiterId)
        .filter((m) =>
          slots.every((s) => canAssign(m.mitarbeiterId!, s, dayAssignCount)),
        );

      if (candidates.length === 0) continue;

      const scored = candidates.map((m) => ({
        mid: m.mitarbeiterId!,
        score: slots.reduce(
          (sum, s) => sum + scoreCandidate(m.mitarbeiterId!, s, dayAssignCount),
          0,
        ),
      }));
      scored.sort((a, b) => b.score - a.score);
      const best = scored[0].mid;

      for (const slot of slots) {
        if (!workingAssignments[slot.positionsId]) {
          workingAssignments[slot.positionsId] = {};
        }
        if (
          workingAssignments[slot.positionsId]?.[slot.timeSlotKey]
            ?.mitarbeiterId
        )
          continue;

        workingAssignments[slot.positionsId][slot.timeSlotKey] = {
          mitarbeiterId: best,
          parkausweisAbgegeben: false,
          parkausweisErhalten: false,
        };
        assignmentsMade.push({ posId: slot.positionsId, mid: best });

        if (!dayAssignCount.has(best)) dayAssignCount.set(best, new Map());
        const dmap = dayAssignCount.get(best)!;
        dmap.set(slot.day, (dmap.get(slot.day) || 0) + 1);
      }
    }

    // Process regular slots with fewest candidates first (constraint propagation)
    const slotOrder = regularSlots.map((slot) => {
      const candidates = mitarbeiterListe
        .filter(
          (m) =>
            m.mitarbeiterId && canAssign(m.mitarbeiterId, slot, dayAssignCount),
        )
        .map((m) => m.mitarbeiterId!);
      return { slot, candidates };
    });
    slotOrder.sort((a, b) => a.candidates.length - b.candidates.length);

    for (const { slot, candidates } of slotOrder) {
      if (candidates.length === 0) continue;

      // Safety check: skip if already assigned
      if (
        workingAssignments[slot.positionsId]?.[slot.timeSlotKey]?.mitarbeiterId
      )
        continue;

      // Re-filter: candidates may have been taken since we sorted
      const stillAvailable = candidates.filter((mid) =>
        canAssign(mid, slot, dayAssignCount),
      );
      if (stillAvailable.length === 0) continue;

      // Score and pick best
      const scored = stillAvailable.map((mid) => ({
        mid,
        score: scoreCandidate(mid, slot, dayAssignCount),
      }));
      scored.sort((a, b) => b.score - a.score);
      const best = scored[0].mid;

      // Assign
      if (!workingAssignments[slot.positionsId]) {
        workingAssignments[slot.positionsId] = {};
      }
      if (
        workingAssignments[slot.positionsId]?.[slot.timeSlotKey]?.mitarbeiterId
      )
        continue;

      workingAssignments[slot.positionsId][slot.timeSlotKey] = {
        mitarbeiterId: best,
        parkausweisAbgegeben: false,
        parkausweisErhalten: false,
      };

      assignmentsMade.push({ posId: slot.positionsId, mid: best });

      if (!dayAssignCount.has(best)) dayAssignCount.set(best, new Map());
      const dmap = dayAssignCount.get(best)!;
      dmap.set(slot.day, (dmap.get(slot.day) || 0) + 1);
    }

    if (assignmentsMade.length === 0) {
      handleOpenAlertModalAction(
        "Es konnten keine Schichten zugewiesen werden. Alle passenden Mitarbeiter sind bereits ausgelastet oder es gibt keine passenden Kandidaten.",
      );
      setIsLoading(false);
      return;
    }

    // Batch write
    const batch = writeBatch(db);
    const updatedPositions = new Set<string>();

    assignmentsMade.forEach(({ posId }) => {
      const posAssignments = workingAssignments[posId] || {};
      batch.update(doc(db, "position", posId), { assignments: posAssignments });
      updatedPositions.add(posId);
    });

    try {
      await batch.commit();
      setAssignmentsAction((prev) => {
        const newState = { ...prev };
        updatedPositions.forEach((posId) => {
          newState[posId] = { ...(workingAssignments[posId] || {}) };
        });
        return newState;
      });
      handleOpenAlertModalAction(
        `${assignmentsMade.length} Schichte(n) erfolgreich zugewiesen. Mitarbeiter wurden bevorzugt an Positionen gesetzt, die sie bereits besetzen.`,
      );
    } catch (error) {
      console.error("Fehler bei der zufälligen Zuweisung (Batch):", error);
      handleOpenAlertModalAction("Fehler bei der zufälligen Zuweisung.");
      setIsLoading(false);
    } finally {
      setIsLoading(false);
    }
  }, [
    positionen,
    mitarbeiterListe,
    assignments,
    employeePositionsMap,
    availabilityMap,
    handleOpenAlertModalAction,
    setAssignmentsAction,
    languageFilter,
  ]);

  return (
    <button
      className="btn btn-secondary w-full"
      onClick={handleRandomAssignment}
      aria-label="Schichten automatisch zuweisen"
    >
      {isLoading ? (
        <>
          <span
            className="spinner-border spinner-border-sm"
            role="status"
            aria-hidden="true"
          ></span>
          <span>Weise zu...</span>
        </>
      ) : (
        "Automatisch zuweisen"
      )}
    </button>
  );
}
