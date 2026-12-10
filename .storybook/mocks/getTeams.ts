import type { Teams } from "@/app/lib/types";
import { beispielTeams } from "../fixtures";

export default function getTeams(
  _tenantId: string,
  callback: (list: Teams[]) => void,
): () => void {
  callback(beispielTeams);
  return () => undefined;
}
