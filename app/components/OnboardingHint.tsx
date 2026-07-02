"use client";

import React, { useState, useEffect } from "react";

const STORAGE_KEY = "onboardingDismissed";

const hints = [
  "Du kannst deinen Namen über die Suche schnell finden.",
  "Markiere deine Karte als Favorit (Herz) – deine aktuelle und nächste Schicht werden farblich hervorgehoben.",
  "Klicke auf eine Schicht in deiner Karte, um mehr Details zu erfahren.",
  "Du kannst nach Teams und Sprachsektoren filtern.",
  "Aktiviere „Offene Schichten anzeigen“, um zu sehen, welche Schichten noch nicht vergeben sind.",
  "Wechsle zur Übersicht, um alle Schichten auf einen Blick zu sehen, Parkausweise einzusehen oder die Statistik zu erkunden.",
  "In der Übersicht siehst du aktuelle Schichten farblich hervorgehoben – so erkennst du sofort, wer gerade im Dienst ist.",
];

interface OnboardingHintProps {
  isAdmin: boolean;
}

export default function OnboardingHint({ isAdmin }: OnboardingHintProps) {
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

  return (
    <div id="onboarding-hint" className="alert alert-info shadow-lg mb-4">
      <div className="flex-1">
        <div className="flex flex-col gap-1">
          <h2 className="font-bold text-2xl">Willkommen im Schichtplan!</h2>
          <ul className="list-disc list-inside text-xl">
            {hints.map((hint, i) => (
              <li key={i}>{hint}</li>
            ))}
          </ul>
        </div>
      </div>
      <button className="btn btn-sm btn-ghost mt-4" onClick={handleDismiss}>
        Schließen
      </button>
    </div>
  );
}
