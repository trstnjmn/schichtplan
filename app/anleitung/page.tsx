import AnleitungTabs, { type GuideKey } from "@/app/anleitung/AnleitungTabs";
import benutzer from "../../ANLEITUNG_BENUTZER.md";
import hauptordner from "../../ANLEITUNG_HAUPTORDNER.md";
import admin from "../../ANLEITUNG_ADMIN.md";
import sysadmin from "../../ANLEITUNG_SYSADMIN.md";

// Die Markdown-Dateien werden über next.config.ts als Text importiert. So
// funktioniert die Seite auch im Deployment, ohne zur Laufzeit Dateien lesen
// zu müssen.
const contents: Record<GuideKey, string> = {
  benutzer,
  hauptordner,
  admin,
  sysadmin,
};

export default function AnleitungPage() {
  return <AnleitungTabs contents={contents} />;
}
