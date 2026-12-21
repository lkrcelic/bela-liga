// A tournament played through the organizer's routes as a real one goes, decided by strength: the stronger team (the
// earlier in `strength`) takes every game of a table, by 1007 + 2^(loser's place − 1) of the 7 hands' 1134. With the
// margin a power of two of the loser the teams at a drop line never end level whatever Kolo 1's draw; two teams lower
// down can, and standingsAfter (helpers/repasaz.ts) breaks them by head-to-head as the rule does.
import {addHands, startMatch} from "./scorepad";
import {addTeams, day, expect, markArrived, setSignUps, type Admin, type Entry, type Spec} from "./c3";
import type {Db} from "./db";

type Table = {id: number; team1_id: number; team2_id: number};

// The winner's margin over 1007 tells the losers apart: 2^(rank − 1) up to the 8th team (each sum of a Swiss's
// differences is its own), then the rank itself, since seven hands hold 1134 points at most (a margin past 127 gave the
// loser negative points; a Playoff of 31 teams)
export function playByStrength(a: Admin, strength: number[]) {
  const rank = (teamId: number) => strength.indexOf(teamId);
  const margin = (loser: number) => (rank(loser) <= 7 ? 2 ** (rank(loser) - 1) : Math.min(rank(loser), 127));
  const game = async (roundId: number, winnerIsTeam1: boolean, loser: number) => {
    const total = 1007 + margin(loser);
    const hands = Array.from({length: 7}, (_, i) => Math.floor(total / 7) + (i < total % 7 ? 1 : 0));
    const matchId = await startMatch(a, roundId);
    await addHands(a, matchId, hands.map((g) => ({caller: winnerIsTeam1 ? 1 : 2, game1: winnerIsTeam1 ? g : 162 - g})));
    const done = await a.post("/api/matches", {data: matchId});
    expect(done.ok(), `Završi meč: ${await done.text()}`).toBeTruthy();
  };
  // a table played to its end: `games` games (a playoff table to its majority), the stronger team taking each
  return async (r: Table, games = 1) => {
    const team1Wins = rank(r.team1_id) < rank(r.team2_id);
    for (let g = 0; g < games; g++) await game(r.id, team1Wins, team1Wins ? r.team2_id : r.team1_id);
  };
}

// ---------- a Švicarac + playoff of the test's own ----------

const route = (id: number) => `/api/admin/tournaments/${id}`;

// Today, 8 teams (or the ones given) signed up and here, sign-ups closed: 3 Kolos, playoff 4 of 1 game in the 1/2
// finala, the final to 2 wins, the match for 3rd place of 1, a repasaž of 10 €
export async function stagedCup(make: (spec: Spec) => Promise<{id: number; name: string}>, a: Admin, teams: Entry[], name: string) {
  const t = await make({
    name,
    date: day(),
    rounds: 3,
    max_teams: 8,
    format: "SWISS_PLAYOFF",
    playoff_size: 4,
    repechage: true,
    repechage_fee: 10,
    playoff_best_of: [1, 3],
    third_place_best_of: 1,
  });
  await addTeams(a, t.id, teams);
  await markArrived(a, t.id, teams);
  await setSignUps(a, t.id, false);
  return t;
}

// Složi kolo: the next Kolo's draft (a draft already there is kept); its number
export async function slozi(a: Admin, id: number): Promise<number> {
  const res = await a.post(`${route(id)}/kola`, {data: {}});
  expect(res.ok(), `Složi kolo: ${await res.text()}`).toBeTruthy();
  return ((await res.json()) as {made: {number: number}}).made.number;
}

// Ispravi igru on a finished match (the organizer's scorepad): the hand's points as typed in by hand
export async function correctHand(a: Admin, resultId: number, points1: number, points2: number) {
  const res = await a.put(`/api/admin/hands/finished/${resultId}`, {data: {manual: true, points1, points2}});
  expect(res.ok(), `Ispravi igru: ${await res.text()}`).toBeTruthy();
}

// ---------- a Playoff s repasažom of the test's own (DECISIONS 192, 194) ----------

// Today, the teams signed up and here, sign-ups closed, every game 1, a repasaž of 10 €: until is Repasaž do counted
// from the final (0 Finale, 1 1/2), made through Novi turnir's route with its repasaž (DECISIONS 198).
export async function knockoutCup(
  make: (spec: Spec) => Promise<{id: number; name: string}>,
  a: Admin,
  db: Db,
  teams: Entry[],
  name: string,
  {until, extraLife = false}: {until: number; extraLife?: boolean}
) {
  const t = await make({
    name,
    date: day(),
    rounds: 0,
    max_teams: Math.max(8, teams.length),
    format: "PLAYOFF",
    playoff_size: null,
    playoff_best_of: [1, 1, 1, 1, 1],
    third_place_best_of: null,
    repechage: true,
    repechage_fee: 10,
    repechage_until: until,
    extra_life: extraLife,
    repechage_best_of: extraLife ? [1, 1, 1, 1] : [1, 1, 1],
  });
  const stored = await db.tournament.findUniqueOrThrow({where: {tournament_id: t.id}});
  expect([stored.repechage, stored.repechage_until, stored.extra_life], "Novi turnir stores the repasaž").toEqual([true, until, extraLife]);
  await addTeams(a, t.id, teams);
  await markArrived(a, t.id, teams);
  await setSignUps(a, t.id, false);
  return t;
}
