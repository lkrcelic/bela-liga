// Guards "Svi" on a competition (STATISTIKA_PLAN.md package 3): the counter (O46), no Postoci (moved to Zajednica,
// DECISIONS 211, where a kontra štiglja is a fall, O31), the Top 3 lists with every team in order and no threshold (O47, O50), the longest streak only in a
// league (O45), and the competition's records with whose they were (O48). And Kuća slavnih (package 4): the counter over
// every competition, wins, % pobjeda from 100 partije, partije, trophies as at the Olympics, the percentage lists from
// 100 partije with hands (O52–O54, O62).
import assert from "node:assert/strict";
import {test} from "node:test";
import {computeHandTotals} from "../bela/scoring";
import {competitionHall, hallOfFame, HALL_TOP} from "../stats/competitionStats";
import {competitionsSentence, everyNth, hallLineSub, hallOfFameTiles, hallSummaries, hallValue, pctText, shortPoints, zvanjeTitle} from "../stats/statsView";
import {globalPercents} from "../stats/percents";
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

test("the counter: partije, dijeljenja, štiglje, every point scored, how many zvanja and their points (the user, 20.12.), hours of play", () => {
  const h = competitionHall(ms, {kind: "league", id: 1, name: "Jesen"});
  // three zvanja shown (two 50s and a 200), 300 points from them
  assert.deepEqual(h.counter, {partije: 3, dijeljenja: 5, stiglje: 2, bodovi: 1001 + 700 + 1001 + 400 + 1001 + 700, broj_zvanja: 3, zvanja: 50 + 50 + 200, sati: 1});
});

test("a competition's hall has no Postoci: they moved to Zajednica (DECISIONS 211)", () => {
  assert.equal("percents" in competitionHall(ms, {kind: "league", id: 1, name: "Jesen"}), false);
});

test("Postoci on Zajednica (DECISIONS 211): every zvanje, prolaz and pad of the called dijeljenja, štiglja and kontra štiglja of all", () => {
  // the three partije above, plus one where A calls and takes every trick (a štiglja, not a kontra one) and an old
  // dijeljenje without a caller in which A shows a 20
  const old: StatHand = {caller: null, pass: true, stiglja: false, game: [100, 62], ann: [20, 0], total: [120, 62], zvanja: [[20], []]};
  const all = [...ms, match({date: "2026-11-20", hands: [real({caller: 1, game: [252, 0], stiglja: true}), old]})];
  const p = globalPercents(all);
  // 7 dijeljenja, 6 called; falls: C's and the two kontra štiglje → 3 of 6
  assert.equal(p.dijeljenja, 7);
  assert.equal(p.zvani, 6);
  assert.equal(p.pad, 50);
  assert.equal(p.prolaz, 50);
  // a zvanje in 4 of 7 (two 50s, a 200, the 20); none of 100 or 150
  assert.deepEqual(p.zvanja, [
    {key: "sva", value: 57.1},
    {key: 20, value: 14.3},
    {key: 50, value: 28.6},
    {key: 100, value: 0},
    {key: 150, value: 0},
    {key: 200, value: 14.3},
  ]);
  // three štiglje, two of them taken by the side that didn't call
  assert.equal(p.stiglja, 42.9);
  assert.equal(p.kontra, 28.6);
  // prolaz and pad always make 100: 1 fall in 16 calls is 6,25 % → 6,3, and prolaz 93,7 (rounded on its own it would
  // be 93,8, and the two 100,1)
  const sixteen = globalPercents([match({hands: [real({caller: 1, game: [60, 102]}), ...Array.from({length: 15}, () => real({caller: 1, game: [100, 62]}))]})]);
  assert.deepEqual([sixteen.pad, sixteen.prolaz], [6.3, 93.7]);
  // nothing played: no percentages
  assert.deepEqual(globalPercents([]), {dijeljenja: 0, zvani: 0, prolaz: null, pad: null, zvanja: [{key: "sva", value: null}, ...[20, 50, 100, 150, 200].map((key) => ({key, value: null}))], stiglja: null, kontra: null});
});

