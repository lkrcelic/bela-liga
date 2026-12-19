"use client";

import {getTeamHistoryAPI} from "@/app/_fetchers/team/history";
import {Overview, OverviewCache, useOverview} from "@/app/_hooks/useOverview";
import type {TeamHistoryResponse} from "@/app/_interfaces/teamPage";

const cache: OverviewCache<TeamHistoryResponse> = new Map();

// Moja natjecanja, Moje partije and Bedževi of a team (/teams/[teamId]/…): {data, setData, error, missing, loading, reload}
export default function useTeamHistory(teamId: number): Overview<TeamHistoryResponse> {
  return useOverview(teamId, getTeamHistoryAPI, cache, "Natjecanja i partije ekipe nisu se učitali.");
}
