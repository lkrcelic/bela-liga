import assert from "node:assert/strict";
import {after, before, test} from "node:test";
import {END_DATE_ERROR, LEAGUE_NAME_TAKEN, LeagueCreateRequestValidation} from "@/app/_interfaces/league";
import {BYE_TEAM_ID} from "@/app/_lib/bye";
import {prisma} from "@/app/_lib/prisma";
import {getLeagueStandings} from "@/app/_lib/service/league/getStandings";
import {addTeamToLeague, createLeague, removeTeamFromLeague, setLeagueTeamActive, updateLeague} from "@/app/_lib/service/league/leagues";
import {finishOngoingMatch} from "@/app/_lib/service/match/finishOngoingMatch";

// Who plays in a league (#92): Nova liga creates nothing when its name is taken or a team is missing or banned; a team
// is added once, never the bye or a banned one; a team taken out loses this league's season row only, and not while it
// has an unfinished table here; added back, it gets the row again from the tables it played. Postavke changes only the
// fields it was sent. Run with `npm run test:db` on a throwaway database with the migrations applied.

const tag = `lt${Date.now()}`;
const teams: Record<string, number> = {};
let league = 0;
let other = 0;

const newLeague = async (name: string) => (await prisma.league.create({data: {league_name: `${tag} ${name}`}})).league_id;
const join = (league_id: number, name: string) => prisma.leagueTeam.create({data: {league_id, team_id: teams[name]}});
const membership = (league_id: number, name: string) => prisma.leagueTeam.findMany({where: {league_id, team_id: teams[name]}, select: {active: true}});
const seasonRow = (league_id: number, name: string) =>
  prisma.teamScore.findFirst({where: {league_id, team_id: teams[name]}, select: {score: true, point_difference: true, rounds_played: true, wins: true, draws: true, losses: true}});
const standingsRow = async (league_id: number, name: string) => {
  const row = (await getLeagueStandings(league_id)).find((r) => r.team_id === teams[name]);
  return row && [row.score, row.point_difference, row.rounds_played];
};

const table = (league_id: number, team1: string, team2: string) =>
  prisma.round.create({
    data: {team1_id: teams[team1], team2_id: teams[team2], round_date: new Date("2025-01-07T00:00:00Z"), status: "PUBLISHED", published_at: new Date(), leagueRounds: {create: {league_id}}},
  });

// plays the table's two matches to these scores; the second closes it
async function finish(round_id: number, matches: [number, number][]) {
  for (const [player_pair1_score, player_pair2_score] of matches) {
    const match =
      (await prisma.ongoingMatch.findFirst({where: {round_id}})) ?? (await prisma.ongoingMatch.create({data: {round_id, score_threshold: 1001}}));
    await prisma.ongoingMatch.update({where: {id: match.id}, data: {player_pair1_score, player_pair2_score}});
    await finishOngoingMatch(match.id);
  }
}

// Nova liga's request, through the validation the route uses
const request = (name: string, fields: object = {}) => LeagueCreateRequestValidation.parse({league_name: `${tag} ${name}`, ...fields});

before(async () => {
  for (const name of ["Adut", "Bura", "Kvarta", "Zabranjena"]) {
    teams[name] = (await prisma.team.create({data: {team_name: `${tag} ${name}`}})).team_id;
  }
  await prisma.signupBan.create({data: {team_id: teams.Zabranjena, until: null, reason: "test"}});
  league = await newLeague("Liga");
  other = await newLeague("Druga");
  for (const name of ["Adut", "Bura"]) {
    await join(league, name);
    await join(other, name);
  }
  // Adut beats Bura 2:0 in the league and draws with it 1:1 in the other one
  await finish((await table(league, "Adut", "Bura")).id, [[1001, 500], [1001, 700]]);
  await finish((await table(other, "Adut", "Bura")).id, [[1001, 900], [800, 1001]]);
});

after(async () => {
  const ids = Object.values(teams);
  await prisma.signupBan.deleteMany({where: {team_id: {in: ids}}});
  const rounds = {OR: [{team1_id: {in: ids}}, {team2_id: {in: ids}}]};
  // before the rounds: a deleted round leaves its matches behind
  await prisma.match.deleteMany({where: {round: rounds}});
  await prisma.ongoingMatch.deleteMany({where: {round: rounds}});
  await prisma.round.deleteMany({where: rounds});
  await prisma.league.deleteMany({where: {league_name: {startsWith: tag}}});
  await prisma.team.deleteMany({where: {team_id: {in: ids}}});
  await prisma.$disconnect();
});

