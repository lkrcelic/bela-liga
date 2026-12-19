// Guards a team's statistics (STATISTIKA_PLAN.md package 1): Rezultati from partije (O23, O24, O26, O29), the Bela
// figures only from 20 partije with hands (O16, O60), zovete / prođete / srušite with a kontra štiglja as a fall (O30–O32),
// points when calling or not, with and without zvanja (O33, O81), zvanja and štiglje (O34–O38, O82, O83), the tempo
// (O41), the records (O43, O58), the averages over every team (O17) and the difference tag (O75).
import assert from "node:assert/strict";
import {computeHandTotals} from "../bela/scoring";
import {test} from "node:test";
import {num, recordRow, sectionSummaries, streakLabel} from "../stats/statsView";
import {callerFell, diffTag, monthOf, remaining, StatHand, StatMatch, ZvanjeType, streaks, teamRecords, teamStats, ordered, minutesOf, STATS_THRESHOLD} from "../stats/teamStats";

const A = 1,
  B = 2,
  C = 3;
let id = 1;
const hand = (h: Partial<StatHand> = {}): StatHand => ({caller: 1, pass: true, stiglja: false, game: [100, 62], ann: [0, 0], total: [100, 62], zvanja: [[], []], ...h});
const match = (m: Partial<StatMatch> & {team1?: number; team2?: number}): StatMatch => ({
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

test("Rezultati: partije, P – I and % pobjeda, points for and against, gol razlika per partija and in all", () => {
  const ms = [match({score: [1001, 700]}), match({score: [800, 1001]}), match({team1: B, team2: A, names: ["B", "A"], score: [650, 1001]})];
  const r = teamStats(ms, A).results;
  assert.deepEqual([r.partije, r.won, r.lost, r.win_pct], [3, 2, 1, 67]);
  assert.deepEqual([r.points_for, r.points_against, r.points_per], [2802, 2351, 934]);
  assert.deepEqual([r.diff_total, r.diff_per], [451, 150]);
});

test("streaks: the current run since the last partija of the other kind, and the longest of each with its month", () => {
  const ms = [
    match({date: "2026-10-01", score: [1001, 0]}),
    match({date: "2026-10-02", score: [1001, 0]}),
    match({date: "2026-10-03", score: [1001, 0]}),
    match({date: "2026-11-01", score: [0, 1001]}),
    match({date: "2026-11-02", score: [0, 1001]}),
    match({date: "2026-12-01", score: [1001, 0]}),
  ];
  const s = streaks(ordered(ms, A), A);
  assert.deepEqual(s.streak, {kind: "win", n: 1});
  assert.deepEqual(s.longest_win, {n: 3, month: "listopad 2026."});
  assert.deepEqual(s.longest_loss, {n: 2, month: "studeni 2026."});
});

test("Forma: the last 10 partije, newest first, ours first in the score", () => {
  const ms = Array.from({length: 12}, (_, i) => match({date: `2026-10-${String(i + 1).padStart(2, "0")}`, score: i % 2 ? [700, 1001] : [1001, 700]}));
  const f = teamStats(ms, A).results.form;
  assert.equal(f.length, 10);
  assert.equal(f[0].date, "2026-10-12");
  assert.deepEqual([f[0].won, f[0].score], [false, [700, 1001]]);
});

test("the Bela figures stay hidden below 20 partije with hands; Rezultati show from the first partija", () => {
  const few = Array.from({length: STATS_THRESHOLD - 1}, () => match({hands: [hand()]}));
  const s = teamStats([...few, match({})], A);
  assert.equal(s.unlocked, false);
  assert.equal(s.adut, null);
  assert.equal(s.results.partije, 20);
  assert.equal(remaining(s), 1);
  assert.equal(teamStats([...few, match({hands: [hand()]})], A).unlocked, true);
});

// a hand as the app saves it (computeHandTotals: a fall gives the other side 162 and every zvanje, a štiglja is 252 and
// every zvanje for the side that took it, saved as passed)
function real(h: {caller: 1 | 2; game: [number, number]; zvanja?: [ZvanjeType[], ZvanjeType[]]; stiglja?: boolean}): StatHand {
  const zvanja = h.zvanja ?? [[], []];
  const ann: [number, number] = [zvanja[0].reduce((x, y) => x + y, 0), zvanja[1].reduce((x, y) => x + y, 0)];
  const t = computeHandTotals({gamePoints1: h.game[0], gamePoints2: h.game[1], announcementPoints1: ann[0], announcementPoints2: ann[1], trumpCaller: h.caller, completeVictory: h.stiglja ?? false});
  return {caller: h.caller, pass: t.pass, stiglja: h.stiglja ?? false, game: h.game, ann, total: [t.totalPoints1, t.totalPoints2], zvanja};
}

// 20 partije of A against B, each with the same four hands: A calls twice (passes once, falls once to B's kontra
// štiglja), B calls twice (passes once, falls once)
function fourHands(): StatHand[] {
  return [
    real({caller: 1, game: [100, 62], zvanja: [[20], []]}),
    real({caller: 1, game: [0, 252], stiglja: true, zvanja: [[], [50]]}),
    real({caller: 2, game: [70, 92]}),
    real({caller: 2, game: [90, 72], zvanja: [[100], []]}),
  ];
}

test("Adut: zovete, prođete (a kontra štiglja, saved as passed, is a fall), srušite, points when calling and not; a fall gives the game points to the other side", () => {
  const ms = Array.from({length: 20}, () => match({hands: fourHands()}));
  const a = teamStats(ms, A).adut!;
  assert.deepEqual(a.zovete, {value: 50, avg: 50});
  assert.deepEqual(a.prodjete, {value: 50, avg: 50});
  assert.deepEqual(a.srusite, {value: 50, avg: 50});
  // A calling: 120 and 0 → 60; game 100 and 0 (the kontra štiglja) → 50. Not calling: 70, and 262 when B fell (162 and
  // A's 100) → 166; game 70, and the hand's 162 when B fell → 116
  assert.deepEqual([a.bodovi_zovete.value, a.bodovi_igre_zovete.value, a.bodovi_ne_zovete.value, a.bodovi_igre_ne_zovete.value], [60, 50, 166, 116]);
});

test("Zvanja and štiglje: totals, per partija, by kind, the other side's; a kontra štiglja is counted on its own", () => {
  const ms = Array.from({length: 20}, () => match({hands: fourHands()}));
  const s = teamStats(ms, B);
  assert.deepEqual([s.zvanja!.ukupno_bodova, s.zvanja!.broj, s.zvanja!.po_partiji.value, s.zvanja!.broj_po_partiji], [1000, 20, 50, 1]);
  assert.equal(s.zvanja!.po_vrsti[50], 20);
  assert.equal(s.zvanja!.protivnika_po_partiji.value, 120);
  assert.deepEqual([s.stiglje!.ukupno, s.stiglje!.po_partiji.value, s.stiglje!.primljene, s.stiglje!.kontra], [20, 1, 0, 20]);
  assert.deepEqual([teamStats(ms, A).stiglje!.primljene, teamStats(ms, A).stiglje!.kontra], [20, 0]);
});

test("a kontra štiglja is a fall for the caller even though it is saved as passed; the caller's own štiglja is not", () => {
  assert.equal(callerFell(real({caller: 1, game: [0, 252], stiglja: true})), true);
  assert.equal(callerFell(real({caller: 1, game: [252, 0], stiglja: true})), false);
  assert.equal(callerFell(real({caller: 2, game: [90, 72], zvanja: [[100], []]})), true);
  assert.equal(callerFell(real({caller: 2, game: [70, 92]})), false);
});

test("the averages are every team's pooled figures in the scope", () => {
  const ms = [...Array.from({length: 20}, () => match({hands: [hand({caller: 1, pass: true})]})), ...Array.from({length: 20}, () => match({team1: C, team2: B, names: ["C", "B"], hands: [hand({caller: 2, pass: false})]}))];
  const a = teamStats(ms, A).adut!;
  // A always calls and passes; overall: 40 hands, 40 called, 20 passed
  assert.deepEqual(a.zovete, {value: 100, avg: 50});
  assert.deepEqual(a.prodjete, {value: 100, avg: 50});
});

test("Tempo: minutes from October 2026, a partija ended by the clock says nothing", () => {
  const at = (min: number) => ({start: new Date("2026-11-01T20:00:00Z"), end: new Date(new Date("2026-11-01T20:00:00Z").getTime() + min * 60_000)});
  assert.equal(minutesOf({...at(22), timeExpired: false, date: "2026-11-01"}), 22);
  assert.equal(minutesOf({...at(35), timeExpired: true, date: "2026-11-01"}), null);
  assert.equal(minutesOf({...at(22), timeExpired: false, date: "2026-09-30"}), null);
  const ms = Array.from({length: 20}, (_, i) => match({hands: [hand()], ...at(i % 2 ? 20 : 24)}));
  assert.deepEqual(teamStats(ms, A).tempo, {minutes: 22, all: 22});
});

test("records: the biggest and thinnest win (not by the clock), most zvanja and štiglje in a partija, fastest, best hand; a tie keeps the first", () => {
  const at = (min: number) => ({start: new Date("2026-11-01T20:00:00Z"), end: new Date(new Date("2026-11-01T20:00:00Z").getTime() + min * 60_000)});
  const ms = [
    match({date: "2026-10-01", score: [1001, 400], hands: [real({caller: 1, game: [252, 0], stiglja: true, zvanja: [[200], []]})], ...at(15)}),
    match({date: "2026-10-02", score: [1001, 999], timeExpired: true}),
    match({date: "2026-10-03", score: [1003, 1001], ...at(30)}),
    match({date: "2026-10-04", score: [1001, 400]}),
  ];
  const r = teamRecords(ordered(ms, A), A);
  const by = (k: string) => r.find((x) => x.kind === k)!;
  assert.deepEqual([by("biggest").value, by("biggest").match.date], [601, "2026-10-01"]);
  assert.deepEqual([by("thinnest").value, by("thinnest").match.date], [2, "2026-10-03"]);
  assert.deepEqual([by("zvanja").value, by("zvanja").extra], [200, "1 zvanje"]);
  assert.equal(by("stiglje").value, 1);
  assert.equal(by("fastest").value, 15);
  assert.deepEqual([by("hand").value, by("hand").extra], [452, "štiglja + 200"]);
});

test("the difference tag: green only where more is clearly better, grey otherwise; a comma for decimals", () => {
  assert.deepEqual(diffTag({value: 24, avg: 22}, 0, true), {text: "+2", tone: "up"});
  assert.deepEqual(diffTag({value: 54, avg: 50}), {text: "+4", tone: "neutral"});
  assert.deepEqual(diffTag({value: 0.19, avg: 0.24}, 2), {text: "−0,05", tone: "neutral"});
  assert.equal(diffTag({value: null, avg: 5}), null);
  assert.equal(monthOf("2026-11-20"), "studeni 2026.");
});

// ---------- what the screen writes ----------

test("numbers in Croatian: whole numbers in one piece, a comma for decimals, a real minus, + when asked", () => {
  assert.equal(num(192445), "192445");
  assert.equal(num(0.3, 2), "0,30");
  assert.equal(num(1840, 0, true), "+1840");
  assert.equal(num(-968), "−968");
  assert.equal(num(null), "–");
});

test("the streak agrees with its number: 1 pobjeda, 4 pobjede, 5 pobjeda, 1 poraz, 2 poraza", () => {
  assert.equal(streakLabel({kind: "win", n: 1}), "1 pobjeda zaredom");
  assert.equal(streakLabel({kind: "win", n: 4}), "4 pobjede zaredom");
  assert.equal(streakLabel({kind: "win", n: 5}), "5 pobjeda zaredom");
  assert.equal(streakLabel({kind: "loss", n: 1}), "1 poraz zaredom");
  assert.equal(streakLabel({kind: "loss", n: 2}), "2 poraza zaredom");
  assert.equal(streakLabel(null), null);
});

test("the closed sections' summaries and a record's row", () => {
  const ms = Array.from({length: 20}, (_, i) => match({date: `2026-11-${String(i + 1).padStart(2, "0")}`, hands: fourHands()}));
  const sum = sectionSummaries(teamStats(ms, A));
  assert.equal(sum.rezultati, "20 – 0 · 20 pobjeda zaredom");
  assert.equal(sum.adut, "Zovete 50 % · prođete 50 % · srušite 50 %");
  assert.equal(sum.stiglje, "0 štiglji · 0,00 po partiji · primljene 20");
  const r = recordRow({kind: "biggest", value: 1012, match: {id: 1, round_id: 2, competition: {kind: "league", id: 1, name: "Jesen"}, opponent: "Kumovi", date: "2026-03-12", score: [1124, 112]}});
  assert.deepEqual(r, {title: "Najveća pobjeda", sub: "1124 : 112 · Kumovi · 12.3.2026.", value: "+1012"});
});
