import assert from "node:assert/strict";
import {after, before, test} from "node:test";
import {prisma} from "@/app/_lib/prisma";
import {BYE_TEAM_ID} from "@/app/_lib/bye";
import {leagueNightString} from "@/app/_lib/dates";
import {countedMatches, forgetStatsCache} from "@/app/_lib/service/stats/load";
import {teamAchievementsOf, teamStatsOf} from "@/app/_lib/service/stats/team";
import {competitionHallOf} from "@/app/_lib/service/stats/competition";
import type {TeamStats, TournamentTeamStats} from "@/app/_lib/stats/teamStats";

// What the team statistics count (STATISTIKA_PLAN.md package 1, O20, O61, O63): finished partije of closed, published
// league and tournament tables; not the bye, not a Nedolazak or Preskočen table; tonight's league night once it is played
// out (not before), a tournament of today once it is finished (not while it is on); the hands with their zvanja by kind;
// what is kept is computed again when the counted partije change; on one competition a league's partije and a
// tournament's reduced view with the final place once it is finished (package 2); "Svi" on a competition with the
// viewer's team that played there (package 3).
// Run with `npm run test:db` on a throwaway database. Never point it at production.

const tag = `ts${Date.now()}`;
const teams: number[] = [];
let leagueId = 0;
let tournamentId = 0;
let playedLeague = 0;
let doneTournament = 0;
const tonight = leagueNightString(new Date());
const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
const daysAgo = (n: number) => new Date(day(tonight).getTime() - n * 86_400_000);

async function table(t1: number, t2: number, date: Date, opts: {league?: number; tournament?: number; attendance?: "NO_SHOW" | "SKIPPED"; hands?: boolean} = {}) {
  return prisma.round.create({
    data: {
      team1_id: t1,
      team2_id: t2,
      team1_wins: 1,
      team2_wins: 0,
      open: false,
      status: "PUBLISHED",
      published_at: date,
      round_date: date,
      round_number: 1,
      attendance: opts.attendance ?? null,
      attendance_at: opts.attendance ? date : null,
      attendance_team_id: opts.attendance === "NO_SHOW" ? t1 : null,
      matches: {
        create: {
          player_pair1_score: 1001,
          player_pair2_score: 700,
          ...(opts.hands
            ? {
                belaResults: {
                  create: {
                    player_pair1_game_points: 100,
                    player_pair2_game_points: 62,
                    player_pair1_announcement_points: 70,
                    player_pair2_announcement_points: 0,
                    player_pair1_total_points: 170,
                    player_pair2_total_points: 62,
                    trump_caller_team: 1,
                    pass: true,
                    belaPlayerAnnouncements: {create: [{team: 1, announcement_type: "TWENTY"}, {team: 1, announcement_type: "FIFTY"}]},
                  },
                },
              }
            : {}),
        },
      },
      ...(opts.league ? {leagueRounds: {create: {league_id: opts.league}}} : {}),
      ...(opts.tournament ? {tournamentRounds: {create: {tournament_id: opts.tournament}}} : {}),
    },
  });
}

