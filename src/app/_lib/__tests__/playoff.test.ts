// Playoff (DECISIONS 178, package 1 of FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md): the bracket of every team that comes,
// its draw with random free passes, its Kolos named by round, the form's 5 rows of games, the optional match for 3rd
// place, the final standings with shared places, and its duration.
import assert from "node:assert/strict";
import {test} from "node:test";
import {BYE_TEAM_ID, isByeTeam} from "@/app/_lib/bye";
import {
  autoPublishAllowed,
  bestOfForSize,
  BEST_OF_ERROR,
  BEST_OF_ROUNDS_ERROR,
  bracketSize,
  durationEstimate,
  durationLabel,
  FormatSettings,
  PLAYOFF_BEST_OF_ROWS,
  PLAYOFF_MAX_TEAMS_ERROR,
  REPECHAGE_FEE_ERROR,
  playoffFormatErrors,
  playoffFormDefaults,
  playoffRounds,
  THIRD_PLACE,
  withFormatRules,
} from "@/app/_lib/tournamentFormat";
import {
  bracketPlan,
  drawBracket,
  firstPlayoffTables,
  koloCount,
  koloName,
  koloPill,
  koloStage,
  majority,
  nextPlayoffPairs,
  nextPlayoffTables,
  PlannedTable,
  playoffPlaces,
  playoffTable,
  PlayoffTable,
  seedsOfFirstRound,
  StageTournament,
} from "@/app/_lib/tournamentStages";

// A Playoff as Novi turnir's design makes it (PO1): no Swiss, games 1, 1, 3, 3, 5 and 3 for 3rd place
const playoff = (size: number | null, {third = true, bestOf = [1, 1, 3, 3, 5]}: {third?: boolean; bestOf?: number[]} = {}): StageTournament => ({
  format: "PLAYOFF",
  playoff_size: size,
  repechage: false,
  playoff_best_of: bestOf,
  third_place_best_of: third ? 3 : null,
  rounds: 0,
});

const settings = (over: Partial<FormatSettings> = {}): FormatSettings => ({
  format: "PLAYOFF",
  playoff_size: null,
  repechage: false,
  repechage_fee: 0,
  ...playoffFormDefaults(),
  ...over,
});

