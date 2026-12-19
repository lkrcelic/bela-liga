import {apiFetch, responseErrorMessage} from "@/app/_fetchers/errorMessage";
import type {TeamStats} from "@/app/_lib/stats/teamStats";

// A team's statistics; null when there is no such team (404)
export async function getTeamStatsAPI(teamId: number): Promise<TeamStats | null> {
  const response = await apiFetch(`/api/teams/${teamId}/stats`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(await responseErrorMessage(response, "Statistika se nije učitala."));
  return response.json();
}
