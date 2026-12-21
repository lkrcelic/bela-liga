"use client";

import useIsDesktop from "@/app/_hooks/useIsDesktop";
import {useDirectoryFrame} from "@/app/_ui/profiles/PageParts";
import {TeamHistoryPhone, TeamPageDesktop} from "@/app/_ui/profiles/TeamPage";
import {useParams} from "next/navigation";

// Moja natjecanja / Natjecanja of a team (canvas Ekipa · redizajn E4); on the desktop the team page shows it in a column
export default function TeamCompetitionsRoute() {
  const {teamId} = useParams<{teamId: string}>();
  const isDesktop = useIsDesktop();
  const embedded = useDirectoryFrame() != null;
  return isDesktop ? <TeamPageDesktop teamId={Number(teamId)} embedded={embedded} /> : <TeamHistoryPhone teamId={Number(teamId)} page="natjecanja" />;
}
