import {apiFetch, responseErrorMessage} from "@/app/_fetchers/errorMessage";
import type {TeamStatsResponse} from "@/app/_lib/service/stats/team";
import type {Achievement} from "@/app/_lib/stats/achievements";

export type StatsCompetition = {kind: "league" | "tournament"; id: number} | null;

// A team's statistics (on one competition when given); null when there is no such team or competition (404)
export async function getTeamStatsAPI(teamId: number, competition: StatsCompetition = null): Promise<TeamStatsResponse | null> {
  const q = competition ? `?${competition.kind === "league" ? "liga" : "turnir"}=${competition.id}` : "";
  const response = await apiFetch(`/api/teams/${teamId}/stats${q}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(await responseErrorMessage(response, "Statistika se nije učitala."));
  return response.json();
}

// A team's achievements; null when there is no such team (404)
export async function getTeamAchievementsAPI(teamId: number): Promise<Achievement[] | null> {
  const response = await apiFetch(`/api/teams/${teamId}/achievements`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(await responseErrorMessage(response, "Postignuća se nisu učitala."));
  return response.json();
}
