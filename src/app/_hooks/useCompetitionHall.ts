"use client";

import {getCompetitionHallAPI} from "@/app/_fetchers/stats/competition";
import {Overview, OverviewCache, useOverview} from "@/app/_hooks/useOverview";
import type {CompetitionHall} from "@/app/_lib/stats/competitionStats";
import {useCallback} from "react";

const caches = {league: new Map(), tournament: new Map()} as Record<"league" | "tournament", OverviewCache<CompetitionHall>>;

// "Svi" on a league or tournament (/league/[id]/statistika, /turniri/[id]/statistika)
export default function useCompetitionHall(kind: "league" | "tournament", id: number): Overview<CompetitionHall> {
  const load = useCallback((x: number) => getCompetitionHallAPI(kind, x), [kind]);
  return useOverview(id, load, caches[kind], "Statistika se nije učitala.");
}