test("Postoci's words: how often (svako N. dijeljenje) and the zvanje's title", () => {
  assert.equal(everyNth(5.3), "svako 19. dijeljenje");
  assert.equal(everyNth(52.6), "svako 2. dijeljenje");
  assert.equal(everyNth(100), "svako dijeljenje");
  assert.equal(everyNth(0), null);
  assert.equal(everyNth(null), null);
  assert.equal(zvanjeTitle("sva"), "Barem jedno zvanje");
  assert.equal(zvanjeTitle(150), "Zvanje 150");
});

test("the lists: every team in order without a threshold, no Najbrži list (the user, 20.12.), the longest streak only in a league", () => {
  const h = competitionHall(ms, {kind: "league", id: 1, name: "Jesen"});
  const list = (k: string) => h.lists.find((l) => l.key === k)!.lines.map((x) => [x.team_name, x.value]);
  // passing: A 2 of 2, C 0 of 1, B 0 of 2
  assert.deepEqual(list("prolaz"), [["A", 100], ["B", 0], ["C", 0]]);
  // calls per dijeljenje: C 1 of 1, A 2 of 4, B 2 of 5
  assert.deepEqual(list("hrabri"), [["C", 100], ["A", 50], ["B", 40]]);
  // the opponent's falls: A brought down both of B's calls, B one of A's and C's three; C's opponent never called
  assert.deepEqual(list("rusi"), [["A", 100], ["B", 33.3]]);
  // a league's zvanja per partija with hands (DECISIONS 215): B 200 in 3, A 100 in 2; a tournament's in all
  assert.deepEqual(list("zvanja"), [["B", 66.7], ["A", 50]]);
  assert.deepEqual(competitionHall(ms, {kind: "tournament", id: 1, name: "Kup"}).lists.find((l) => l.key === "zvanja")!.lines.map((x) => [x.team_name, x.value]), [["B", 200], ["A", 100]]);
  assert.deepEqual(list("stiglje"), [["A", 2]]);
  assert.deepEqual(h.lists.map((l) => l.key), ["prolaz", "hrabri", "rusi", "zvanja", "stiglje", "niz"]);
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
  // no best hand, though B took 362 in one when C fell with B's 200 on the table (DECISIONS 214)
  assert.deepEqual(r.map((x) => x.kind), ["biggest", "thinnest", "zvanja", "stiglje"]);
});

test("what the screen shows: a percentage with a decimal comma only when needed, a dash for none; the blue counter's tiles with their plurals (a competition's too, DECISIONS 209)", () => {
  assert.deepEqual([pctText(null), pctText(60), pctText(33.3), pctText(0)], ["–", "60 %", "33,3 %", "0 %"]);
  const tiles = (c: Partial<Parameters<typeof hallOfFameTiles>[0]>) => hallOfFameTiles({partije: 0, dijeljenja: 0, stiglje: 0, bodovi: 0, broj_zvanja: 0, sati: 0, ...c}).map((t) => `${t.value} ${t.label}`);
  assert.deepEqual(tiles({partije: 1, dijeljenja: 1, stiglje: 1, bodovi: 1001, broj_zvanja: 1, sati: 1}), ["1 partija", "1 dijeljenje", "1 štiglja", "1001 bodova", "1 zvanje", "1 h kartanja"]);
  assert.deepEqual(tiles({broj_zvanja: 3}).slice(4, 5), ["3 zvanja"]);
  assert.deepEqual(tiles({partije: 3, dijeljenja: 4, stiglje: 2}).slice(0, 3), ["3 partije", "4 dijeljenja", "2 štiglje"]);
  assert.deepEqual(tiles({partije: 30, dijeljenja: 284, stiglje: 16}).slice(0, 3), ["30 partija", "284 dijeljenja", "16 štiglji"]);
});

// ---------- Kuća slavnih (package 4, O52–O54, O59, O62) ----------

