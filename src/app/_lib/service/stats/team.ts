import {prisma} from "@/app/_lib/prisma";
import {isByeTeam} from "@/app/_lib/bye";
import {isDbId} from "@/app/_lib/helpers/query/dbId";
import {countedMatches} from "@/app/_lib/service/stats/load";
import {teamStats, type TeamStats} from "@/app/_lib/stats/teamStats";

// A team's statistics over every counted partija (null: no such team, or the bye)
export async function teamStatsOf(teamId: number, now: Date = new Date(), db: typeof prisma = prisma): Promise<TeamStats | null> {
  if (!isDbId(teamId) || isByeTeam(teamId)) return null;
  const team = await db.team.findUnique({where: {team_id: teamId}, select: {team_id: true}});
  if (!team) return null;
  return teamStats(await countedMatches(now, db), teamId);
}
