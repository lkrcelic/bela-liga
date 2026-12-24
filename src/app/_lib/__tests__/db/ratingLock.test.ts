import assert from "node:assert/strict";
import {after, before, test} from "node:test";
import {leagueNight} from "@/app/_lib/dates";
import {prisma} from "@/app/_lib/prisma";
import {Game, PlayerRating, ratePeriod} from "@/app/_lib/rating/glicko2";
import {updateHand} from "@/app/_lib/service/admin/hands";
import {replayRatings} from "@/app/_lib/service/admin/recalc";
import {finishOngoingMatch} from "@/app/_lib/service/match/finishOngoingMatch";

// DECISIONS 231: the ratings of nights that are over are locked. A round that closes or is corrected rates tonight only, as
// one period from the rating every player had when the night began; whatever is stored for the nights before it stays,
// also when calculating those nights again would give something else. Run with `npm run test:db` on a throwaway database.

const tag = `rl${Date.now()}`;
const tonight = leagueNight();
const day = (n: number) => new Date(tonight.getTime() + n * 86_400_000);
const past = day(-7);
// ratings no replay of the rounds below gives
const START: PlayerRating[] = [
  {rating: 1700, rd: 60, vol: 0.05},
  {rating: 1640, rd: 80, vol: 0.06},
  {rating: 1420, rd: 70, vol: 0.055},
  {rating: 1380, rd: 90, vol: 0.06},
];
let leagueId = 0;
let pastRound = 0;
const teams: number[] = [];
const players: number[] = [];

const league = () => ({leagueRounds: {some: {league_id: leagueId}}});
const stored = () => prisma.player.findMany({where: {id: {in: players}}, select: {rating: true, rating_deviation: true, volatility: true}, orderBy: {id: "asc"}});
const history = (night?: Date) => prisma.playerRatingHistory.findMany({where: {player_id: {in: players}, night}, orderBy: [{night: "asc"}, {player_id: "asc"}]});
const replay = (now?: Date) => prisma.$transaction((tx) => replayRatings(tx, now), {timeout: 60000});
const START_ROWS = START.map((s) => ({rating: s.rating, rating_deviation: s.rd, volatility: s.vol}));

// what one night of these games makes of the ratings it began with
function rated(games: number[], from = START) {
  const g: Game[] = games.map((scoreA) => ({teamA: [0, 1], teamB: [2, 3], scoreA}));
  const out = ratePeriod(new Map(from.map((r, i) => [i, r])), g);
  return from.map((_, i) => Math.round(out.get(i)!.rating));
}

const openRound = (night: Date, n: number) =>
  prisma.round.create({
    data: {round_number: n, round_date: night, team1_id: teams[0], team2_id: teams[1], status: "PUBLISHED", published_at: new Date(), leagueRounds: {create: {league_id: leagueId}}},
  });

// a table's next match of one typed hand, then Završi meč
async function playMatch(roundId: number, a: number, b: number) {
  const match = await prisma.ongoingMatch.findFirst({where: {round_id: roundId}}) ?? await prisma.ongoingMatch.create({data: {round_id: roundId, score_threshold: 1001}});
  await prisma.ongoingBelaResult.create({data: {match_id: match.id, player_pair1_game_points: a, player_pair2_game_points: b, player_pair1_total_points: a, player_pair2_total_points: b, pass: true}});
  await prisma.ongoingMatch.update({where: {id: match.id}, data: {player_pair1_score: a, player_pair2_score: b}});
  return finishOngoingMatch(match.id);
}

const handOf = async (roundId: number, match: 0 | 1) =>
  (await prisma.match.findMany({where: {round_id: roundId}, orderBy: {id: "asc"}, include: {belaResults: true}}))[match].belaResults[0].result_id;

before(async () => {
  leagueId = (await prisma.league.create({data: {league_name: `${tag} liga`}})).league_id;
  for (const t of [0, 1]) {
    const name = "AB"[t];
    const team = await prisma.team.create({data: {team_name: `${tag} ${name}`}});
    teams.push(team.team_id);
    await prisma.leagueTeam.create({data: {league_id: leagueId, team_id: team.team_id}});
    for (const n of [0, 1]) {
      const username = `${tag}${name}${n}`.toLowerCase();
      const s = START_ROWS[t * 2 + n];
      const p = await prisma.player.create({data: {username, email: `${username}@test.invalid`, password_hash: "x", player_role: "PLAYER", first_name: name, last_name: `${n}`, ...s, teamPlayers: {create: {team_id: team.team_id}}}});
      players.push(p.id);
      await prisma.playerRatingHistory.create({data: {player_id: p.id, night: past, rating: s.rating, rating_deviation: s.rating_deviation, change: 5, rounds: 3}});
    }
  }
  // a rated table of the past night, whose result has nothing to do with the stored ratings
  pastRound = (await openRound(past, 1)).id;
});