// 100 partije between A and B with a hand each (A wins 60, every one A's call, passed), plus C's three partije above:
// C is in every list without a threshold and in none with one
const hall = (() => {
  const many: StatMatch[] = [];
  for (let i = 0; i < 100; i++) {
    const aWins = i < 60;
    many.push(match({date: `2026-10-${String((i % 28) + 1).padStart(2, "0")}`, competition: {kind: i < 50 ? "league" : "tournament", id: i < 50 ? 1 : 2, name: "x"}, score: aWins ? [1001, 500] : [500, 1001], hands: [real({caller: 1, game: [100, 62]})]}));
  }
  return [...many, ...ms];
})();
const podiums = [
  {team_id: A, team_name: "A", place: 2 as const},
  {team_id: A, team_name: "A", place: 2 as const},
  {team_id: B, team_name: "B", place: 1 as const},
  {team_id: C, team_name: "C", place: 2 as const},
  {team_id: C, team_name: "C", place: 3 as const},
  {team_id: C, team_name: "C", place: 3 as const},
];

test("Kuća slavnih: since the first partija, how many leagues and tournaments, the counter over every competition", () => {
  const h = hallOfFame(hall, podiums);
  assert.deepEqual([h.since, h.leagues, h.tournaments, h.counter.partije], ["2026-10-01", 1, 1, 103]);
});

test("Kuća slavnih: wins with no threshold, % pobjeda only from 100 partije, partije; top 10 each", () => {
  const h = hallOfFame(hall, podiums);
  const pairs = (l: {team_name: string; value: number}[]) => l.map((x) => [x.team_name, x.value]);
  // A: 60 + 2, B: 40, C: 1
  assert.deepEqual(pairs(h.wins), [["A", 62], ["B", 40], ["C", 1]]);
  // A 62 of 102, B 40 of 103; C's 1 of 1 is under 100 partije
  assert.deepEqual(pairs(h.winPct), [["A", 61], ["B", 39]]);
  assert.deepEqual(pairs(h.partije), [["B", 103], ["A", 102], ["C", 1]]);
  const twelve = Array.from({length: 12}, (_, i) => match({team1: 100 + i, team2: 200 + i, names: [`T${String(i).padStart(2, "0")}`, `U${i}`]}));
  assert.equal(hallOfFame(twelve, []).wins.length, HALL_TOP);
});

test("Kuća slavnih: trophies ranked as at the Olympics, gold before any number of silvers, silver before bronze", () => {
  const t = hallOfFame(hall, podiums).trophies.map((x) => [x.team_name, x.gold, x.silver, x.bronze]);
  assert.deepEqual(t, [["B", 1, 0, 0], ["A", 0, 2, 0], ["C", 0, 1, 2]]);
});

test("Kuća slavnih: the percentage Top 3 lists only for teams with 100 partije with hands, no Najviše zvanja (DECISIONS 201) and no records of all time (DECISIONS 203)", () => {
  const h = hallOfFame(hall, podiums);
  const names = (k: string) => h.lists.find((l) => l.key === k)!.lines.map((x) => x.team_name);
  // C called (and fell) once but has one partija with hands; B never passed: 0 of 2
  assert.deepEqual(names("prolaz"), ["A", "B"]);
  assert.deepEqual(names("hrabri"), ["A", "B"]);
  // no threshold on counts and the streak: C is there
  assert.ok(names("stiglje").includes("A") && names("niz").includes("C"));
  // no Najviše zvanja over all time: it only follows the partije played (the user, 20.12.); a competition keeps it
  assert.deepEqual(h.lists.map((l) => l.key), ["prolaz", "hrabri", "rusi", "stiglje", "niz"]);
  assert.equal("records" in h, false);
});

