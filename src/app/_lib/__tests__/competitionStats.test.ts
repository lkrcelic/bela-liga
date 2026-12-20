// Guards "Svi" on a competition (STATISTIKA_PLAN.md package 3): the counter (O46), Postoci with a kontra štiglja as a fall
// (O51, O31), the Top 3 lists with every team in order and no threshold (O47, O50), the longest streak only in a league
// (O45), and the competition's records with whose they were (O48).
import assert from "node:assert/strict";
import {test} from "node:test";
import {computeHandTotals} from "../bela/scoring";
import {competitionHall} from "../stats/competitionStats";
import {hallCounterTiles, pctText} from "../stats/statsView";
import type {StatHand, StatMatch, ZvanjeType} from "../stats/teamStats";

const A = 1,
  B = 2,
  C = 3;
let id = 1;
function real(h: {caller: 1 | 2; game: [number, number]; zvanja?: [ZvanjeType[], ZvanjeType[]]; stiglja?: boolean}): StatHand {
  const zvanja = h.zvanja ?? [[], []];
  const ann: [number, number] = [zvanja[0].reduce((x, y) => x + y, 0), zvanja[1].reduce((x, y) => x + y, 0)];
  const t = computeHandTotals({gamePoints1: h.game[0], gamePoints2: h.game[1], announcementPoints1: ann[0], announcementPoints2: ann[1], trumpCaller: h.caller, completeVictory: h.stiglja ?? false});
  return {caller: h.caller, pass: t.pass, stiglja: h.stiglja ?? false, game: h.game, ann, total: [t.totalPoints1, t.totalPoints2], zvanja};
}
const at = (min: number) => ({start: new Date("2026-11-01T20:00:00Z"), end: new Date(new Date("2026-11-01T20:00:00Z").getTime() + min * 60_000)});
const match = (m: Partial<StatMatch>): StatMatch => ({
  id: id++,
  roundId: 100 + id,
  competition: {kind: "league", id: 1, name: "Jesen"},
  date: "2026-11-01",
  kolo: 1,
  team1: A,
  team2: B,
  names: ["A", "B"],
  score: [1001, 700],
  timeExpired: false,
  start: null,
  end: null,
  hands: [],
  ...m,
});

// C beats B in 20 minutes (C calls and falls, B shows a 200), listed first though it was played last; A beats B twice
// (A calls and passes with a 50, then B calls and A takes a kontra štiglja)
const ms = [
  match({date: "2026-11-15", ...at(20), team1: C, names: ["C", "B"], hands: [real({caller: 1, game: [60, 102], zvanja: [[], [200]]})]}),
  match({date: "2026-11-01", ...at(30), hands: [real({caller: 1, game: [100, 62], zvanja: [[50], []]}), real({caller: 2, game: [252, 0], stiglja: true})]}),
  match({date: "2026-11-08", ...at(30), score: [1001, 400], hands: [real({caller: 1, game: [100, 62], zvanja: [[50], []]}), real({caller: 2, game: [252, 0], stiglja: true})]}),
];

test("the counter: partije, dijeljenja, štiglje, every point scored, the sum of zvanja (O46), hours of play", () => {
  const h = competitionHall(ms, {kind: "league", id: 1, name: "Jesen"});
  assert.deepEqual(h.counter, {partije: 3, dijeljenja: 5, stiglje: 2, bodovi: 1001 + 700 + 1001 + 400 + 1001 + 700, zvanja: 50 + 50 + 200, sati: 1});
});

test("Postoci over every dijeljenje: a zvanje, a 50, a 150 or 200, the caller's fall (a kontra štiglja is one), a štiglja", () => {
  const p = Object.fromEntries(competitionHall(ms, {kind: "league", id: 1, name: "Jesen"}).percents.map((x) => [x.key, x.value]));
  // 5 hands: zvanja in 3 (two 50s, one 200); 5 calls, falls: the two kontra štiglje and C's → 3
  assert.deepEqual(p, {zvanje: 60, z50: 40, z100: 0, z150: 20, pad: 60, stiglja: 40});
});

