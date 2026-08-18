import { useCallback, useState } from "react";

export type SortDirection = "asc" | "desc";

export function useSortable() {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  const toggleSort = useCallback((key: string) => {
    setSortKey((prevKey) => {
      if (prevKey === key) {
        // Gleicher Key: Richtungswechsel auslösen
        setSortDirection((prevDir) => (prevDir === "asc" ? "desc" : "asc"));
        return key;
      }
      // Neuer Key: Richtung auf "asc" zurücksetzen
      setSortDirection("asc");
      return key;
    });
  }, []);

  // Besser noch: Komplett ohne geschachtelte Setter-Aufrufe
  /*
    const toggleSort = useCallback((key: string) => {
      if (sortKey === key) {
        setSortDirection((dir) => (dir === "asc" ? "desc" : "asc"));
      } else {
        setSortKey(key);
        setSortDirection("asc");
      }
    }, [sortKey]);
    */

  const getSorted = useCallback(
    <T>(list: T[], compare: (a: T, b: T) => number): T[] => {
      if (!sortKey) return list;
      const sorted = [...list].sort(compare);
      return sortDirection === "desc" ? sorted.reverse() : sorted;
    },
    [sortKey, sortDirection],
  );

  return { sortKey, sortDirection, toggleSort, getSorted };
}

export const compareText = (a: unknown, b: unknown): number =>
  String(a ?? "").localeCompare(String(b ?? ""), "de", {
    numeric: true,
    sensitivity: "base",
  });

export const compareBoolean = (a: unknown, b: unknown): number =>
  Number(!!a) - Number(!!b);

export const compareNumber = (a: unknown, b: unknown): number =>
  Number(a ?? 0) - Number(b ?? 0);
