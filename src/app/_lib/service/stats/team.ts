import {prisma} from "@/app/_lib/prisma";
import {isByeTeam} from "@/app/_lib/bye";
import {isDbId} from "@/app/_lib/helpers/query/dbId";
import {countedMatches} from "@/app/_lib/service/stats/load";
import {loadSnapshot} from "@/app/_lib/service/tournament/load";
import {finalPlace} from "@/app/_lib/service/tournament/views";
import {inCompetition, teamStats, tournamentStats, type TeamStats, type TournamentTeamStats} from "@/app/_lib/stats/teamStats";
import type {CompetitionKind} from "@/app/_interfaces/teamPage";
import {teamAchievements, type Achievement} from "@/app/_lib/stats/achievements";

export type TeamStatsResponse = TeamStats | TournamentTeamStats;

// A team's statistics over every counted partija, or over one league (the full catalogue, averages over that league's
// teams) or one tournament (reduced, package 2). Null: no such team, the bye, or no such competition.
export async function teamStatsOf(
  teamId: number,
  competition: {kind: CompetitionKind; id: number} | null = null,
  now: Date = new Date(),
  db: typeof prisma = prisma
): Promise<TeamStatsResponse | null> {
  if (!isDbId(teamId) || isByeTeam(teamId)) return null;
  const team = await db.team.findUnique({where: {team_id: teamId}, select: {team_id: true}});
  if (!team) return null;
  const matches = await countedMatches(now, db);
  if (!competition) return teamStats(matches, teamId);
  if (!isDbId(competition.id)) return null;
  if (competition.kind === "league") {
    const league = await db.league.findUnique({where: {league_id: competition.id}, select: {league_name: true}});
    if (!league) return null;
    return teamStats(inCompetition(matches, "league", competition.id), teamId, {kind: "league", id: competition.id, name: league.league_name});
  }
  const snapshot = await loadSnapshot(competition.id, null, db);
  if (!snapshot) return null;
  const place = snapshot.phase === "finished" ? finalPlace(snapshot, teamId) : 0;
  return tournamentStats(matches, teamId, {id: competition.id, name: snapshot.tournament.tournament_name}, place > 0 ? place : null);
}

// A team's achievements over its counted partije (package 6, DECISIONS 195); null for no such team or the bye
export async function teamAchievementsOf(teamId: number, now: Date = new Date(), db: typeof prisma = prisma): Promise<Achievement[] | null> {
  if (!isDbId(teamId) || isByeTeam(teamId)) return null;
  if (!(await db.team.findUnique({where: {team_id: teamId}, select: {team_id: true}}))) return null;
  return teamAchievements(await countedMatches(now, db), teamId);
}
