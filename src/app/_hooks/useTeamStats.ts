"use client";

import {getTeamStatsAPI} from "@/app/_fetchers/team/stats";
import {Overview, OverviewCache, useOverview} from "@/app/_hooks/useOverview";
import type {TeamStats} from "@/app/_lib/stats/teamStats";

const cache: OverviewCache<TeamStats> = new Map();

// A team's Statistika (/teams/[teamId]/statistika): {data, setData, error, missing, loading, reload}
export default function useTeamStats(teamId: number): Overview<TeamStats> {
  return useOverview(teamId, getTeamStatsAPI, cache, "Statistika se nije učitala.");
}
