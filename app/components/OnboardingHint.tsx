"use client";

import React, { useState, useEffect } from "react";

const STORAGE_KEY = "onboardingDismissed";

const hints = [
  "Du kannst deinen Namen über die Suche schnell finden.",
  "Markiere Deine Mitarbeiter-Karte als Favorit (Herz) um deine Schichten besser im Blick zu haben",
  "Klicke auf eine Schicht in deiner Karte, um mehr Details zu erfahren.",
  "Du kannst nach Teams und Sprachsektoren filtern.",
  "Wenn du den Filter Offene Schichten Anzeigen aktivierst, siehst du welche Schichten noch nicht vergeben sind. Sage deinem Hauptordner bescheid wenn du eine offene Schicht übernehmen möchtest",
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
          <h3 className="font-bold">Willkommen im Schichtplan!</h3>
          <ul className="list-disc list-inside text-md">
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
