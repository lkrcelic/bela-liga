"use client";

import {CompetitionStatsPage} from "@/app/_ui/profiles/HallParts";
import {useParams} from "next/navigation";

// Statistika turnira (STATISTIKA_PLAN.md package 3; canvas S4, S6): Moja ekipa · Svi
export default function TournamentStatsRoute() {
  const {id} = useParams<{id: string}>();
  return <CompetitionStatsPage kind="tournament" id={Number(id)} />;
}
