"use client";

import {CompetitionStatsPage} from "@/app/_ui/profiles/HallParts";
import {useParams} from "next/navigation";

// Statistika lige (STATISTIKA_PLAN.md package 3; canvas S3, S5): Moja ekipa · Svi
export default function LeagueStatsRoute() {
  const {leagueId} = useParams<{leagueId: string}>();
  return <CompetitionStatsPage kind="league" id={Number(leagueId)} />;
}
