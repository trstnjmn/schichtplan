import type { AppSettings } from "@/app/lib/types";
import { beispielSettings } from "../fixtures";

export default function getAppSettings(
  _tenantId: string,
  callback: (settings: AppSettings | null) => void,
): () => void {
  callback(beispielSettings);
  return () => undefined;
}
