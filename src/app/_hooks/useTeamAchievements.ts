"use client";

import {getTeamAchievementsAPI} from "@/app/_fetchers/team/stats";
import {Overview, OverviewCache, useOverview} from "@/app/_hooks/useOverview";
import type {Achievement} from "@/app/_lib/stats/achievements";

const cache: OverviewCache<Achievement[]> = new Map();

// A team's achievements (Bedževi, /teams/[teamId]/bedzevi)
export default function useTeamAchievements(teamId: number): Overview<Achievement[]> {
  return useOverview(teamId, getTeamAchievementsAPI, cache, "Postignuća se nisu učitala.");
}