before(async () => {
  await prisma.team.upsert({where: {team_id: BYE_TEAM_ID}, update: {}, create: {team_id: BYE_TEAM_ID, team_name: `${tag} Bye`}});
  for (const n of ["A", "B"]) teams.push((await prisma.team.create({data: {team_name: `${tag} ${n}`}})).team_id);
  const [A, B] = teams;
  leagueId = (await prisma.league.create({data: {league_name: `${tag} liga`}})).league_id;
  // a tournament of today still being played: two Kolos, only the first out
  tournamentId = (await prisma.tournament.create({data: {tournament_name: `${tag} turnir`, date: day(tonight), rounds: 2, registrations_open: false, started_at: new Date()}})).tournament_id;
  // a league whose night tonight (one Kolo) is played out, and a tournament of today (one Kolo) that is finished
  playedLeague = (await prisma.league.create({data: {league_name: `${tag} odigrana`, rounds_per_night: 1}})).league_id;
  await prisma.leagueNight.create({data: {league_id: playedLeague, night: day(tonight)}});
  doneTournament = (await prisma.tournament.create({data: {tournament_name: `${tag} gotov`, date: day(tonight), rounds: 1, registrations_open: false, started_at: new Date()}})).tournament_id;
  await table(A, B, daysAgo(7), {league: leagueId, hands: true});
  await table(A, BYE_TEAM_ID, daysAgo(7), {league: leagueId});
  await table(A, B, daysAgo(7), {league: leagueId, attendance: "NO_SHOW"});
  await table(A, B, daysAgo(7), {league: leagueId, attendance: "SKIPPED"});
  // tonight's league night, not played out yet, and a tournament of today still on
  await table(A, B, day(tonight), {league: leagueId});
  await table(A, B, day(tonight), {tournament: tournamentId});
  await table(B, A, day(tonight), {league: playedLeague});
  await table(B, A, day(tonight), {tournament: doneTournament});
});

after(async () => {
  await prisma.round.deleteMany({where: {OR: [{team1_id: {in: teams}}, {team2_id: {in: teams}}]}});
  await prisma.tournament.deleteMany({where: {tournament_id: {in: [tournamentId, doneTournament]}}});
  await prisma.league.deleteMany({where: {league_id: {in: [leagueId, playedLeague]}}});
  await prisma.team.deleteMany({where: {team_id: {in: teams}}});
  forgetStatsCache();
  await prisma.$disconnect();
});

test("what counts: a past night's played partija, tonight's night once played out, today's finished tournament; no bye, Nedolazak, Preskočen, night still on or tournament still on", async () => {
  forgetStatsCache();
  const ours = (await countedMatches()).filter((m) => teams.includes(m.team1) || teams.includes(m.team2));
  const where = (m: (typeof ours)[number]) => `${m.competition.kind}:${m.competition.id}:${m.date}`;
  assert.deepEqual(ours.map(where).sort(), [`league:${leagueId}:${daysAgo(7).toISOString().slice(0, 10)}`, `league:${playedLeague}:${tonight}`, `tournament:${doneTournament}:${tonight}`].sort());
});

test("what is kept is computed again when a partija is added or its score corrected", async () => {
  forgetStatsCache();
  const before = ((await teamStatsOf(teams[0])) as TeamStats).results;
  const added = await table(teams[0], teams[1], daysAgo(3), {league: leagueId});
  const after = ((await teamStatsOf(teams[0])) as TeamStats).results;
  assert.deepEqual([after.partije, after.won], [before.partije + 1, before.won + 1]);
  // an admin corrects the new partija: team 2 won it
  await prisma.match.updateMany({where: {round_id: added.id}, data: {player_pair1_score: 700, player_pair2_score: 1001}});
  const corrected = ((await teamStatsOf(teams[0])) as TeamStats).results;
  assert.deepEqual([corrected.partije, corrected.won, corrected.lost], [after.partije, before.won, before.lost + 1]);
  await prisma.match.deleteMany({where: {round_id: added.id}});
  await prisma.round.delete({where: {id: added.id}});
});

test("the hands come with each side's zvanja by kind", async () => {
  forgetStatsCache();
  const [m] = (await countedMatches()).filter((x) => x.team1 === teams[0]);
  assert.deepEqual(m.hands, [{caller: 1, pass: true, stiglja: false, game: [100, 62], ann: [70, 0], total: [170, 62], zvanja: [[20, 50], []]}]);
});

test("the team's statistics: three partije, one with hands, still under the threshold; no such team has none", async () => {
  forgetStatsCache();
  const s = (await teamStatsOf(teams[0])) as TeamStats;
  // the past night's partija (won) and the two of today (lost): only the first has hands
  assert.deepEqual([s.results.partije, s.results.won, s.bela_partije, s.unlocked], [3, 1, 1, false]);
  assert.equal(await teamStatsOf(BYE_TEAM_ID), null);
  assert.equal(await teamStatsOf(2_000_000_000), null);
});

