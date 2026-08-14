"use client";

import React, { useState, useEffect } from "react";
import {
  ChairIcon,
  ElderIcon,
  FunkIcon,
  RaeumungspositionIcon,
} from "@/app/components/Icons";

const STORAGE_KEY = "onboardingDismissed";

interface OnboardingHintProps {
  isAdmin: boolean;
  raeumungActive?: boolean;
  eldersActive?: boolean;
  title?: string;
  hints?: React.ReactNode[];
}

export default function OnboardingHint({
  isAdmin,
  raeumungActive,
  eldersActive,
  title = "Willkommen im Schichtplan!",
  hints,
}: OnboardingHintProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const dismissed = localStorage.getItem(STORAGE_KEY);
    if (!dismissed) {
      setVisible(true);
    }
  }, []);

  const handleDismiss = () => {
    localStorage.setItem(STORAGE_KEY, "true");
    setVisible(false);
  };

  if (!visible || isAdmin) return null;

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
        Deine aktuelle Schicht wir grün hervorgehoben
      </span>
    </>,
    <>
      <span
        className="bg-blue-200 rounded-lg text-black items-center p-2 py-0 px-1"
        role="alert"
      >
        60 Minuten vor deiner Schicht wird die deine nächste Schicht blau
        hervorgehoben
      </span>
    </>,
    "Klicke auf eine Schicht in deiner Karte, um mehr Details zu erfahren.",
    <>
      Das Icon: <FunkIcon /> bedeutet, dass dies eine Schicht mit Funkgerät ist.
    </>,
    <>
      Das Icon: <ChairIcon /> bedeutet, dass dies eine reservierte feste
      Sitzposition ist.
    </>,
    ...(raeumungActive
      ? [
          <>
            Das Icon: <RaeumungspositionIcon /> bedeutet, dass dies eine
            Position für Räumungshelfer ist.
          </>,
        ]
      : []),
    ...(eldersActive
      ? [
          <>
            Das Icon: <ElderIcon /> bedeutet, dass dies eine Schicht nur für
            Älteste ist.
          </>,
        ]
      : []),
    "Aktiviere „Offene Schichten“, um zu sehen, welche Schichten noch nicht vergeben sind.",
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

  const hintList = hints || defaultHints;

  return (
    <div id="onboarding-hint" className="card p-4 shadow-lg mb-4 bg-base-100">
      <div className="flex-1">
        <div className="flex flex-col gap-1">
          <h2 className="font-bold text-2xl">{title}</h2>
          <ul className="list-disc list-inside text-xl space-y-1">
            {hintList.map((hint, i) => (
              <li key={i}>{hint}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex justify-end">
        <button className="btn btn-sm btn-ghost mt-4" onClick={handleDismiss}>
          Schließen
        </button>
      </div>
    </div>
  );
}
