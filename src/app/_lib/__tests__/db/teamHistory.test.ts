import assert from "node:assert/strict";
import {after, before, test} from "node:test";
import {prisma} from "@/app/_lib/prisma";
import {BYE_TEAM_ID} from "@/app/_lib/bye";
import {teamHistory} from "@/app/_lib/service/team/competitions";
import {getTeamOverview} from "@/app/_lib/service/team/overview";
import {trophiesOf} from "@/app/_lib/ui/teamPage";

// The redesigned team page's history (STATISTIKA_PLAN.md package 0): a team's closed tables through its leagues and
// tournaments (the bye's tables in, DECISIONS 224; no Preskočen table), its competitions with the final place once they are over (a league from
// Ukupni poredak, a tournament from its final standings), a league it is in but hasn't played yet while it runs, and the trophies and card facts built on them (O55, O69, O92).
// Run with `npm run test:db` on a throwaway database (it adds its own leagues, teams, tournaments and tables and
// removes them afterwards). Never point it at production.

const tag = `th${Date.now()}`;
const teams: number[] = [];
const leagues: number[] = [];
const tournaments: number[] = [];
const viewer = {id: 0, player_role: "PLAYER"};

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);

async function table(data: {team1: number; team2: number; wins: [number, number]; date: Date; kolo: number; league?: number; tournament?: number; attendance?: "SKIPPED" | "NO_SHOW"}) {
  const scores: [number, number][] = [];
  for (let i = 0; i < data.wins[0]; i++) scores.push([1001, 700]);
  for (let i = 0; i < data.wins[1]; i++) scores.push([800, 1001]);
  return prisma.round.create({
    data: {
      team1_id: data.team1,
      team2_id: data.team2,
      team1_wins: data.wins[0],
      team2_wins: data.wins[1],
      open: false,
      status: "PUBLISHED",
      published_at: data.date,
      round_date: data.date,
      round_number: data.kolo,
      table_number: 1,
      attendance: data.attendance ?? null,
      attendance_at: data.attendance ? data.date : null,
      // a no-show is answered by the team that came (here always team 1)
      attendance_team_id: data.attendance === "NO_SHOW" ? data.team1 : null,
      matches: {create: scores.map(([a, b]) => ({player_pair1_score: a, player_pair2_score: b}))},
      ...(data.league ? {leagueRounds: {create: {league_id: data.league}}} : {}),
      ...(data.tournament ? {tournamentRounds: {create: {tournament_id: data.tournament}}} : {}),
    },
  });
}

let A = 0,
  B = 0,
  C = 0;
let ended = 0,
  running = 0,
  done = 0;

before(async () => {
  await prisma.team.upsert({where: {team_id: BYE_TEAM_ID}, update: {}, create: {team_id: BYE_TEAM_ID, team_name: `${tag} Bye`}});
  for (const name of ["A", "B", "C"]) teams.push((await prisma.team.create({data: {team_name: `${tag} ${name}`}})).team_id);
  [A, B, C] = teams;

  // a league that ended 40 days ago: A first, B second, C third in Ukupni poredak
  ended = (await prisma.league.create({data: {league_name: `${tag} jesen`, start_date: daysAgo(60), end_date: daysAgo(40)}})).league_id;
  // a league still running, A in it but not played yet
  running = (await prisma.league.create({data: {league_name: `${tag} zima`, start_date: daysAgo(5), end_date: daysAgo(-60)}})).league_id;
  leagues.push(ended, running);
  await prisma.leagueNight.createMany({data: [{league_id: ended, night: daysAgo(60)}, {league_id: ended, night: daysAgo(40)}, {league_id: running, night: daysAgo(-7)}]});
  for (const t of teams) await prisma.leagueTeam.create({data: {league_id: ended, team_id: t}});
  await prisma.leagueTeam.create({data: {league_id: running, team_id: A}});
  await table({team1: A, team2: B, wins: [2, 0], date: daysAgo(60), kolo: 1, league: ended});
  await table({team1: C, team2: A, wins: [1, 1], date: daysAgo(40), kolo: 1, league: ended});
  await table({team1: A, team2: BYE_TEAM_ID, wins: [2, 0], date: daysAgo(40), kolo: 2, league: ended});
  // C didn't come: A gets the table 2:0, but no partija was played (O20)
  await table({team1: A, team2: C, wins: [2, 0], date: daysAgo(40), kolo: 3, league: ended, attendance: "NO_SHOW"});
  for (const [team, score, rounds] of [
    [A, 3, 2],
    [B, 2, 1],
    [C, 1, 1],
  ]) {
    await prisma.teamScore.create({data: {team_id: team, league_id: ended, rounds_played: rounds, wins: score, score, point_difference: 0}});
  }

  // a finished tournament: B won both its tables, A second, C third
  done = (await prisma.tournament.create({data: {tournament_name: `${tag} petak`, date: daysAgo(10), rounds: 2, matches_per_round: 2, registrations_open: false, started_at: daysAgo(10)}})).tournament_id;
  tournaments.push(done);
  for (const t of teams) {
    await prisma.tournamentTeam.create({data: {tournament_id: done, team_id: t}});
  }
  await table({team1: B, team2: A, wins: [2, 0], date: daysAgo(10), kolo: 1, tournament: done});
  await table({team1: A, team2: C, wins: [2, 0], date: daysAgo(10), kolo: 2, tournament: done});
  await table({team1: B, team2: C, wins: [2, 0], date: daysAgo(10), kolo: 2, tournament: done});
  // a Preskočen table is no partija
  await table({team1: A, team2: B, wins: [0, 0], date: daysAgo(10), kolo: 3, tournament: done, attendance: "SKIPPED"});
});

