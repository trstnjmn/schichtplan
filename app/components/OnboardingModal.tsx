"use client";

import React from "react";
import { ChairIcon, FunkIcon } from "@/app/components/Icons";

const STORAGE_KEY = "onboardingDismissed";

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const defaultHints = [
  "Du kannst deinen Namen über die Suche schnell finden.",
  "Du kannst nach Teams und Sprachsektoren filtern. Die gesetzten Filter bleiben gespeichert.",
  "Markiere deine Karte als Favorit (Herz).",
  "Deine aktuelle und nächste Schicht werden farblich in der favorisierten Karte hervorgehoben.",
  <>
    <span
      className="bg-green-200 rounded-lg text-black items-center p-2 py-0 px-1"
      role="alert"
    >
      Deine aktuelle Schicht wird grün hervorgehoben
    </span>
  </>,
  <>
    <span
      className="bg-blue-200 rounded-lg text-black items-center p-2 py-0 px-1"
      role="alert"
    >
      60 Minuten vor deiner Schicht wird deine nächste Schicht blau
      hervorgehoben
    </span>
  </>,
  "Klicke auf eine Schicht in deiner Karte, um mehr Details zu erfahren.",
  <>
    Das Icon: <FunkIcon /> bedeutet, dass dies eine Schicht mit Funkgerät ist.
  </>,
  <>
    Das Icon: <ChairIcon /> bedeutet, dass dies eine reservierte feste
    Dauerposition ist.
  </>,
  "Aktiviere \u201EOffene Schichten\u201C, um zu sehen, welche Schichten noch nicht vergeben sind.",
  "Möchtest du eine Offene Schicht übernehmen, dann spreche deine Hauptordner an",
  "Wechsle zur Übersicht / Schichten, um alle Schichten auf einen Blick zu sehen.",
  <>
    In der Übersicht / Schichten siehst du
    <span className="bg-green-200 rounded-lg text-black items-center p-2 py-0 px-1 ml-1">
      aktuelle Schichten farblich hervorgehoben
    </span>{" "}
    – so erkennst du sofort, wer gerade im Dienst ist.
  </>,
];

export default function OnboardingModal({
  isOpen,
  onClose,
}: OnboardingModalProps) {
  if (!isOpen) return null;

  const handleDismiss = () => {
    localStorage.setItem(STORAGE_KEY, "true");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 bg-base-300/60 flex items-center justify-center z-50"
      onClick={handleDismiss}
    >
      <div
        className="bg-base-100 rounded-lg shadow-xl p-6 w-[90%] md:w-[60%] max-h-[80vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col gap-1">
          <h2 className="font-bold text-2xl">Willkommen im Schichtplan!</h2>
          <ul className="list-disc list-inside text-xl space-y-1">
            {defaultHints.map((hint, i) => (
              <li key={i}>{hint}</li>
            ))}
          </ul>
        </div>
        <div className="flex justify-end">
          <button className="btn btn-sm btn-ghost mt-4" onClick={handleDismiss}>
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
}
