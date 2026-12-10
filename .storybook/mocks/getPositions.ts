import type { Position } from "@/app/lib/types";
import { beispielPosition, weiterePosition } from "../fixtures";

export default function getPositions(
  _tenantId: string,
  callback: (list: Position[]) => void,
): () => void {
  callback([beispielPosition, weiterePosition]);
  return () => undefined;
}
