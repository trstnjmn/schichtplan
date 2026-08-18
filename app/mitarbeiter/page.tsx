"use client";

import React, { useEffect, useMemo, useState } from "react";
import { deleteDoc } from "@firebase/firestore";
import { auth, db } from "@/app/lib/firebase";
import { collection, doc, getDocs, writeBatch } from "firebase/firestore";
import { Mitarbeiter } from "@/app/lib/types";
import AddEditMitarbeiterModal from "@/app/components/AddEditMitarbeiter";
import FilterPanel from "@/app/components/FilterPanel";
import Pagination from "@/app/components/Pagination";
import MitarbeiterListe from "@/app/mitarbeiter/MitarbeiterListe";
import ViewToggle from "@/app/components/ViewToggle";
import { useViewMode } from "@/app/lib/useViewMode";
import { useData } from "@/app/lib/DataProvider";
import AdminGate from "@/app/components/AdminGate";
import { useI18n } from "@/app/lib/i18n";

const ITEMS_PER_PAGE = 24;

export default function MitarbeiterSeite() {
  const { t } = useI18n();
  const { mitarbeiterListe: mitarbeiter, dataLoaded } = useData();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterExtraschicht, setFilterExtraschicht] = useState(false);
  const [filterFunk, setFilterFunk] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMitarbeiter, setEditingMitarbeiter] = useState<
    Mitarbeiter | undefined
  >(undefined);
  const [teamFilterPositionen, setTeamFilterPositionen] = useState<string>("");
  const [languageFilter, setLanguageFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useViewMode("viewMode:mitarbeiter");

  const handleClearFilters = () => {
    setSearchTerm("");
    setFilterExtraschicht(false);
    setFilterFunk(false);
    setTeamFilterPositionen("");
    setLanguageFilter("");
  };

  useEffect(() => {
    return auth.onAuthStateChanged((user) => {
      if (!user) {
        window.location.href = "/login";
      }
    });
  }, []);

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
  }, [searchTerm, filterExtraschicht, filterFunk, teamFilterPositionen]);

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

        return (
          (teamFilterPositionen
            ? teamFilterPositionen === "Nicht zugewiesen"
              ? !item.team || item.team === ""
              : item.team === teamFilterPositionen
            : true) &&
          (languageFilter === "Keine Sprache"
            ? languages.length === 0
            : languageFilter && languageFilter !== ""
              ? languages.some(
                  (l) => l.toLowerCase() === languageFilter.toLowerCase(),
                )
              : true) &&
          (filterExtraschicht ? item.extraschicht : true) &&
          (filterFunk ? item.funk : true) &&
          normalizedName
            .toLowerCase()
            .includes(normalizedSearchTerm.toLowerCase())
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
    filterExtraschicht,
    filterFunk,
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

  const handleMitarbeiterAdded = () => {
    setCurrentPage(1);
  };

  const handleMitarbeiterUpdated = () => {
    // Wird automatisch über den Firestore-Listener aktualisiert
  };

  const handleDelete = async (mitarbeiterToDelete: Mitarbeiter) => {
    if (mitarbeiterToDelete?.mitarbeiterId) {
      const confirmDelete = window.confirm(
        t("employee.deleteConfirm", { name: mitarbeiterToDelete.name }),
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
        <p className="ml-2">{t("common.loading")}</p>
      </div>
    );
  }

  return (
    <AdminGate>
      <div className="p-4 bg-base-200">
        <FilterPanel
          storageKey="filterPanel:mitarbeiter"
          onClearFilters={handleClearFilters}
          mitarbeiterSearch={{ value: searchTerm, onChange: setSearchTerm }}
          team={{
            value: teamFilterPositionen,
            onChange: setTeamFilterPositionen,
            showUnassigned: true,
          }}
          language={{
            value: languageFilter,
            onChange: setLanguageFilter,
            showUnassigned: true,
          }}
          checkboxes={[
            {
              label: t("filter.extraShift"),
              checked: filterExtraschicht,
              onChange: setFilterExtraschicht,
              checkboxClassName: "checkbox checkbox-secondary bg-base-100",
            },
            {
              label: t("filter.funkPositions"),
              checked: filterFunk,
              onChange: setFilterFunk,
              checkboxClassName: "checkbox checkbox-success bg-base-100",
            },
          ]}
        ></FilterPanel>
        <div className="flex flex-warp gap-2 pb-4">
          <ViewToggle viewMode={viewMode} onChange={setViewMode} />
          <button className="btn btn-primary" onClick={openModal}>
            {t("employee.addEmployee")}
          </button>
        </div>

        <MitarbeiterListe
          mitarbeiter={currentMitarbeiter}
          handleEdit={handleEdit}
          handleDelete={handleDelete}
          viewMode={viewMode}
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
    </AdminGate>
  );
}
