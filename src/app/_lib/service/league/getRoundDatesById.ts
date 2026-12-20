import { prisma } from "@/app/_lib/prisma";

// The nights the league played: those with published rounds (a night that has only a draft isn't one yet), oldest
// first. De-duplicated in the database (#53): a season has thousands of tables but only about 30 nights, and Prisma's
// `distinct` would read every table. A date column needs no time zone handling; the epoch is left out as before.
export async function getRoundDatesByLeagueId(league_id: number): Promise<string[]> {
  const rows = await prisma.$queryRaw<{ night: string }[]>`
    SELECT DISTINCT to_char(r.round_date, 'YYYY-MM-DD') AS night
    FROM "Round" r
    JOIN "LeagueRound" lr ON lr.round_id = r.id
    WHERE lr.league_id = ${league_id}
      AND r.status = 'PUBLISHED'
      AND r.round_date IS NOT NULL
      AND r.round_date <> DATE '1970-01-01'
    ORDER BY night`;
  return rows.map((r) => r.night);
}
