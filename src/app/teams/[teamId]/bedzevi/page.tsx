"use client";

import useIsDesktop from "@/app/_hooks/useIsDesktop";
import {useDirectoryFrame} from "@/app/_ui/profiles/PageParts";
import {TeamBadgesDesktop, TeamHistoryPhone} from "@/app/_ui/profiles/TeamPage";
import {useParams} from "next/navigation";

// Bedževi of a team (canvas Ekipa · redizajn B2, B4; STATISTIKA_PLAN.md O92): its trophies, the other badges later
export default function TeamBadgesRoute() {
  const {teamId} = useParams<{teamId: string}>();
  const isDesktop = useIsDesktop();
  const embedded = useDirectoryFrame() != null;
  return isDesktop ? <TeamBadgesDesktop teamId={Number(teamId)} embedded={embedded} /> : <TeamHistoryPhone teamId={Number(teamId)} page="bedzevi" />;
}