test("a league's Najviše zvanja po partiji (option D, DECISIONS 215): a place from half the league's partije, the rest after it without one; a tournament's stays in all", () => {
  // D shows a 100 and a 50 in its only partija against C: the best per partija, but under half of B's 3 partije
  const D = 4;
  const withD = [...ms, match({team1: D, team2: C, names: ["D", "C"], hands: [real({caller: 1, game: [100, 62], zvanja: [[100, 50], []]})]})];
  const z = competitionHall(withD, {kind: "league", id: 1, name: "Jesen"}).lists.find((l) => l.key === "zvanja")!;
  assert.deepEqual([z.title, z.unit, z.min_partije], ["Najviše zvanja po partiji", "po_partiji", 2]);
  // A has the rounded-up half (2 of 3): it keeps its place; C showed no zvanja and isn't listed
  assert.deepEqual(z.lines.map((x) => [x.team_name, x.value, x.partije, x.total]), [["B", 66.7, 3, 200], ["A", 50, 2, 100]]);
  assert.deepEqual(z.unranked!.map((x) => [x.team_name, x.value, x.partije, x.total]), [["D", 150, 1, 150]]);
  // what the rows say: one decimal, the partije and the total under the name
  assert.deepEqual([hallValue("po_partiji", 66.7), hallValue("po_partiji", 50)], ["66,7", "50,0"]);
  assert.deepEqual([hallLineSub(z.lines[0]), hallLineSub(z.unranked![0]), hallLineSub({})], ["3 partije · 200 ukupno", "1 partija · 150 ukupno", null]);
  // exactly half keeps its place: B played 4 partije, A 2 (an even most, so half is 2 without rounding)
  const E = 5;
  const even = [
    match({hands: [real({caller: 1, game: [100, 62], zvanja: [[20], []]})]}),
    match({hands: [real({caller: 1, game: [100, 62]})]}),
    match({team1: B, team2: E, names: ["B", "E"], hands: [real({caller: 1, game: [100, 62], zvanja: [[50], []]})]}),
    match({team1: B, team2: E, names: ["B", "E"], hands: [real({caller: 1, game: [100, 62]})]}),
  ];
  const ze = competitionHall(even, {kind: "league", id: 1, name: "Jesen"}).lists.find((l) => l.key === "zvanja")!;
  assert.equal(ze.min_partije, 2);
  assert.deepEqual(ze.lines.map((x) => [x.team_name, x.partije]), [["B", 4], ["A", 2]]);
  assert.deepEqual(ze.unranked, []);
  // a tournament keeps the points in all, with every team ranked
  const t = competitionHall(withD, {kind: "tournament", id: 1, name: "Kup"}).lists.find((l) => l.key === "zvanja")!;
  assert.deepEqual([t.title, t.unit, t.unranked], ["Najviše zvanja", "", undefined]);
  assert.deepEqual(t.lines.map((x) => [x.team_name, x.value]), [["B", 200], ["D", 150], ["A", 100]]);
});

test("Kuća slavnih on the screen: how many leagues and tournaments, a list's value, each section's first place (O86)", () => {
  // the line under the big number (option B, DECISIONS 208)
  assert.deepEqual(
    [competitionsSentence({leagues: 3, tournaments: 8}), competitionsSentence({leagues: 1, tournaments: 1}), competitionsSentence({leagues: 5, tournaments: 2}), competitionsSentence({leagues: 0, tournaments: 21}), competitionsSentence({leagues: 0, tournaments: 0})],
    ["u 3 lige i 8 turnira", "u 1 ligi i 1 turniru", "u 5 liga i 2 turnira", "u 21 turniru", null]
  );
  assert.deepEqual([hallValue("%", 84), hallValue("", 214)], ["84 %", "214"]);
  const s = hallSummaries(hallOfFame(hall, podiums));
  assert.equal(s.wins, "1. A · 62 pobjede");
  assert.equal(s.winPct, "1. A · 61 % · 100+ partija");
  assert.equal(s.partije, "1. B · 103 partije");
  assert.equal(s.trophies, "1. B · 1 zlato");
  assert.equal(s.lists.prolaz, "1. A · 100 %");
  // nothing yet: every section says so; a team with silvers only says its silvers
  const empty = hallSummaries(hallOfFame([], []));
  assert.deepEqual([empty.wins, empty.winPct, empty.trophies], ["Još nema podataka", "Za ekipe sa 100+ partija", "Još nema podataka"]);
  assert.equal(hallSummaries(hallOfFame([], [{team_id: A, team_name: "A", place: 2}, {team_id: A, team_name: "A", place: 2}])).trophies, "1. A · 2 srebra");
});