after(async () => {
  await prisma.match.deleteMany({where: {round: league()}});
  await prisma.ongoingMatch.deleteMany({where: {round: league()}});
  await prisma.round.deleteMany({where: league()});
  await replay();
  await prisma.ratingNightStart.deleteMany({where: {player_id: {in: players}}});
  await prisma.league.delete({where: {league_id: leagueId}});
  await prisma.team.deleteMany({where: {team_id: {in: teams}}});
  await prisma.player.deleteMany({where: {id: {in: players}}});
  await prisma.$disconnect();
});

test("a table of a night that is over changes no rating, neither when it closes late nor when it is corrected", async () => {
  const was = await history();
  await playMatch(pastRound, 700, 1001);
  assert.equal((await playMatch(pastRound, 600, 1001)).roundFinished, true);
  assert.deepEqual(await stored(), START_ROWS);

  // the second match goes to the other team: 0:2 → 1:1
  await updateHand("finished", await handOf(pastRound, 1), {manual: true, points1: 1100, points2: 600});
  const round = await prisma.round.findUniqueOrThrow({where: {id: pastRound}});
  assert.deepEqual([round.team1_wins, round.team2_wins], [1, 1], "the table's result is corrected");
  assert.deepEqual(await stored(), START_ROWS);
  assert.deepEqual(await history(), was);
});

let first = 0;
let second = 0;

test("tonight's rounds are rated from the stored ratings as one period, and the past night's history stays", async () => {
  const was = await history(past);
  first = (await openRound(tonight, 2)).id;
  await playMatch(first, 1001, 500);
  await playMatch(first, 1001, 600);
  assert.deepEqual((await stored()).map((p) => p.rating), rated([1, 1]));

  second = (await openRound(tonight, 3)).id;
  await playMatch(second, 400, 1001);
  await playMatch(second, 1001, 900);
  const now = rated([1, 1, 0, 1]);
  assert.deepEqual((await stored()).map((p) => p.rating), now, "both rounds from the start of the night, not one on top of the other");
  assert.deepEqual((await history(tonight)).map((h) => [h.rating, h.change, h.rounds]), now.map((r, i) => [r, r - START[i].rating, 2]));
  assert.deepEqual(await history(past), was);
});

test("a correction of tonight's table rates the night again: a 2:0 left as 1:0 counts one game (DECISIONS 228)", async () => {
  await updateHand("finished", await handOf(first, 0), {manual: true, points1: 860, points2: 640}, {allowNoWinner: true});
  const round = await prisma.round.findUniqueOrThrow({where: {id: first}});
  assert.deepEqual([round.team1_wins, round.team2_wins, round.open], [1, 0, false]);
  assert.deepEqual((await stored()).map((p) => p.rating), rated([1, 0, 1]));
});

test("a night already being rated when RatingNightStart came isn't counted twice", async () => {
  await prisma.ratingNightStart.deleteMany({where: {player_id: {in: players}}});
  await replay();
  const start = await prisma.ratingNightStart.findMany({where: {player_id: {in: players}}, orderBy: {player_id: "asc"}});
  assert.deepEqual(start.map((s) => s.rating), START.map((s) => s.rating));
  // back to the night's own start (its RD and volatility aren't known any more in that one case)
  for (let i = 0; i < players.length; i++) await prisma.ratingNightStart.update({where: {player_id: players[i]}, data: START_ROWS[i]});
  await replay();
  assert.deepEqual((await stored()).map((p) => p.rating), rated([1, 0, 1]));
});

test("the next night begins from tonight's ratings, and tonight is locked then", async () => {
  const end = await stored();
  const tonightRows = await history(tonight);
  const nextEvening = new Date(day(1).getTime() + 20 * 3_600_000);
  const next = await prisma.round.create({
    data: {round_number: 4, round_date: day(1), team1_id: teams[0], team2_id: teams[1], status: "PUBLISHED", published_at: new Date(), open: false, team1_wins: 2, team2_wins: 0, leagueRounds: {create: {league_id: leagueId}}},
  });
  await replay(nextEvening);
  const from = end.map((p) => ({rating: p.rating, rd: p.rating_deviation, vol: p.volatility}));
  assert.deepEqual((await stored()).map((p) => p.rating), rated([1, 1], from));

  // a table of tonight goes: its night is over by then
  await prisma.match.deleteMany({where: {round_id: second}});
  await prisma.round.delete({where: {id: second}});
  await replay(nextEvening);
  assert.deepEqual((await stored()).map((p) => p.rating), rated([1, 1], from));
  assert.deepEqual(await history(tonight), tonightRows);

  // the next night's only round is taken back: everyone is where that night began
  await prisma.round.delete({where: {id: next.id}});
  await replay(nextEvening);
  assert.deepEqual(await stored(), end);
  assert.deepEqual(await history(day(1)), []);
});

test("tonight's only table is taken back before RatingNightStart has the night: its rating goes too", async () => {
  await prisma.match.deleteMany({where: {round_id: first}});
  await prisma.round.delete({where: {id: first}});
  await prisma.ratingNightStart.deleteMany();
  await replay();
  assert.deepEqual((await stored()).map((p) => p.rating), START.map((s) => s.rating));
  assert.deepEqual(await history(tonight), []);
  assert.equal((await history(past)).length, players.length);
});
