"use client";

import useIsDesktop from "@/app/_hooks/useIsDesktop";
import {useDirectoryFrame} from "@/app/_ui/profiles/PageParts";
import {TeamStatsDesktop, TeamStatsPhone} from "@/app/_ui/profiles/TeamPage";
import {useParams, useSearchParams} from "next/navigation";

// Statistika of a team through every competition (STATISTIKA_PLAN.md package 1; canvas Ekipa · redizajn S1, S2, D1);
// ?liga=<id> or ?turnir=<id>: on that competition only (package 2; S3, S4)
export default function TeamStatsRoute() {
  const {teamId} = useParams<{teamId: string}>();
  const q = useSearchParams();
  const liga = Number(q.get("liga")) || null;
  const turnir = Number(q.get("turnir")) || null;
  const competition = liga ? {kind: "league" as const, id: liga} : turnir ? {kind: "tournament" as const, id: turnir} : null;
  const isDesktop = useIsDesktop();
  const embedded = useDirectoryFrame() != null;
  return isDesktop ? <TeamStatsDesktop teamId={Number(teamId)} embedded={embedded} competition={competition} /> : <TeamStatsPhone teamId={Number(teamId)} competition={competition} />;
}
