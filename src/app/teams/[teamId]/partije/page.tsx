"use client";

import useIsDesktop from "@/app/_hooks/useIsDesktop";
import {useDirectoryFrame} from "@/app/_ui/profiles/PageParts";
import {TeamHistoryPhone, TeamPageDesktop} from "@/app/_ui/profiles/TeamPage";
import {useParams, useSearchParams} from "next/navigation";

// Moje partije / Partije of a team (canvas Ekipa · redizajn E5); ?protiv=<team> keeps only the tables against that team
// (Vi protiv njih, O68). On the desktop the team page shows the list in a column.
export default function TeamGamesRoute() {
  const {teamId} = useParams<{teamId: string}>();
  const against = Number(useSearchParams().get("protiv")) || null;
  const isDesktop = useIsDesktop();
  const embedded = useDirectoryFrame() != null;
  return isDesktop ? <TeamPageDesktop teamId={Number(teamId)} embedded={embedded} against={against} /> : <TeamHistoryPhone teamId={Number(teamId)} page="partije" against={against} />;
}
