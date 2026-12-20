import {apiFetch, responseErrorMessage} from "@/app/_fetchers/errorMessage";
import type {CompetitionHall, HallOfFame} from "@/app/_lib/stats/competitionStats";
import type {GlobalPercents} from "@/app/_lib/stats/percents";

// "Svi" on a league or tournament; null when there is no such competition (404)
export async function getCompetitionHallAPI(kind: "league" | "tournament", id: number): Promise<CompetitionHall | null> {
  const response = await apiFetch(`/api/${kind === "league" ? "leagues" : "tournaments"}/${id}/stats`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(await responseErrorMessage(response, "Statistika se nije učitala."));
  return response.json();
}

// Kuća slavnih
export async function getHallOfFameAPI(): Promise<HallOfFame> {
  const response = await apiFetch("/api/stats/hall");
  if (!response.ok) throw new Error(await responseErrorMessage(response, "Kuća slavnih se nije učitala."));
  return response.json();
}

// Postoci on Zajednica
export async function getPercentsAPI(): Promise<GlobalPercents> {
  const response = await apiFetch("/api/stats/postoci");
  if (!response.ok) throw new Error(await responseErrorMessage(response, "Postoci se nisu učitali."));
  return response.json();
}