// n partije between two teams: the first wins `wins` of them; `hands` of them have a hand (the first team calls)
let nextTeam = 1000;
function series(names: [string, string], n: number, wins: number, hands: number): StatMatch[] {
  const [t1, t2] = [nextTeam++, nextTeam++];
  return Array.from({length: n}, (_, i) =>
    match({team1: t1, team2: t2, names, score: i < wins ? [1001, 500] : [500, 1001], hands: i < hands ? [real({caller: 1, game: [100, 62]})] : []})
  );
}

test("Kuća slavnih at the threshold: 99 partije are left out, 100 are in; % pobjeda counts every partija, the percentage Top 3 lists only the ones with hands", () => {
  const h = hallOfFame([...series(["P", "F1"], 99, 99, 99), ...series(["Q", "F2"], 100, 100, 100), ...series(["R", "F3"], 100, 60, 50)], []);
  // R won 60 of its 100 partije (not of the 50 with hands); P and F1 have 99
  assert.deepEqual(h.winPct.map((x) => [x.team_name, x.value]), [["Q", 100], ["R", 60], ["F3", 40], ["F2", 0]]);
  // only Q and F2 have 100 partije with hands; R and F3 have 50
  assert.deepEqual(h.lists.find((l) => l.key === "hrabri")!.lines.map((x) => [x.team_name, x.value]), [["Q", 100], ["F2", 0]]);
});

test("Kuća slavnih: the trophies' order is gold, then silver, then bronze, against the alphabet", () => {
  const p = (team_name: string, places: (1 | 2 | 3)[]) => places.map((place) => ({team_id: team_name.charCodeAt(0), team_name, place}));
  const t = hallOfFame([], [...p("Charlie", [2, 3]), ...p("Xray", [2, 3, 3]), ...p("Bravo", [2, 3, 3, 3, 3, 3]), ...p("Yankee", [2, 2]), ...p("Zeta", [1])]).trophies;
  assert.deepEqual(t.map((x) => [x.team_name, x.gold, x.silver, x.bronze]), [["Zeta", 1, 0, 0], ["Yankee", 0, 2, 0], ["Bravo", 0, 1, 5], ["Xray", 0, 1, 2], ["Charlie", 0, 1, 1]]);
});

test("Kuća slavnih: every top 10 list stops at 10", () => {
  const twelvePairs = Array.from({length: 6}, (_, i) => series([`A${String(i).padStart(2, "0")}`, `B${String(i).padStart(2, "0")}`], 100, 50 + i, 0)).flat();
  const podiums = Array.from({length: 12}, (_, i) => ({team_id: i + 1, team_name: `T${String(i).padStart(2, "0")}`, place: 1 as const}));
  const h = hallOfFame(twelvePairs, podiums);
  assert.deepEqual([h.wins.length, h.winPct.length, h.partije.length, h.trophies.length], [HALL_TOP, HALL_TOP, HALL_TOP, HALL_TOP]);
});

test("the blue counter's figures (option B, DECISIONS 208; keys for the tiles' icons): points shortened from a million, zvanja shown, hours; no points of zvanja", () => {
  assert.deepEqual([shortPoints(845210), shortPoints(999999), shortPoints(1_000_000), shortPoints(2_270_121), shortPoints(2_960_000)], ["845210", "999999", "1 mil.", "2,3 mil.", "3 mil."]);
  const t = hallOfFameTiles({partije: 1271, dijeljenja: 2844, stiglje: 146, bodovi: 2_270_121, broj_zvanja: 2412, sati: 457});
  assert.deepEqual(t.map((x) => x.key), ["partije", "dijeljenja", "stiglje", "bodovi", "zvanja", "kartanja"]);
  assert.deepEqual(t.map((x) => `${x.value} ${x.label}`), ["1271 partija", "2844 dijeljenja", "146 štiglji", "2,3 mil. bodova", "2412 zvanja", "457 h kartanja"]);
});