// a fixed sequence in [0, 1) for the draw
function lcg(seed: number): () => number {
  let x = seed;
  return () => (x = (x * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
}

// Plays a drawn Playoff to the end: the team drawn earlier (the better seed) wins every match, unless it doesn't come
// to its table in that Kolo (noShow: team -> Kolo; the table goes to the other, as Nedolazak) or left the tournament
// after a Kolo (leaves: team -> Kolo; it isn't seated again). Returns the tables as the final standings read them.
function playOut(t: StageTournament, seeds: number[], {noShow = new Map<number, number>(), leaves = new Map<number, number>()} = {}): PlayoffTable[] {
  const rank = (id: number) => seeds.indexOf(id);
  const tables: PlayoffTable[] = [];
  const out = new Set<number>();
  let planned: PlannedTable[] = firstPlayoffTables(t, seeds, BYE_TEAM_ID);
  const seedMap = seedsOfFirstRound(planned.map((p) => ({slot: p.slot!, team1: p.team1, team2: p.team2})), t.playoff_size!);
  for (let kolo = 1; kolo <= koloCount(t); kolo++) {
    const played = planned.map((p) => {
      let winner: number;
      let absent: number[] | undefined;
      if (isByeTeam(p.team2)) winner = p.team1;
      else if (noShow.get(p.team1) === kolo) [winner, absent] = [p.team2, [p.team1]];
      else if (noShow.get(p.team2) === kolo) [winner, absent] = [p.team1, [p.team2]];
      else winner = rank(p.team1) < rank(p.team2) ? p.team1 : p.team2;
      for (const id of absent ?? []) out.add(id);
      tables.push({kolo, slot: p.slot!, team1: p.team1, team2: p.team2, winner, absent});
      const need = majority(p.matches);
      return {slot: p.slot!, team1: p.team1, team2: p.team2, team1Wins: winner === p.team1 ? need : 0, team2Wins: winner === p.team2 ? need : 0, matches: p.matches, decided: true};
    });
    leaves.forEach((after, id) => after === kolo && out.add(id));
    if (kolo < koloCount(t)) planned = nextPlayoffTables(t, kolo + 1, played, seedMap, BYE_TEAM_ID, out)!;
  }
  return tables;
}

const places = (groups: ReturnType<typeof playoffPlaces>) => groups?.map((g) => [g.place, [...g.teams].sort((a, b) => a - b)]);
const teams = (n: number) => Array.from({length: n}, (_, i) => i + 1);

// ---------- the bracket ----------

test("the bracket is the next power of 2 from the teams that come, 4 at least: the empty places are free passes", () => {
  assert.deepEqual(
    [4, 5, 8, 13, 16, 17, 24, 40].map((n) => [n, bracketSize(n)]),
    [[4, 4], [5, 8], [8, 8], [13, 16], [16, 16], [17, 32], [24, 32], [40, 64]]
  );
  assert.equal(bracketSize(3), null);
  assert.equal(bracketSize(0), null);
});

test("a bracket has no upper limit: 64 starts with 1/32 finala, 128 with 1/64 finala", () => {
  assert.deepEqual(playoffRounds(64), ["1/32 finala", "1/16 finala", "1/8 finala", "1/4 finala", "1/2 finala", "Finale"]);
  assert.equal(playoffRounds(128)[0], "1/64 finala");
  assert.deepEqual(playoffRounds(16), ["1/8 finala", "1/4 finala", "1/2 finala", "Finale"]);
  assert.deepEqual(playoffRounds(12), []);
});

test("the form's 5 rows of games lay out from the final back, and every earlier round takes Ranije runde's", () => {
  assert.deepEqual(PLAYOFF_BEST_OF_ROWS, ["Ranije runde", "1/8 finala", "1/4 finala", "1/2 finala", "Finale"]);
  assert.deepEqual(playoffFormDefaults(), {playoff_best_of: [1, 1, 3, 3, 5], third_place_best_of: 3});
  assert.deepEqual(bestOfForSize([7, 1, 3, 3, 5], 4), [3, 5]);
  assert.deepEqual(bestOfForSize([7, 1, 3, 3, 5], 8), [3, 3, 5]);
  assert.deepEqual(bestOfForSize([7, 1, 3, 3, 5], 16), [1, 3, 3, 5]);
  assert.deepEqual(bestOfForSize([7, 1, 3, 3, 5], 32), [7, 1, 3, 3, 5]);
  assert.deepEqual(bestOfForSize([7, 1, 3, 3, 5], 64), [7, 7, 1, 3, 3, 5]);
});

test("a Playoff's Kolos are the bracket's rounds from Kolo 1, named and played by round; before the draw it has none", () => {
  const t = playoff(16);
  assert.equal(koloCount(t), 4);
  assert.deepEqual([1, 2, 3, 4].map((n) => koloName(t, n)), ["1/8 finala", "1/4 finala", "1/2 finala", "Finale"]);
  assert.deepEqual([1, 2, 3, 4].map((n) => koloPill(t, n)), ["1/8", "1/4", "1/2", "F"]);
  assert.deepEqual(koloStage(t, 4), {kind: "playoff", kolo: 4, round: 3, name: "Finale", bestOf: 5, last: true});
  assert.deepEqual(playoffTable(t, 4, 2), {name: THIRD_PLACE, bestOf: 3});
  assert.equal(koloCount(playoff(null)), 0);
  const big = playoff(64, {bestOf: [7, 1, 3, 3, 5]});
  assert.deepEqual([1, 2, 3].map((n) => koloStage(big, n)).map((s) => (s.kind === "playoff" ? [s.name, s.bestOf] : null)), [
    ["1/32 finala", 7],
    ["1/16 finala", 7],
    ["1/8 finala", 1],
  ]);
});

// ---------- the draw ----------

test("the draw puts every team in the bracket once, and its first teams get the free passes, spread apart", () => {
  const ids = teams(13).map((n) => 100 + n);
  const draw = drawBracket(ids, lcg(7))!;
  assert.equal(draw.size, 16);
  assert.deepEqual([...draw.seeds].sort((a, b) => a - b), ids);
  const tables = firstPlayoffTables(playoff(draw.size), draw.seeds, BYE_TEAM_ID);
  assert.equal(tables.length, 8);
  const seated = tables.flatMap((x) => [x.team1, x.team2]).filter((id) => !isByeTeam(id));
  assert.deepEqual([...seated].sort((a, b) => a - b), ids);
  const passes = tables.filter((x) => isByeTeam(x.team2));
  assert.deepEqual(passes.map((x) => x.team1).sort((a, b) => a - b), draw.seeds.slice(0, 3).sort((a, b) => a - b));
  // the 1/4 finala's tables are the places 1–2, 3–4 …: no two free passes in one of them
  const quarter = passes.map((x) => Math.ceil(x.slot! / 2));
  assert.equal(new Set(quarter).size, passes.length);
});

test("the free passes go to random teams: another draw gives them to others", () => {
  const ids = teams(13);
  const passes = (seed: number) => drawBracket(ids, lcg(seed))!.seeds.slice(0, 3).sort((a, b) => a - b).join(",");
  assert.notEqual(passes(7), passes(11));
  assert.equal(passes(7), passes(7));
});

test("fewer than 4 teams make no draw", () => {
  assert.equal(drawBracket([1, 2, 3], lcg(1)), null);
});

test("before the draw the bracket for a number of teams: 13 teams are bracket 16, 1/8 finala of 5 tables and 3 free passes", () => {
  assert.deepEqual(bracketPlan(playoff(null), 13), {
    size: 16,
    byes: 3,
    kolos: [
      {kolo: 1, name: "1/8 finala", tables: 5, byes: 3, bestOf: 1, thirdPlace: null},
      {kolo: 2, name: "1/4 finala", tables: 4, byes: 0, bestOf: 3, thirdPlace: null},
      {kolo: 3, name: "1/2 finala", tables: 2, byes: 0, bestOf: 3, thirdPlace: null},
      {kolo: 4, name: "Finale", tables: 1, byes: 0, bestOf: 5, thirdPlace: 3},
    ],
  });
  assert.equal(bracketPlan(playoff(null, {third: false}), 4)!.kolos[1].thirdPlace, null);
  assert.equal(bracketPlan(playoff(null), 3), null);
});

// ---------- the match for 3rd place ----------

test("without Meč za 3. mjesto the last round has the final only", () => {
  const semis = [
    {slot: 1, winner: 1, loser: 4},
    {slot: 2, winner: 2, loser: 3},
  ];
  assert.deepEqual(nextPlayoffPairs(semis, 2, undefined, false), [{slot: 1, team1: 1, team2: 2}]);
  assert.equal(nextPlayoffPairs(semis, 2).length, 2);
  const tables = playOut(playoff(8, {third: false}), teams(8));
  assert.deepEqual(tables.filter((x) => x.kolo === 3).map((x) => [x.slot, x.team1, x.team2]), [[1, 1, 2]]);
});

// ---------- the final standings ----------

test("13 teams: 1st to 4th from the final and the match for 3rd place, the 1/4 finala's losers share 5th, the 1/8 finala's 9th", () => {
  const t = playoff(16);
  assert.deepEqual(places(playoffPlaces(t, playOut(t, teams(13)))), [
    [1, [1]],
    [2, [2]],
    [3, [3]],
    [4, [4]],
    [5, [5, 6, 7, 8]],
    [9, [9, 10, 11, 12, 13]],
  ]);
});

test("without the match for 3rd place both losers of the 1/2 finala share 3rd", () => {
  const t = playoff(16, {third: false});
  assert.deepEqual(places(playoffPlaces(t, playOut(t, teams(13)))), [
    [1, [1]],
    [2, [2]],
    [3, [3, 4]],
    [5, [5, 6, 7, 8]],
    [9, [9, 10, 11, 12, 13]],
  ]);
});

test("a team that doesn't come to its 1/4 finala comes after the round's losers who played: 5., 5., 5., 8.", () => {
  const t = playoff(16);
  // seed 8 meets seed 1 in the 1/4 finala
  const groups = playoffPlaces(t, playOut(t, teams(13), {noShow: new Map([[8, 2]])}));
  assert.deepEqual(places(groups)?.slice(4), [
    [5, [5, 6, 7]],
    [8, [8]],
    [9, [9, 10, 11, 12, 13]],
  ]);
  assert.deepEqual(groups?.map((g) => g.kolo), [4, 4, 4, 4, 2, 2, 1]);
});

test("a finalist is 2nd unless it wins the final, also when it doesn't come to it or leaves before it", () => {
  const t = playoff(8);
  const noShow = playoffPlaces(t, playOut(t, teams(8), {noShow: new Map([[1, 3]])}));
  assert.deepEqual(places(noShow)?.slice(0, 2), [
    [1, [2]],
    [2, [1]],
  ]);
  const left = playoffPlaces(t, playOut(t, teams(8), {leaves: new Map([[1, 2]])}));
  assert.deepEqual(places(left)?.slice(0, 4), [
    [1, [2]],
    [2, [1]],
    [3, [3]],
    [4, [4]],
  ]);
});

test("the standings wait until the final and the match for 3rd place are played", () => {
  const t = playoff(8);
  const tables = playOut(t, teams(8));
  const thirdLive = tables.map((x) => (x.kolo === 3 && x.slot === 2 ? {...x, winner: null} : x));
  assert.equal(playoffPlaces(t, thirdLive), null);
  const finalLive = tables.map((x) => (x.kolo === 3 && x.slot === 1 ? {...x, winner: null} : x));
  assert.equal(playoffPlaces(t, finalLive), null);
  assert.equal(playoffPlaces(t, tables.filter((x) => x.kolo < 3)), null);
  assert.equal(playoffPlaces(playoff(null), []), null);
});

// ---------- the form ----------

test("a Playoff as Novi turnir's design makes it has nothing wrong: no Broj kola, no bracket size, 3rd place optional", () => {
  assert.deepEqual(playoffFormatErrors(settings(), {maxTeams: null}), {});
  assert.deepEqual(playoffFormatErrors(settings({third_place_best_of: null}), {maxTeams: 16}), {});
});

test("a Playoff has the games of its 5 rows, odd from 1 to 9, and room for 4 teams; with a repasaž and its settings it is accepted (DECISIONS 198)", () => {
  assert.equal(playoffFormatErrors(settings({playoff_best_of: [1, 3, 3, 5]}), {maxTeams: null}).playoff_best_of, BEST_OF_ROUNDS_ERROR);
  assert.equal(playoffFormatErrors(settings({playoff_best_of: [1, 1, 2, 3, 5]}), {maxTeams: null}).playoff_best_of, BEST_OF_ERROR);
  assert.equal(playoffFormatErrors(settings({third_place_best_of: 4}), {maxTeams: null}).third_place_best_of, BEST_OF_ERROR);
  assert.equal(playoffFormatErrors(settings(), {maxTeams: 3}).max_teams, PLAYOFF_MAX_TEAMS_ERROR);
  assert.equal(playoffFormatErrors(settings(), {maxTeams: 4}).max_teams, undefined);
  assert.equal(playoffFormatErrors(settings({repechage_fee: 1000}), {maxTeams: null}).repechage_fee, REPECHAGE_FEE_ERROR);
  assert.equal(playoffFormatErrors(settings({repechage_fee: 999}), {maxTeams: null}).repechage_fee, undefined);
  // (until package 9 a repasaž was refused here with "Playoff s repasažom još nije dostupan.")
  assert.deepEqual(playoffFormatErrors(settings({repechage: true, repechage_fee: 10, third_place_best_of: null, repechage_until: 1, extra_life: false, repechage_best_of: [3, 3, 5]}), {maxTeams: null}), {});
});

test("Automatska kola for a Playoff without a repasaž, not with one", () => {
  assert.equal(autoPublishAllowed({format: "PLAYOFF", repechage: false}), true);
  assert.equal(autoPublishAllowed({format: "PLAYOFF", repechage: true}), false);
  const draft = {format: "PLAYOFF" as const, repechage: false, openSignups: true, autoPublish: true};
  assert.deepEqual(withFormatRules(draft), {...draft, openSignups: false});
});

// ---------- how long it runs ----------

test("13 teams (bracket 16, 3 free passes) run 8 to 12 games, 10.8 expected: about 6 h 35 min with 3 breaks", () => {
  const e = durationEstimate({...settings(), rounds: 9, matches_per_round: 2, game_minutes: 35, teams: 13});
  assert.equal(e.swiss, 0);
  assert.equal(e.breaks, 15);
  assert.deepEqual([e.playoff!.games.min, e.playoff!.games.max], [8, 12]);
  assert.ok(Math.abs(e.playoff!.games.avg - 10.8125) < 1e-9);
  assert.equal(durationLabel(e.total.avg), "6 h 35 min");
  assert.deepEqual([durationLabel(e.total.min), durationLabel(e.total.max)], ["4 h 55 min", "7 h 15 min"]);
});

test("the first round's free passes play no match: 6 teams have two 1/4 finala do 2 pobjede, not four", () => {
  // bracket 8: 1/4 finala (2 tables, do 2 pobjede), 1/2 finala (2 tables, do 2 pobjede), Finale do 3 with 3rd place
  // do 2. Two matches of up to 3 games are both over after 2 games with 1/4: 2.75 games expected, four would take
  // 2.9375; the 1/2 finala the same 2.75, the last round 4.125
  const e = durationEstimate({...settings(), rounds: 0, matches_per_round: 2, game_minutes: 35, teams: 6});
  assert.deepEqual([e.playoff!.games.min, e.playoff!.games.max], [7, 11]);
  assert.ok(Math.abs(e.playoff!.games.avg - 9.625) < 1e-9);
});

test("the simulation counts 16 teams until it has a number, and 4 teams are a 1/2 finala and a final", () => {
  const base = {...settings(), rounds: 9, matches_per_round: 2, game_minutes: 35};
  assert.deepEqual(durationEstimate(base), durationEstimate({...base, teams: 16}));
  // a drawn bracket's size is not the number of teams: the simulation still counts 16
  assert.deepEqual(durationEstimate({...base, playoff_size: 32}), durationEstimate({...base, teams: 16}));
  const four = durationEstimate({...base, teams: 4});
  assert.deepEqual([four.playoff!.games.min, four.playoff!.games.max, four.breaks], [5, 8, 5]);
  assert.equal(durationEstimate({...base, teams: 3}).playoff, null);
});
