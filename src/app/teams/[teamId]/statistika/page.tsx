"use client";

import useIsDesktop from "@/app/_hooks/useIsDesktop";
import {useDirectoryFrame} from "@/app/_ui/profiles/PageParts";
import {TeamStatsDesktop, TeamStatsPhone} from "@/app/_ui/profiles/TeamPage";
import {useParams} from "next/navigation";

// Statistika of a team through every competition (STATISTIKA_PLAN.md package 1; canvas Ekipa · redizajn S1, S2, D1)
export default function TeamStatsRoute() {
  const {teamId} = useParams<{teamId: string}>();
  const isDesktop = useIsDesktop();
  const embedded = useDirectoryFrame() != null;
  return isDesktop ? <TeamStatsDesktop teamId={Number(teamId)} embedded={embedded} /> : <TeamStatsPhone teamId={Number(teamId)} />;
}
