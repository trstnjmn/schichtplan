import type { Mitarbeiter } from "@/app/lib/types";
import { beispielMitarbeiter, weitererMitarbeiter } from "../fixtures";

export default function getMitarbeiter(
  _tenantId: string,
  callback: (list: Mitarbeiter[]) => void,
): () => void {
  callback([beispielMitarbeiter, weitererMitarbeiter]);
  return () => undefined;
}
