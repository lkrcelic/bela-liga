import {prisma} from "@/app/_lib/prisma";
import {isDbId} from "@/app/_lib/helpers/query/dbId";
import {Viewer} from "@/app/_lib/players/privacy";
import {countedMatches} from "@/app/_lib/service/stats/load";
import {competitionHall, type CompetitionHall} from "@/app/_lib/stats/competitionStats";
import {inCompetition} from "@/app/_lib/stats/teamStats";
import type {CompetitionKind} from "@/app/_interfaces/teamPage";

// "Svi" on a league or tournament (STATISTIKA_PLAN.md package 3): its counted partije (O61) as a small hall of fame, and
// the viewer's team that played there (the Moja ekipa pill, O77). Null: no such competition.
export async function competitionHallOf(kind: CompetitionKind, id: number, viewer: Viewer, now: Date = new Date(), db: typeof prisma = prisma): Promise<CompetitionHall | null> {
  if (!isDbId(id)) return null;
  const name =
    kind === "league"
      ? (await db.league.findUnique({where: {league_id: id}, select: {league_name: true}}))?.league_name
      : (await db.tournament.findUnique({where: {tournament_id: id}, select: {tournament_name: true}}))?.tournament_name;
  if (name == null) return null;
  const matches = inCompetition(await countedMatches(now, db), kind, id);
  // the viewer's own teams, an admin's too (the photos' lookup skips an admin's teams, DECISIONS 216)
  const mine = new Set((await db.teamPlayer.findMany({where: {player_id: viewer.id}, select: {team_id: true}})).map((r) => r.team_id));
  const played = matches.flatMap((m) => [m.team1, m.team2]).find((t) => mine.has(t)) ?? null;
  return competitionHall(matches, {kind, id, name}, played);
}