test("the lists: every team in order without a threshold, the fastest first, the longest streak only in a league", () => {
  const h = competitionHall(ms, {kind: "league", id: 1, name: "Jesen"});
  const list = (k: string) => h.lists.find((l) => l.key === k)!.lines.map((x) => [x.team_name, x.value]);
  // passing: A 2 of 2, C 0 of 1, B 0 of 2
  assert.deepEqual(list("prolaz"), [["A", 100], ["B", 0], ["C", 0]]);
  // calls per dijeljenje: C 1 of 1, A 2 of 4, B 2 of 5
  assert.deepEqual(list("hrabri"), [["C", 100], ["A", 50], ["B", 40]]);
  // the opponent's falls: A brought down both of B's calls, B one of A's and C's three; C's opponent never called
  assert.deepEqual(list("rusi"), [["A", 100], ["B", 33.3]]);
  assert.deepEqual(list("zvanja"), [["B", 200], ["A", 100]]);
  assert.deepEqual(list("stiglje"), [["A", 2]]);
  // B: 30, 30 and 20 minutes → 27
  assert.deepEqual(list("brzi"), [["C", 20], ["B", 27], ["A", 30]]);
  assert.deepEqual(list("niz"), [["A", 2], ["C", 1]]);
  assert.equal(competitionHall(ms, {kind: "tournament", id: 1, name: "Kup"}).lists.some((l) => l.key === "niz"), false);
});

test("the competition's records: the best of every team's, with whose it was", () => {
  const r = competitionHall(ms, {kind: "league", id: 1, name: "Jesen"}).records;
  const by = (k: string) => r.find((x) => x.kind === k)!;
  assert.deepEqual([by("biggest").value, by("biggest").team, by("biggest").match.opponent], [601, "A", "B"]);
  // A and C both won by 301: the tie keeps the first time (A on 1.11.), though C's partija comes first in the list
  assert.deepEqual([by("thinnest").value, by("thinnest").team, by("thinnest").match.date], [301, "A", "2026-11-01"]);
  // the most zvanja in a partija: B's 200; the most štiglje: A's one in a partija (the tie keeps the first)
  assert.deepEqual([by("zvanja").value, by("zvanja").team], [200, "B"]);
  assert.deepEqual([by("stiglje").value, by("stiglje").team, by("stiglje").match.date], [1, "A", "2026-11-01"]);
  assert.deepEqual([by("fastest").value, by("fastest").team], [20, "C"]);
  // C fell with B's 200 on the table: B took 162 and every zvanje, the best hand
  assert.deepEqual([by("hand").value, by("hand").team], [362, "B"]);
});

test("what the screen shows: a percentage with a decimal comma only when needed, a dash for none; the counter's tiles with their plurals", () => {
  assert.deepEqual([pctText(null), pctText(60), pctText(33.3), pctText(0)], ["–", "60 %", "33,3 %", "0 %"]);
  const tiles = (c: Partial<Parameters<typeof hallCounterTiles>[0]>) => hallCounterTiles({partije: 0, dijeljenja: 0, stiglje: 0, bodovi: 0, zvanja: 0, sati: 0, ...c}).map((t) => `${t.value} ${t.label}`);
  assert.deepEqual(tiles({partije: 1, dijeljenja: 1, stiglje: 1, bodovi: 1001, zvanja: 20, sati: 1}), ["1 partija", "1 dijeljenje", "1 štiglja", "1001 bodova", "20 bodova zvanja", "1 h kartanja"]);
  assert.deepEqual(tiles({partije: 3, dijeljenja: 4, stiglje: 2}).slice(0, 3), ["3 partije", "4 dijeljenja", "2 štiglje"]);
  assert.deepEqual(tiles({partije: 30, dijeljenja: 284, stiglje: 16}).slice(0, 3), ["30 partija", "284 dijeljenja", "16 štiglji"]);
});
