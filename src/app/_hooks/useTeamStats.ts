"use client";

import {getTeamStatsAPI, type StatsCompetition} from "@/app/_fetchers/team/stats";
import {Overview, OverviewCache, useOverview} from "@/app/_hooks/useOverview";
import type {TeamStatsResponse} from "@/app/_lib/service/stats/team";
import {useCallback} from "react";

// one cache per scope: overall, and each league or tournament
const caches = new Map<string, OverviewCache<TeamStatsResponse>>();
const cacheFor = (key: string) => {
  let c = caches.get(key);
  if (!c) caches.set(key, (c = new Map()));
  return c;
};

// A team's Statistika (/teams/[teamId]/statistika, ?liga= / ?turnir= for one competition): {data, setData, error,
// missing, loading, reload}
export default function useTeamStats(teamId: number, competition: StatsCompetition = null): Overview<TeamStatsResponse> {
  const key = competition ? `${competition.kind}:${competition.id}` : "all";
  const kind = competition?.kind ?? null;
  const id = competition?.id ?? null;
  const load = useCallback((t: number) => getTeamStatsAPI(t, kind && id != null ? {kind, id} : null), [kind, id]);
  return useOverview(teamId, load, cacheFor(key), "Statistika se nije učitala.");
}
