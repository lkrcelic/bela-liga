import {apiFetch, responseErrorMessage} from "@/app/_fetchers/errorMessage";
import type {TeamHistoryResponse} from "@/app/_interfaces/teamPage";

// The team page's competitions, tables and trophies; null when there is no such team (404)
export async function getTeamHistoryAPI(teamId: number): Promise<TeamHistoryResponse | null> {
  const response = await apiFetch(`/api/teams/${teamId}/history`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(await responseErrorMessage(response, "Natjecanja i partije ekipe nisu se učitali."));
  return response.json();
}
