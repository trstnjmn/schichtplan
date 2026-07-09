"use client";

import React, { useEffect, useMemo, useState } from "react";
import RaeumungsPositionenTable from "@/app/components/RaeumungsPositionenTable";
import TeamFilter from "@/app/components/TeamFilter";
import { auth } from "@/app/lib/firebase";
import { useData } from "@/app/lib/DataProvider";

export default function RaeumungshelferPage() {
  const { mitarbeiterListe, positionenListe, settings, dataLoaded } = useData();
  const [isAdmin, setIsAdmin] = useState(false);
  const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>("");

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setIsAdmin(!!user);
    });
    return unsubscribe;
  }, []);

  const filteredRaeumungsPositionen = useMemo(() => {
    return positionenListe.filter(
      (position) =>
        position.raeumungsposition &&
        (!teamFilterPositionen ||
          (teamFilterPositionen === "Nicht zugewiesen"
            ? !position.team
            : position.team === teamFilterPositionen)),
    );
  }, [positionenListe, teamFilterPositionen]);

  if (!dataLoaded) {
    return (
      <div className="flex justify-center items-center h-screen">
        <span className="loading loading-spinner loading-lg text-primary"></span>
        <p className="ml-2">Daten werden geladen...</p>
      </div>
    );
  }

  if (!isAdmin || !settings?.raeumungActive) {
    return null;
  }

  return (
    <div className="p-4 bg-base-200">
      <h2 className="text-2xl font-bold mb-2">Übersicht Räumungshelfer</h2>
      <div className="grid grid-cols-1 md:grid-cols-6 gap-4 mb-4">
        <div className="col-span-2 xl:col-span-1">
          <TeamFilter
            filterValue={teamFilterPositionen}
            onChange={setTeamFilterPositionen}
            showUnassigned
          />
        </div>
      </div>
      <RaeumungsPositionenTable
        positionenListe={filteredRaeumungsPositionen}
        mitarbeiterListe={mitarbeiterListe}
      />
    </div>
  );
}
