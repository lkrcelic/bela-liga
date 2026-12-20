import assert from "node:assert/strict";
import {after, before, test} from "node:test";
import {PrismaClient, type Prisma} from "@prisma/client";

// A league's nights (getRoundDatesByLeagueId: Dnevni poredak's dates, the +/− of Ukupni poredak): the dates of its
// published rounds, each once, oldest first; not a draft, not another league's. They are de-duplicated in the
// database (#53): a season has thousands of tables and only about 30 nights, so the query must not read every table.
// Run with `npm run test:db` on a throwaway database. Never point it at production.

// The service's prisma is the global one (_lib/prisma.ts): put a client that logs its SQL there before it is loaded.
const prisma = new PrismaClient({log: [{emit: "event", level: "query"}]});
(global as unknown as {prisma: PrismaClient}).prisma = prisma;
const queries: string[] = [];
(prisma as PrismaClient<Prisma.PrismaClientOptions, "query">).$on("query", (e) => queries.push(e.query));

const tag = `rd${Date.now()}`;
let leagueId = 0;
let otherLeague = 0;
const teams: number[] = [];
const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

async function table(league: number, date: string, status: "PUBLISHED" | "DRAFT", round: number, number: number) {
  const [t1, t2] = teams;
  await prisma.round.create({
    data: {
      team1_id: t1,
      team2_id: t2,
      round_date: day(date),
      round_number: status === "PUBLISHED" ? round : null,
      draft_order: status === "PUBLISHED" ? null : round,
      table_number: number,
      status,
      published_at: status === "PUBLISHED" ? day(date) : null,
      leagueRounds: {create: {league_id: league}},
    },
  });
}

before(async () => {
  leagueId = (await prisma.league.create({data: {league_name: `${tag} liga`}})).league_id;
  otherLeague = (await prisma.league.create({data: {league_name: `${tag} druga`}})).league_id;
  for (const n of ["A", "B"]) teams.push((await prisma.team.create({data: {team_name: `${tag} ${n}`}})).team_id);
  // two nights of two Kolos with three tables each, created out of order
  for (const date of ["2025-02-11", "2025-02-04"]) for (const round of [1, 2]) for (const n of [1, 2, 3]) await table(leagueId, date, "PUBLISHED", round, n);
  // a night that has only a draft isn't one yet; another league's night isn't this league's
  await table(leagueId, "2025-02-18", "DRAFT", 1, 1);
  await table(otherLeague, "2025-02-25", "PUBLISHED", 1, 1);
});

after(async () => {
  await prisma.round.deleteMany({where: {leagueRounds: {some: {league_id: {in: [leagueId, otherLeague]}}}}});
  await prisma.league.deleteMany({where: {league_id: {in: [leagueId, otherLeague]}}});
  await prisma.team.deleteMany({where: {team_id: {in: teams}}});
  await prisma.$disconnect();
});

test("a league's nights are the dates of its published rounds, each once, oldest first", async () => {
  const {getRoundDatesByLeagueId} = await import("@/app/_lib/service/league/getRoundDatesById");
  assert.deepEqual(await getRoundDatesByLeagueId(leagueId), ["2025-02-04", "2025-02-11"]);
});

test("the nights are de-duplicated in the database, not by reading every table of the league", async () => {
  const {getRoundDatesByLeagueId} = await import("@/app/_lib/service/league/getRoundDatesById");
  queries.length = 0;
  await getRoundDatesByLeagueId(leagueId);
  const reads = queries.filter((q) => q.includes('"Round"'));
  assert.equal(reads.length, 1, reads.join("\n"));
  assert.match(reads[0], /SELECT DISTINCT/i);
});