test("a team taken out of a league loses that league's season row only, and gets it back when it is added again", async () => {
  const played = {score: 2, point_difference: 802, rounds_played: 1, wins: 1, draws: 0, losses: 0};
  assert.deepEqual(await seasonRow(league, "Adut"), played);
  await setLeagueTeamActive(league, teams.Adut, false);

  assert.equal(await removeTeamFromLeague(league, teams.Adut), true);
  assert.deepEqual(await membership(league, "Adut"), []);
  assert.equal(await seasonRow(league, "Adut"), null);
  assert.equal(await standingsRow(league, "Adut"), undefined);
  // its opponent keeps the result, and the other league keeps both the team and its row
  assert.deepEqual(await standingsRow(league, "Bura"), [0, -802, 1]);
  assert.equal((await membership(other, "Adut")).length, 1);
  assert.deepEqual(await standingsRow(other, "Adut"), [1, -100, 1]);

  await addTeamToLeague(league, teams.Adut);
  assert.deepEqual(await membership(league, "Adut"), [{active: true}]);
  assert.deepEqual(await seasonRow(league, "Adut"), played);
  assert.deepEqual(await standingsRow(league, "Adut"), [2, 802, 1]);
});

test("a team is in a league once: adding it again is refused and changes nothing", async () => {
  await addTeamToLeague(league, teams.Kvarta);
  await assert.rejects(addTeamToLeague(league, teams.Kvarta), {message: "Ekipa je već u ovoj ligi."});
  assert.deepEqual(await membership(league, "Kvarta"), [{active: true}]);
  // it hasn't played: zeros, so above Bura, level on points but with a minus difference (DECISIONS 74)
  assert.deepEqual(await standingsRow(league, "Kvarta"), [0, 0, 0]);
  assert.deepEqual((await getLeagueStandings(league)).map((r) => r.team_id), [teams.Adut, teams.Kvarta, teams.Bura]);
});

test("the bye, a banned team and a team that doesn't exist can't be added", async () => {
  await assert.rejects(addTeamToLeague(league, BYE_TEAM_ID), {message: "Slobodna runda se ne može dodati u ligu."});
  await assert.rejects(addTeamToLeague(league, teams.Zabranjena), /Zabranjena.*zabran/i);
  await assert.rejects(addTeamToLeague(league, 2_000_000_000), {message: "Ekipa ne postoji."});
  assert.equal(await prisma.leagueTeam.count({where: {league_id: league, team_id: {in: [BYE_TEAM_ID, teams.Zabranjena, 2_000_000_000]}}}), 0);
});

test("a team with an unfinished table in this league can't be taken out until the table is finished", async () => {
  const league2 = await newLeague("Otvoreni stol");
  for (const name of ["Adut", "Bura", "Kvarta"]) await join(league2, name);
  const open = await table(league2, "Kvarta", "Adut");

  // on either side of the table
  for (const name of ["Adut", "Kvarta"]) {
    await assert.rejects(removeTeamFromLeague(league2, teams[name]), {message: "Ekipa ima nezavršeno kolo u ovoj ligi. Prvo ga završi ili obriši."});
    assert.equal((await membership(league2, name)).length, 1, name);
  }
  // a team not at that table can go
  assert.equal(await removeTeamFromLeague(league2, teams.Bura), true);

  await finish(open.id, [[1001, 300], [1001, 400]]);
  assert.equal(await removeTeamFromLeague(league2, teams.Adut), true);
  assert.equal(await seasonRow(league2, "Adut"), null);
  // the table stays in the league, and so does the winner's result
  assert.equal(await prisma.leagueRound.count({where: {league_id: league2, round_id: open.id}}), 1);
  assert.deepEqual(await standingsRow(league2, "Kvarta"), [2, 1302, 1]);
});

test("an unfinished table in another league doesn't keep a team in this one", async () => {
  const [here, there] = [await newLeague("Ovdje"), await newLeague("Tamo")];
  await join(here, "Adut");
  await join(there, "Adut");
  await table(there, "Adut", "Bura");
  assert.equal(await removeTeamFromLeague(here, teams.Adut), true);
  assert.equal((await membership(there, "Adut")).length, 1);
});

