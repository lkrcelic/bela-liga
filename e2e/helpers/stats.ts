// The team statistics' numbers worked out from the database (STATISTIKA_PLAN.md package 1), for the Statistika specs.
import {BYE_TEAM_ID} from "@/app/_lib/bye";
import type {Db} from "./db";

// A team with between `min` and `max` counted partije and none since yesterday (so nothing waits for O61: a night still
// on, a tournament not finished), with its partije, wins and partije with hands
export async function settledTeam(db: Db, min: number, max = 100000): Promise<{team: number; partije: number; won: number; bela: number} | undefined> {
  const [t] = await db.$queryRaw<{team: number; partije: number; won: number; bela: number}[]>`
    WITH m AS (
      SELECT x.team, r.round_date,
             (CASE WHEN x.side = 1 THEN m.player_pair1_score > m.player_pair2_score ELSE m.player_pair2_score > m.player_pair1_score END) won,
             EXISTS (SELECT 1 FROM "BelaResult" b WHERE b.match_id = m.id) hands
      FROM "Match" m
               JOIN "Round" r ON r.id = m.round_id
               CROSS JOIN LATERAL (VALUES (r.team1_id, 1), (r.team2_id, 2)) x(team, side)
      WHERE r.open = false AND r.status = 'PUBLISHED' AND (r.attendance IS NULL OR r.attendance = 'PRESENT')
        AND r.team1_id <> ${BYE_TEAM_ID} AND r.team2_id <> ${BYE_TEAM_ID}
        AND EXISTS (SELECT 1 FROM "LeagueRound" lr WHERE lr.round_id = r.id UNION SELECT 1 FROM "TournamentRound" tr WHERE tr.round_id = r.id)),
    recent AS (SELECT team FROM m WHERE round_date >= current_date - 1 GROUP BY team)
    SELECT team, count(*)::int partije, count(*) FILTER (WHERE won)::int won, count(*) FILTER (WHERE hands)::int bela FROM m
    WHERE team NOT IN (SELECT team FROM recent)
    GROUP BY team HAVING count(*) BETWEEN ${min} AND ${max} ORDER BY team LIMIT 1`;
  return t;
}

// A team's partije with hands (the threshold of 20 counts these, O60), any date
export async function belaPartijeOf(db: Db, teamId: number): Promise<number> {
  const [{n}] = await db.$queryRaw<{n: number}[]>`
    SELECT count(*)::int n FROM "Match" m JOIN "Round" r ON r.id = m.round_id
    WHERE r.open = false AND r.status = 'PUBLISHED' AND (r.attendance IS NULL OR r.attendance = 'PRESENT')
      AND (r.team1_id = ${teamId} OR r.team2_id = ${teamId}) AND r.team1_id <> ${BYE_TEAM_ID} AND r.team2_id <> ${BYE_TEAM_ID}
      AND EXISTS (SELECT 1 FROM "BelaResult" b WHERE b.match_id = m.id)`;
  return n;
}