test("on one competition: a league's partije only with its name; a finished tournament reduced, with the team's final place; one still on has neither; no such competition has none", async () => {
  forgetStatsCache();
  const league = (await teamStatsOf(teams[0], {kind: "league", id: leagueId})) as TeamStats;
  assert.deepEqual(league.scope, {kind: "league", id: leagueId, name: `${tag} liga`});
  assert.deepEqual([league.results.partije, league.results.won], [1, 1]);
  // today's finished tournament: B won the one table, so A is second
  const t = (await teamStatsOf(teams[0], {kind: "tournament", id: doneTournament})) as TournamentTeamStats;
  assert.deepEqual([t.scope.kind, t.results.partije, t.results.lost, t.place], ["tournament", 1, 1, 2]);
  // the tournament still on: none of its partije yet and no place
  const on = (await teamStatsOf(teams[0], {kind: "tournament", id: tournamentId})) as TournamentTeamStats;
  assert.deepEqual([on.results.partije, on.place], [0, null]);
  assert.equal(await teamStatsOf(teams[0], {kind: "league", id: 2_000_000_000}), null);
  assert.equal(await teamStatsOf(teams[0], {kind: "tournament", id: 2_000_000_000}), null);
});

test("Svi on a competition: its counted partije with its name, the viewer's team that played there, none for anyone else; no such competition has none", async () => {
  forgetStatsCache();
  const player = await prisma.player.create({data: {username: `${tag}p`, email: `${tag}p@test.invalid`, first_name: "Test", last_name: tag, password_hash: "x", player_role: "PLAYER"}});
  try {
    await prisma.teamPlayer.create({data: {team_id: teams[0], player_id: player.id}});
    const hall = (await competitionHallOf("league", leagueId, {id: player.id, player_role: "PLAYER"}))!;
    // last week's one counted table (not the bye, Nedolazak or Preskočen ones, not tonight's night still on)
    assert.deepEqual([hall.scope.name, hall.counter.partije, hall.my_team_id], [`${tag} liga`, 1, teams[0]]);
    // an admin who plays in the team is its player too: Moja ekipa (the photos' lookup skips an admin's teams, which
    // hid the pill from an admin, DECISIONS 216)
    assert.equal((await competitionHallOf("league", leagueId, {id: player.id, player_role: "ADMIN"}))!.my_team_id, teams[0]);
    // the tournament still on: nothing counted yet, so the viewer's team hasn't played there
    const on = (await competitionHallOf("tournament", tournamentId, {id: player.id, player_role: "PLAYER"}))!;
    assert.deepEqual([on.counter.partije, on.my_team_id], [0, null]);
    assert.equal((await competitionHallOf("league", leagueId, {id: 2_000_000_000, player_role: "PLAYER"}))!.my_team_id, null);
    assert.equal(await competitionHallOf("league", 2_000_000_000, {id: player.id, player_role: "PLAYER"}), null);
  } finally {
    await prisma.teamPlayer.deleteMany({where: {player_id: player.id}});
    await prisma.player.delete({where: {id: player.id}});
  }
});

test("a team's achievements come from its counted partije; no such team and the bye have none (package 6)", async () => {
  forgetStatsCache();
  // A won last week's table with hands, B showed no zvanje there: Zid, once; A's other counted tables have no hands
  // and the other side above 300, so nothing else
  const a = (await teamAchievementsOf(teams[0]))!;
  assert.deepEqual(
    a.map((x) => [x.key, x.count, x.first.date]),
    [["zid", 1, daysAgo(7).toISOString().slice(0, 10)]]
  );
  assert.equal(await teamAchievementsOf(2_000_000_000), null);
  assert.equal(await teamAchievementsOf(BYE_TEAM_ID), null);
});
