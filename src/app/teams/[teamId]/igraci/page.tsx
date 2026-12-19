"use client";

import useIsDesktop from "@/app/_hooks/useIsDesktop";
import {useDirectoryFrame} from "@/app/_ui/profiles/PageParts";
import {TeamPageDesktop, TeamPlayersPhone} from "@/app/_ui/profiles/TeamPage";
import {useParams} from "next/navigation";

// Igrači of a team (canvas Ekipa · redizajn E3); on the desktop the team page shows them in its first column
export default function TeamPlayersRoute() {
  const {teamId} = useParams<{teamId: string}>();
  const isDesktop = useIsDesktop();
  const embedded = useDirectoryFrame() != null;
  return isDesktop ? <TeamPageDesktop teamId={Number(teamId)} embedded={embedded} /> : <TeamPlayersPhone teamId={Number(teamId)} />;
}