after(async () => {
  await prisma.round.deleteMany({where: {OR: [{leagueRounds: {some: {league_id: {in: leagues}}}}, {tournamentRounds: {some: {tournament_id: {in: tournaments}}}}]}});
  await prisma.teamScore.deleteMany({where: {league_id: {in: leagues}}});
  await prisma.tournament.deleteMany({where: {tournament_id: {in: tournaments}}});
  await prisma.league.deleteMany({where: {league_id: {in: leagues}}});
  await prisma.team.deleteMany({where: {team_id: {in: teams}}});
  await prisma.$disconnect();
});

test("the team's tables: every closed table through leagues and tournaments, the bye's too, without Preskočen", async () => {
  const h = (await teamHistory(A, viewer))!;
  assert.deepEqual(h.games.map((g) => `${g.competition.kind}:${g.kolo}:${g.winsA}-${g.winsB}`).sort(), ["league:1:1-1", "league:1:2-0", "league:2:2-0", "league:3:2-0", "tournament:1:2-0", "tournament:2:2-0"].sort());
  // the Nedolazak table is listed with its mark
  assert.deepEqual(h.games.filter((g) => g.mark).map((g) => [g.kolo, g.mark]), [[3, "Nedolazak"]]);
  // the bye's table is listed as Slobodna runda, a won Kolo (DECISIONS 224)
  assert.deepEqual(h.games.filter((g) => g.bye).map((g) => [g.kolo, g.teamB, g.outcome]), [[2, "Slobodna runda", "pobjeda"]]);
  assert.deepEqual(h.nights[ended].length, 2);
});

test("competitions: a finished league and tournament with the final place and of N, a running league without", async () => {
  const h = (await teamHistory(A, viewer))!;
  const by = (kind: string, id: number) => h.competitions.find((c) => c.kind === kind && c.id === id);
  assert.deepEqual([by("league", ended)?.place, by("league", ended)?.of, by("league", ended)?.live], [1, 3, false]);
  assert.deepEqual([by("league", running)?.place, by("league", running)?.live], [null, true]);
  assert.deepEqual([by("tournament", done)?.place, by("tournament", done)?.of, by("tournament", done)?.sub], [2, 3, "Turnir · 2 kola"]);
  assert.deepEqual(
    trophiesOf(h.competitions).map((t) => t.title),
    ["2. mjesto", "Prvaci lige"]
  );
});

test("the card: since the first table, natjecanja · % pobjeda in partije (no Nedolazak) · trofeji, Vi protiv njih for the viewer's other teams only", async () => {
  const player = await prisma.player.create({data: {username: `${tag}p`, email: `${tag}p@test.invalid`, first_name: "Test", last_name: tag, password_hash: "x", player_role: "PLAYER"}});
  try {
    await prisma.teamPlayer.create({data: {team_id: C, player_id: player.id}});
    const overview = (await getTeamOverview(A, {id: player.id, player_role: "PLAYER"}))!;
    const card = overview.card;
    assert.equal(card.since, daysAgo(60).toISOString().slice(0, 10));
    // partije: 2-0, 1-1, 0-2 (lost to B), 2-0 → 5 won of 8; neither the Nedolazak table nor the bye's counts any
    assert.deepEqual([card.partije, card.won, card.win_pct], [8, 5, 63]);
    // natjecanja: the ended league, the running one (not played yet) and the tournament
    assert.deepEqual([card.competitions, card.leagues, card.tournaments], [3, 2, 1]);
    assert.deepEqual(card.trophies.map((t) => t.kind), ["tournament", "league"]);
    // C met A in the ended league (1-1; the Nedolazak table is no meeting) and in the tournament (0-2)
    assert.deepEqual(card.head_to_head.map((x) => [x.team_id, x.won, x.lost, x.tables]), [[C, 1, 3, 2]]);
    // on the viewer's own team there is no Vi protiv njih
    assert.deepEqual((await getTeamOverview(C, {id: player.id, player_role: "PLAYER"}))!.card.head_to_head, []);
  } finally {
    await prisma.teamPlayer.deleteMany({where: {player_id: player.id}});
    await prisma.player.delete({where: {id: player.id}});
  }
});

test("no such team, and the bye, have no history", async () => {
  assert.equal(await teamHistory(BYE_TEAM_ID, viewer), null);
  assert.equal(await teamHistory(2_000_000_000, viewer), null);
});