test("Neaktivna marks the team in this league only; a team that isn't in the league can't be marked or taken out", async () => {
  assert.equal(await setLeagueTeamActive(league, teams.Bura, false), true);
  assert.deepEqual(await membership(league, "Bura"), [{active: false}]);
  assert.deepEqual(await membership(other, "Bura"), [{active: true}]);
  assert.equal(await setLeagueTeamActive(league, teams.Bura, true), true);
  assert.deepEqual(await membership(league, "Bura"), [{active: true}]);

  assert.equal(await setLeagueTeamActive(other, teams.Kvarta, false), false);
  assert.equal(await removeTeamFromLeague(other, teams.Kvarta), false);
});

test("Nova liga adds its teams once, without the bye, and its nights are the play days from start to end", async () => {
  const made = await createLeague(
    request("Nova", {start_date: "2030-01-01", end_date: "2030-01-20", play_day: 0, team_ids: [teams.Adut, teams.Bura, teams.Adut, BYE_TEAM_ID]})
  );
  assert.equal(made.team_count, 2);
  assert.equal(made.last_night, "2030-01-14");
  const saved = await prisma.league.findUniqueOrThrow({where: {league_id: made.league_id}, include: {leagueTeams: true, nights: {orderBy: {night: "asc"}}}});
  assert.deepEqual(saved.leagueTeams.map((t) => [t.team_id, t.active]).sort(), [[teams.Adut, true], [teams.Bura, true]].sort());
  // 1.1.2030. is a Tuesday: the Mondays are the 7th and the 14th
  assert.deepEqual(saved.nights.map((n) => n.night.toISOString().slice(0, 10)), ["2030-01-07", "2030-01-14"]);
});

test("Nova liga with a taken name (any case), a missing team or a banned team creates nothing", async () => {
  const leagues = () => prisma.league.count({where: {league_name: {startsWith: tag, mode: "insensitive"}}});
  const count = await leagues();
  await assert.rejects(createLeague({...request("x"), league_name: `${tag} LIGA`.toUpperCase()}), {message: LEAGUE_NAME_TAKEN});
  await assert.rejects(createLeague(request("Bez ekipe", {team_ids: [teams.Adut, 2_000_000_000]})), {message: "Neke od ekipa ne postoje."});
  await assert.rejects(createLeague(request("Sa zabranom", {team_ids: [teams.Adut, teams.Zabranjena]})), /Zabranjena.*zabran/i);
  assert.equal(await leagues(), count);
});

test("Postavke changes the fields it was sent; a taken name or an end before the league's start is refused", async () => {
  const before = {
    league_name: `${tag} Postavke`,
    season: "2029",
    start_date: new Date("2030-01-01T00:00:00Z"),
    end_date: new Date("2030-06-01T00:00:00Z"),
    play_day: 2,
    start_time: "19:30",
    gathering_time: "19:00",
    rounds_per_night: 2,
    game_minutes: 41,
  };
  const {league_id: id} = await prisma.league.create({data: before});
  const saved = async () => {
    const row = await prisma.league.findUniqueOrThrow({where: {league_id: id}});
    return Object.fromEntries(Object.keys(before).map((k) => [k, row[k as keyof typeof before]]));
  };
  assert.equal(await updateLeague(id, {season: "2030", start_date: "2030-02-01", rounds_per_night: 4}), true);
  const now = {...before, season: "2030", start_date: new Date("2030-02-01T00:00:00Z"), rounds_per_night: 4};
  assert.deepEqual(await saved(), now);

  await assert.rejects(updateLeague(id, {league_name: `${tag} druga`, season: "2031"}), {message: LEAGUE_NAME_TAKEN});
  // the end alone is checked against the start the league already has
  await assert.rejects(updateLeague(id, {end_date: "2030-01-31"}), {message: END_DATE_ERROR});
  assert.deepEqual(await saved(), now);

  // its own name in another case isn't taken
  assert.equal(await updateLeague(id, {league_name: `${tag} POSTAVKE`}), true);
  assert.deepEqual(await saved(), {...now, league_name: `${tag} POSTAVKE`});
  assert.equal(await updateLeague(2_000_000_000, {season: "2031"}), false);
});
