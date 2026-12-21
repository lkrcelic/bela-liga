import assert from "node:assert/strict";
import {after, before, test} from "node:test";
import {prisma} from "@/app/_lib/prisma";
import {BYE_TEAM_ID} from "@/app/_lib/bye";
import {leagueNightString} from "@/app/_lib/dates";
import {countedMatches, forgetStatsCache} from "@/app/_lib/service/stats/load";
import {forgetPodiums, podiumsOf} from "@/app/_lib/service/stats/hall";
import {playerTrophiesOf} from "@/app/_lib/service/stats/player";
import {hallOfFame} from "@/app/_lib/stats/competitionStats";
import {percentsOf} from "@/app/_lib/service/stats/percents";
import {globalPercents} from "@/app/_lib/stats/percents";

// Kuća slavnih's trophies (STATISTIKA_PLAN.md package 4, O55, O62): the top three of a league that is over (among the
// teams that played: D, in the league with no table, ranks above B but gets nothing) and of a finished tournament; a
// league still on and a tournament still on give none. The hall counts the partije of both.
// Run with `npm run test:db` on a throwaway database. Never point it at production.

const tag = `hl${Date.now()}`;
const teams: number[] = [];
const leagues: number[] = [];
const tournaments: number[] = [];
const players: number[] = [];
const tonight = leagueNightString(new Date());
const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
const daysAgo = (n: number) => new Date(day(tonight).getTime() - n * 86_400_000);

// a closed table the first team won
async function table(winner: number, loser: number, date: Date, comp: {league?: number; tournament?: number}) {
  return prisma.round.create({
    data: {
      team1_id: winner,
      team2_id: loser,
      team1_wins: 1,
      team2_wins: 0,
      open: false,
      status: "PUBLISHED",
      published_at: date,
      round_date: date,
      round_number: 1,
      matches: {create: {player_pair1_score: 1001, player_pair2_score: 700}},
      ...(comp.league ? {leagueRounds: {create: {league_id: comp.league}}} : {}),
      ...(comp.tournament ? {tournamentRounds: {create: {tournament_id: comp.tournament}}} : {}),
    },
  });
}

before(async () => {
  for (const n of ["A", "B", "C", "D"]) teams.push((await prisma.team.create({data: {team_name: `${tag} ${n}`}})).team_id);
  const [A, B, C, D] = teams;
  // a league over two weeks ago: A two wins, C one, B none
  const over = (await prisma.league.create({data: {league_name: `${tag} gotova`, end_date: daysAgo(10)}})).league_id;
  await prisma.leagueNight.create({data: {league_id: over, night: daysAgo(14)}});
  // a league still on (its last night next week): its table counts in the hall but gives no trophy
  const on = (await prisma.league.create({data: {league_name: `${tag} traje`}})).league_id;
  await prisma.leagueNight.createMany({data: [{league_id: on, night: daysAgo(7)}, {league_id: on, night: daysAgo(-7)}]});
  leagues.push(over, on);
  await prisma.leagueTeam.createMany({data: [A, B, C].flatMap((team_id) => [{league_id: over, team_id}, {league_id: on, team_id}])});
  // D is in the league that is over but never played there: level on nothing, it would rank above B (diff 0 > -602)
  await prisma.leagueTeam.create({data: {league_id: over, team_id: D}});
  await table(A, B, daysAgo(14), {league: over});
  await table(C, B, daysAgo(14), {league: over});
  await table(A, C, daysAgo(14), {league: over});
  // the standings the league keeps as its tables close (TeamScore): A 2 wins, C 1, B none
  await prisma.teamScore.createMany({
    data: [
      {team_id: A, league_id: over, rounds_played: 2, wins: 2, losses: 0, point_difference: 602, score: 6},
      {team_id: C, league_id: over, rounds_played: 2, wins: 1, losses: 1, point_difference: 0, score: 3},
      {team_id: B, league_id: over, rounds_played: 2, wins: 0, losses: 2, point_difference: -602, score: 0},
    ],
  });
  await table(C, A, daysAgo(7), {league: on});
  await prisma.teamScore.createMany({
    data: [
      {team_id: C, league_id: on, rounds_played: 1, wins: 1, point_difference: 301, score: 3},
      {team_id: A, league_id: on, rounds_played: 1, losses: 1, point_difference: -301, score: 0},
    ],
  });
  // a tournament of today with its one Kolo played (finished): B first, A second; one with a Kolo still to come
  const done = (await prisma.tournament.create({data: {tournament_name: `${tag} gotov`, date: day(tonight), rounds: 1, registrations_open: false, started_at: new Date()}})).tournament_id;
  const going = (await prisma.tournament.create({data: {tournament_name: `${tag} traje`, date: day(tonight), rounds: 2, registrations_open: false, started_at: new Date()}})).tournament_id;
  tournaments.push(done, going);
  const finalTable = await table(B, A, day(tonight), {tournament: done});
  // two players of A: X on the roster today (the league's Kolos have no lineup, so X played them); Y left A, but the
  // tournament's Kolo saved A's lineup with Y alone
  // (X's account is a month old; W, on A's roster too, joined today: the team keeps no joining date, so the account's
  // day stands for it)
  for (const n of ["x", "y", "z", "w"])
    players.push((await prisma.player.create({data: {username: `${tag}${n}`, email: `${tag}${n}@test.invalid`, first_name: n, last_name: tag, password_hash: "x", player_role: "PLAYER", ...(n === "w" ? {} : {created_at: daysAgo(30)})}})).id);
  await prisma.teamPlayer.createMany({data: [{team_id: A, player_id: players[0]}, {team_id: A, player_id: players[3]}]});
  await prisma.roundPlayer.create({data: {round_id: finalTable.id, team_id: A, player_id: players[1]}});
  // Z is in A's lineup only on Kolos A did not play in the league that is over: a Nedolazak, a Preskočen and a bye
  await prisma.team.upsert({where: {team_id: BYE_TEAM_ID}, update: {}, create: {team_id: BYE_TEAM_ID, team_name: `${tag} Bye`}});
  const unplayed = [
    {team2_id: B, attendance: "NO_SHOW" as const, attendance_team_id: B, attendance_at: daysAgo(14)},
    {team2_id: B, attendance: "SKIPPED" as const, attendance_at: daysAgo(14)},
    {team2_id: BYE_TEAM_ID},
  ];
  for (const u of unplayed) {
    const r = await prisma.round.create({
      data: {team1_id: A, team1_wins: 1, team2_wins: 0, open: false, status: "PUBLISHED", published_at: daysAgo(14), round_date: daysAgo(14), round_number: 2, ...u, leagueRounds: {create: {league_id: over}}},
    });
    await prisma.roundPlayer.create({data: {round_id: r.id, team_id: A, player_id: players[2]}});
  }
  await table(C, B, day(tonight), {tournament: going});
});

