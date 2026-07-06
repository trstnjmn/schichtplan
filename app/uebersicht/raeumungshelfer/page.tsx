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
        (!teamFilterPositionen || position.team === teamFilterPositionen),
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
      <div className="mb-4">
        <TeamFilter
          filterValue={teamFilterPositionen}
          onChange={setTeamFilterPositionen}
        />
      </div>
      <RaeumungsPositionenTable
        positionenListe={filteredRaeumungsPositionen}
        mitarbeiterListe={mitarbeiterListe}
      />
    </div>
  );
}
