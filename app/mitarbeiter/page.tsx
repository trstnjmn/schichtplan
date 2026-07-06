"use client";

import React, { useEffect, useState, useMemo } from "react";
import { deleteDoc } from "@firebase/firestore";
import { auth, db } from "@/app/lib/firebase";
import { doc, collection, getDocs, writeBatch } from "firebase/firestore";
import { DayWithTimeSlots, Mitarbeiter, TimeSlot } from "@/app/lib/types";
import AddEditMitarbeiterModal from "@/app/components/AddEditMitarbeiter";
import TeamFilter from "@/app/components/TeamFilter";
import SearchInput from "@/app/components/SearchInput";
import Pagination from "@/app/components/Pagination";
import MitarbeiterListe from "@/app/mitarbeiter/MitarbeiterListe";
import LanguageFilter from "@/app/components/LanguageFilter";
import { useData } from "@/app/lib/DataProvider";

const ITEMS_PER_PAGE = 24;

export default function MitarbeiterSeite() {
  const {
    mitarbeiterListe: mitarbeiterContext,
    settings,
    dataLoaded,
  } = useData();
  const [mitarbeiter, setMitarbeiter] = useState<Mitarbeiter[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchTermVerfuegbar, setSearchTermVerfuegbar] = useState("");
  const [filterExtraschicht, setFilterExtraschicht] = useState(false);
  const [filterFunk, setFilterFunk] = useState(false);
  const [filterRaeumungsposition, setFilterRaeumungsposition] = useState(false);
  const [filterElder, setFilterElder] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMitarbeiter, setEditingMitarbeiter] = useState<
    Mitarbeiter | undefined
  >(undefined);
  const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>("");
  const [languageFilter, setLanguageFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (!user) {
        window.location.href = "/login";
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    setMitarbeiter(mitarbeiterContext);
  }, [mitarbeiterContext]);

  useEffect(() => {
    const savedTeamFilter = localStorage.getItem("selectedTeam");
    if (savedTeamFilter) {
      setTeamFilterPositionen(savedTeamFilter);
    }
  }, []);

  useEffect(() => {
    const savedLanguageFilter = localStorage.getItem("selectedLanguage");
    if (savedLanguageFilter) {
      setLanguageFilter(savedLanguageFilter);
    }
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchTerm,
    searchTermVerfuegbar,
    filterExtraschicht,
    filterFunk,
    filterRaeumungsposition,
    filterElder,
    teamFilterPositionen,
  ]);

  const filteredMitarbeiter = useMemo(() => {
    return mitarbeiter
      .filter((item) => {
        const normalizedName = item.name
          ? item.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
          : "";
        const normalizedSearchTerm = searchTerm
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "");
        const languages = Array.isArray(item.languages) ? item.languages : [];

        const normalizeVerfuegbareSchichten = (
          data: DayWithTimeSlots[] | string | undefined,
        ): string => {
          if (Array.isArray(data)) {
            return data
              .map(
                (schicht) =>
                  `${schicht.tag} ${schicht.timeSlots.map((ts: TimeSlot) => `${ts.von}-${ts.bis}`).join(" ")}`,
              )
              .join(" ");
          }
          if (typeof data === "string") {
            return data;
          }
          return "";
        };
        const normalizedVerfuegbareSchichtenString =
          normalizeVerfuegbareSchichten(item.verfuegbareSchichten)
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
        const normalizedSearchTermVerfuegbar = searchTermVerfuegbar
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "");

        return (
          (teamFilterPositionen ? item.team === teamFilterPositionen : true) &&
          (languageFilter && languageFilter !== ""
            ? languages.some(
                (l) => l.toLowerCase() === languageFilter.toLowerCase(),
              )
            : true) &&
          (filterExtraschicht ? item.extraschicht : true) &&
          (filterFunk ? item.funk : true) &&
          (filterRaeumungsposition ? item.raeumungsposition : true) &&
          (filterElder ? item.elder : true) &&
          normalizedName
            .toLowerCase()
            .includes(normalizedSearchTerm.toLowerCase()) &&
          normalizedVerfuegbareSchichtenString
            .toLowerCase()
            .includes(normalizedSearchTermVerfuegbar.toLowerCase())
        );
      })
      .sort((a, b) => {
        const nameA = a.name ? a.name.toLowerCase() : "";
        const nameB = b.name ? b.name.toLowerCase() : "";
        return nameA.localeCompare(nameB);
      });
  }, [
    mitarbeiter,
    searchTerm,
    searchTermVerfuegbar,
    filterExtraschicht,
    filterFunk,
    filterRaeumungsposition,
    filterElder,
    teamFilterPositionen,
    languageFilter,
  ]);

  const paginate = (pageNumber: number) => {
    setCurrentPage(pageNumber);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const indexOfLastItem = currentPage * ITEMS_PER_PAGE;
  const indexOfFirstItem = indexOfLastItem - ITEMS_PER_PAGE;
  const currentMitarbeiter = filteredMitarbeiter.slice(
    indexOfFirstItem,
    indexOfLastItem,
  );

  const openModal = () => {
    setEditingMitarbeiter(undefined);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingMitarbeiter(undefined);
  };

  const handleEdit = (mitarbeiterItem: Mitarbeiter) => {
    setEditingMitarbeiter(mitarbeiterItem);
    setIsModalOpen(true);
  };

  const handleMitarbeiterAdded = (newMitarbeiter: Mitarbeiter) => {
    setMitarbeiter((prevMitarbeiter) => [...prevMitarbeiter, newMitarbeiter]);
    setCurrentPage(1);
  };

  const handleMitarbeiterUpdated = (updatedMitarbeiter: Mitarbeiter) => {
    setMitarbeiter((prevMitarbeiter) =>
      prevMitarbeiter.map((m) =>
        m.mitarbeiterId === updatedMitarbeiter.mitarbeiterId
          ? updatedMitarbeiter
          : m,
      ),
    );
  };

  const handleDelete = async (mitarbeiterToDelete: Mitarbeiter) => {
    if (mitarbeiterToDelete?.mitarbeiterId) {
      const confirmDelete = window.confirm(
        `Möchten du den Mitarbeiter "${mitarbeiterToDelete.name}" wirklich löschen?`,
      );
      if (confirmDelete) {
        try {
          await deleteDoc(
            doc(db, "mitarbeiter", mitarbeiterToDelete.mitarbeiterId),
          );

          const mitarbeiterId = mitarbeiterToDelete.mitarbeiterId;
          const positionsRef = collection(db, "position");
          const querySnapshot = await getDocs(positionsRef);
          const batch = writeBatch(db);

          querySnapshot.docs.forEach((docSnapshot) => {
            const data = docSnapshot.data();
            if (data.assignments) {
              const updatedAssignments = { ...data.assignments };
              let hasChanges = false;

              Object.entries(updatedAssignments).forEach(([key, value]) => {
                if (
                  value &&
                  typeof value === "object" &&
                  "mitarbeiterId" in value
                ) {
                  if (value.mitarbeiterId === mitarbeiterId) {
                    delete updatedAssignments[key];
                    hasChanges = true;
                  }
                } else if (value === mitarbeiterId) {
                  delete updatedAssignments[key];
                  hasChanges = true;
                }
              });

              if (hasChanges) {
                const positionRef = doc(db, "position", docSnapshot.id);
                batch.update(positionRef, { assignments: updatedAssignments });
              }
            }
          });

          await batch.commit();

          setMitarbeiter((prevMitarbeiter) =>
            prevMitarbeiter.filter(
              (m) => m.mitarbeiterId !== mitarbeiterToDelete.mitarbeiterId,
            ),
          );
          if (currentMitarbeiter.length === 1 && currentPage > 1) {
            setCurrentPage(currentPage - 1);
          }
        } catch (error) {
          console.error("Fehler beim Löschen des Mitarbeiters:", error);
        }
      }
    } else {
      console.error("Keine gültige Mitarbeiter-ID zum Löschen vorhanden");
    }
  };
  if (!dataLoaded) {
    return (
      <div className="flex justify-center items-center h-screen">
        <span className="loading loading-spinner loading-lg text-primary"></span>
        <p className="ml-2">Daten werden geladen...</p>
      </div>
    );
  }

  return (
    <div className="p-4 bg-base-200">
      <h2 className="text-2xl font-bold mb-2">Mitarbeiter</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-7 gap-4 mb-4">
        <button className="btn btn-primary" onClick={openModal}>
          Neuen Mitarbeiter hinzufügen
        </button>
        <SearchInput
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          placeholder="Ordner suchen ..."
        />
        <SearchInput
          searchTerm={searchTermVerfuegbar}
          setSearchTerm={setSearchTermVerfuegbar}
          placeholder="Schichten suchen ..."
        />

        <TeamFilter
          filterValue={teamFilterPositionen}
          onChange={setTeamFilterPositionen}
          showUnassigned
        />
        <LanguageFilter
          filterValue={languageFilter}
          onChange={setLanguageFilter}
        />
        <label className="flex flex-row gap-1 items-center">
          <input
            className="checkbox checkbox-secondary bg-base-100"
            type="checkbox"
            checked={filterExtraschicht}
            onChange={(e) => setFilterExtraschicht(e.target.checked)}
          />
          Extraschicht
        </label>

        <label className="flex flex-row gap-1 items-center">
          <input
            className="checkbox checkbox-success bg-base-100"
            type="checkbox"
            checked={filterFunk}
            onChange={(e) => setFilterFunk(e.target.checked)}
          />
          Funkpositionen
        </label>

        {settings?.raeumungActive && (
          <label className="flex flex-row gap-1">
            <input
              className="checkbox checkbox-warning bg-base-100"
              type="checkbox"
              checked={filterRaeumungsposition}
              onChange={(e) => setFilterRaeumungsposition(e.target.checked)}
            />
            Räumungshelfer
          </label>
        )}

        {settings?.eldersActive && (
          <label className="flex flex-row gap-1">
            <input
              className="checkbox checkbox-info bg-base-100"
              type="checkbox"
              checked={filterElder}
              onChange={(e) => setFilterElder(e.target.checked)}
            />
            Ältester
          </label>
        )}
      </div>
      <MitarbeiterListe
        mitarbeiter={currentMitarbeiter}
        handleEdit={handleEdit}
        handleDelete={handleDelete}
      />

      {filteredMitarbeiter.length > ITEMS_PER_PAGE && (
        <div className="mt-4 flex justify-center">
          <Pagination
            itemsPerPage={ITEMS_PER_PAGE}
            totalItems={filteredMitarbeiter.length}
            paginate={paginate}
            currentPage={currentPage}
          />
        </div>
      )}

      <AddEditMitarbeiterModal
        isOpen={isModalOpen}
        onClose={closeModal}
        initialData={editingMitarbeiter}
        onMitarbeiterAdded={handleMitarbeiterAdded}
        onMitarbeiterUpdated={handleMitarbeiterUpdated}
      />
    </div>
  );
}