after(async () => {
  // the partije first (a round's delete leaves them with no round), and their hands and zvanja with them
  await prisma.match.deleteMany({where: {round: {OR: [{team1_id: {in: teams}}, {team2_id: {in: teams}}]}}});
  await prisma.round.deleteMany({where: {OR: [{team1_id: {in: teams}}, {team2_id: {in: teams}}]}});
  await prisma.tournament.deleteMany({where: {tournament_id: {in: tournaments}}});
  await prisma.league.deleteMany({where: {league_id: {in: leagues}}});
  await prisma.team.deleteMany({where: {team_id: {in: teams}}});
  await prisma.player.deleteMany({where: {id: {in: players}}});
  forgetStatsCache();
  forgetPodiums();
  await prisma.$disconnect();
});

test("trophies: the top three of a league that is over and of a finished tournament; none from a league or tournament still on", async () => {
  const [A, B, C, D] = teams;
  const ours = (await podiumsOf()).filter((p) => teams.includes(p.team_id));
  const sorted = ours.map((p) => [p.team_name, p.place]).sort((x, y) => String(x[0]).localeCompare(String(y[0])) || Number(x[1]) - Number(y[1]));
  // the league: A 1st, C 2nd, B 3rd; the tournament: B 1st, A 2nd
  assert.deepEqual(sorted, [
    [`${tag} A`, 1],
    [`${tag} A`, 2],
    [`${tag} B`, 1],
    [`${tag} B`, 3],
    [`${tag} C`, 2],
  ]);
  assert.ok(ours.every((p) => [A, B, C].includes(p.team_id)) && !ours.some((p) => p.team_id === D));
});

test("the partije of every competition count, a league still on with its nights that are over, not a tournament still on (O61)", async () => {
  forgetStatsCache();
  // only our tables, so nothing another file left in the database pushes ours out of the top 10
  const ours = (await countedMatches()).filter((m) => teams.includes(m.team1) || teams.includes(m.team2));
  // five counted tables: three of the league that is over, last week's of the league still on, the finished
  // tournament's; not the tournament still on
  const h = hallOfFame(ours, []);
  const byName = Object.fromEntries(h.partije.map((l) => [l.team_name, l.value]));
  assert.deepEqual(byName, {[`${tag} A`]: 4, [`${tag} B`]: 3, [`${tag} C`]: 3});
});

