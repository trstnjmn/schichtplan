// getTeams.ts
import { onSnapshot } from "firebase/firestore";
import { teamCollection } from "@/app/lib/firestorePaths";
import { Link, Teams } from "@/app/lib/types";

export default function getTeams(
  tenantId: string,
  callback: (teams: Teams[]) => void,
): () => void {
  if (!tenantId) return () => {};

  const unsubscribe = onSnapshot(
    teamCollection(tenantId),
    (snapshot) => {
      const fetchedTeams: Teams[] = snapshot.docs.map((doc) => ({
        teamId: doc.id,
        team: doc.data().team || "",
        links: ((doc.data().links as Link[]) || []).map((linkItem) => ({
          title: linkItem.title || "",
          link: linkItem.link || "",
        })),
        color: doc.data().color || "",
        info: doc.data().info || "",
      }));

      callback(fetchedTeams.sort((a, b) => a.team.localeCompare(b.team)));
    },
    (_err) => {
      console.error(_err);
    },
  );

  return unsubscribe;
}