test("a player's trophies through the team: by the Kolo's lineup where one was saved, else by the roster of today", async () => {
  const [x, y] = players;
  // X: the league's gold (A first, no lineup, X on the roster), not the tournament's silver (A's lineup was Y alone)
  assert.deepEqual(await playerTrophiesOf(x), {leagues: {gold: 1, silver: 0, bronze: 0}, tournaments: {gold: 0, silver: 0, bronze: 0}});
  // Y: the tournament's silver only
  assert.deepEqual(await playerTrophiesOf(y), {leagues: {gold: 0, silver: 0, bronze: 0}, tournaments: {gold: 0, silver: 1, bronze: 0}});
  // Z: in A's lineup only on a Nedolazak, a Preskočen and a bye: never played a Kolo, no trophy
  assert.deepEqual(await playerTrophiesOf(players[2]), {leagues: {gold: 0, silver: 0, bronze: 0}, tournaments: {gold: 0, silver: 0, bronze: 0}});
  // W: on A's roster today, but joined after the league's Kolos (which have no lineup): not the league's gold
  assert.deepEqual(await playerTrophiesOf(players[3]), {leagues: {gold: 0, silver: 0, bronze: 0}, tournaments: {gold: 0, silver: 0, bronze: 0}});
});

test("the kept places are read again when a league comes to its end", async () => {
  const [A, , C] = teams;
  const on = leagues[1];
  const inOn = async () => (await podiumsOf()).filter((p) => p.kind === "league" && p.competition_id === on).map((p) => [p.team_id, p.place]);
  assert.deepEqual(await inOn(), []);
  // the league still on ends: its end date moves into the past, nothing else changes
  await prisma.league.update({where: {league_id: on}, data: {end_date: daysAgo(1)}});
  assert.deepEqual(await inOn(), [
    [C, 1],
    [A, 2],
  ]);
});

test("Postoci on Zajednica (DECISIONS 211): the hands of a finished tournament count, a tournament still on's don't; a kontra štiglja, a 50", async () => {
  const [A, B, C] = teams;
  const [done, going] = tournaments;
  const matchOf = async (team1: number, team2: number, tournament: number) =>
    (await prisma.round.findFirstOrThrow({where: {team1_id: team1, team2_id: team2, tournamentRounds: {some: {tournament_id: tournament}}}, include: {matches: true}})).matches[0].id;
  forgetStatsCache();
  const before = await percentsOf();
  // the finished tournament's table (B is side 1, A side 2): A calls and B takes every trick (a kontra štiglja, saved
  // as passed), then B calls and passes with a 50; the running tournament's table: C calls and takes every trick
  const finished = await matchOf(B, A, done);
  await prisma.belaResult.create({data: {match_id: finished, trump_caller_team: 2, pass: true, complete_victory: true, player_pair1_game_points: 252, player_pair2_game_points: 0, player_pair1_total_points: 252}});
  await prisma.belaResult.create({
    data: {match_id: finished, trump_caller_team: 1, pass: true, player_pair1_game_points: 100, player_pair2_game_points: 62, player_pair1_announcement_points: 50, player_pair1_total_points: 150, player_pair2_total_points: 62, belaPlayerAnnouncements: {create: {team: 1, announcement_type: "FIFTY"}}},
  });
  await prisma.belaResult.create({data: {match_id: await matchOf(C, B, going), trump_caller_team: 1, pass: true, complete_victory: true, player_pair1_game_points: 252, player_pair2_game_points: 0, player_pair1_total_points: 252}});
  forgetStatsCache();
  const after = await percentsOf();
  // two more dijeljenja, both called: the finished tournament's, not the one still on
  assert.equal(after.dijeljenja - before.dijeljenja, 2);
  assert.equal(after.zvani - before.zvani, 2);
  // on our own counted rows alone (the running tournament's would make three): one of the two a fall (the kontra
  // štiglja), the 50 in one, one štiglja and it a kontra one
  const ours = globalPercents((await countedMatches()).filter((m) => teams.includes(m.team1) || teams.includes(m.team2)));
  assert.equal(ours.dijeljenja, 2);
  assert.deepEqual([ours.prolaz, ours.pad, ours.stiglja, ours.kontra], [50, 50, 50, 50]);
  assert.equal(ours.zvanja.find((z) => z.key === 50)!.value, 50);
  assert.equal(ours.zvanja.find((z) => z.key === "sva")!.value, 50);
});
