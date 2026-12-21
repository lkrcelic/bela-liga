// Guards a team's statistics (STATISTIKA_PLAN.md package 1): Rezultati from partije (O23, O24, O26, O29), the Bela
// figures only from 20 partije with hands (O16, O60), zovete / prođete / srušite with a kontra štiglja as a fall (O30–O32),
// points when calling or not, with and without zvanja (O33, O81), zvanja and štiglje (O34–O38, O82, O83), the tempo
// (O41), the records (O43, O58), the averages over every team (O17) and the difference tag (O75); on one competition
// (package 2) a league's partije and averages only, a tournament's reduced view with the Bela blok table (O27, O44, O45).
import assert from "node:assert/strict";
import {computeHandTotals} from "../bela/scoring";
import {test} from "node:test";
import {num, recordRow, scopeLine, sectionSummaries, streakLabel, teamCounterSentence, tournamentSummaries} from "../stats/statsView";
import {callerFell, diffTag, inCompetition, monthOf, remaining, StatHand, StatMatch, tournamentStats, ZvanjeType, streaks, teamRecords, teamStats, ordered, minutesOf, STATS_THRESHOLD} from "../stats/teamStats";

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

test("Zvanja and štiglje: totals, per partija, by kind, no other side's zvanja (DECISIONS 204); a kontra štiglja is counted on its own", () => {
  const ms = Array.from({length: 20}, () => match({hands: fourHands()}));
  const s = teamStats(ms, B);
  assert.deepEqual([s.zvanja!.ukupno_bodova, s.zvanja!.broj, s.zvanja!.po_partiji.value, s.zvanja!.broj_po_partiji], [1000, 20, 50, 1]);
  assert.equal(s.zvanja!.po_vrsti[50], 20);
  assert.equal("protivnika_po_partiji" in s.zvanja!, false);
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

test("Tempo: minutes from October 2026, a partija ended by the clock or under 5 minutes (written in afterwards) says nothing", () => {
  const at = (min: number) => ({start: new Date("2026-11-01T20:00:00Z"), end: new Date(new Date("2026-11-01T20:00:00Z").getTime() + min * 60_000)});
  assert.equal(minutesOf({...at(22), timeExpired: false, date: "2026-11-01"}), 22);
  assert.equal(minutesOf({...at(35), timeExpired: true, date: "2026-11-01"}), null);
  assert.equal(minutesOf({...at(22), timeExpired: false, date: "2026-09-30"}), null);
  assert.deepEqual([minutesOf({...at(4.9), timeExpired: false, date: "2026-11-01"}), minutesOf({...at(5), timeExpired: false, date: "2026-11-01"})], [null, 5]);
  const ms = Array.from({length: 20}, (_, i) => match({hands: [hand()], ...at(i % 2 ? 20 : 24)}));
  assert.deepEqual(teamStats(ms, A).tempo, {minutes: 22, all: 22});
});

test("records: the biggest and thinnest win (not by the clock), most zvanja and štiglje in a partija; no fastest partija (the user, 20.12.) and no best hand (DECISIONS 214); a tie keeps the first", () => {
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
  // a partija's time is no record: it can be written in afterwards in a few minutes
  // nor is a dijeljenje's points, though this one had a štiglja and 200 (the user, 21.12., DECISIONS 214)
  assert.deepEqual(r.map((x) => x.kind), ["biggest", "thinnest", "zvanja", "stiglje"]);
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
  // Rekordi: the biggest win and how many records, no fastest partija (DECISIONS 191); a team with none says so
  assert.equal(sum.rekordi, "Najveća pobjeda +301 · 3 rekorda");
  assert.deepEqual(teamStats(ms, A).records.map((x) => x.kind), ["biggest", "thinnest", "zvanja"]);
  assert.equal(sectionSummaries(teamStats([match({score: [700, 1001]})], A)).rekordi, "Još nema rekorda");
  const r = recordRow({kind: "biggest", value: 1012, match: {id: 1, round_id: 2, competition: {kind: "league", id: 1, name: "Jesen"}, opponent: "Kumovi", date: "2026-03-12", score: [1124, 112]}});
  assert.deepEqual(r, {title: "Najveća pobjeda", sub: "1124 : 112 · Kumovi · 12.3.2026.", value: "+1012"});
  // the most zvanja points: how many zvanja instead of the score, the points as they are (DECISIONS 214)
  const z = recordRow({kind: "zvanja", value: 520, extra: "14 zvanja", match: {id: 1, round_id: 2, competition: {kind: "league", id: 1, name: "Jesen"}, opponent: "Pikači", date: "2026-12-09", score: [1001, 640]}});
  assert.deepEqual(z, {title: "Najviše bodova zvanja u partiji", sub: "14 zvanja · Pikači · 9.12.2026.", value: "520"});
});

// ---------- one competition (package 2) ----------

test("a league's statistics count only its partije, and its averages only its teams", () => {
  const ms = [
    ...Array.from({length: 20}, () => match({competition: {kind: "league", id: 1, name: "Jesen"}, hands: [real({caller: 1, game: [100, 62]})]})),
    // league 2's hands have no caller (old rows): leaked into league 1, they would halve its average
    ...Array.from({length: 20}, () => match({competition: {kind: "league", id: 2, name: "Proljeće"}, team1: C, names: ["C", "B"], hands: [hand({caller: null})]})),
  ];
  const s = teamStats(inCompetition(ms, "league", 1), A, {kind: "league", id: 1, name: "Jesen"});
  assert.deepEqual(s.scope, {kind: "league", id: 1, name: "Jesen"});
  assert.equal(s.results.partije, 20);
  // in league 1 only A and B played: A always called and passed, so the league's average is half of the hands
  assert.deepEqual(s.adut!.zovete, {value: 100, avg: 50});
});

test("a tournament: the blue counter (DECISIONS 218), Rezultati, the Bela blok table with the tournament's average scaled to our partije, zvanja by kind, the tempo and records, of the tournament only", () => {
  const t = {kind: "tournament" as const, id: 9, name: "Petak u centru"};
  const at = (min: number) => ({start: new Date("2026-11-01T20:00:00Z"), end: new Date(new Date("2026-11-01T20:00:00Z").getTime() + min * 60_000)});
  const ms = [
    // A against B, twice (20 minutes each): A calls and passes (20), then B calls and A takes a kontra štiglja
    match({competition: t, ...at(20), hands: [real({caller: 1, game: [100, 62], zvanja: [[20], []]}), real({caller: 2, game: [252, 0], stiglja: true})]}),
    match({competition: t, ...at(20), score: [700, 1001], hands: [real({caller: 1, game: [100, 62], zvanja: [[20], []]}), real({caller: 2, game: [252, 0], stiglja: true})]}),
    // C against B, four partije of 30 minutes: C calls and falls, no zvanja, no štiglja
    ...Array.from({length: 4}, () => match({competition: t, ...at(30), team1: C, names: ["C", "B"], hands: [real({caller: 1, game: [60, 102]})]})),
    // a partija of another competition is no part of it: a bigger win, 200 in zvanja, a quicker clock
    match({competition: {kind: "league", id: 1, name: "Jesen"}, ...at(10), score: [1001, 100], hands: [real({caller: 1, game: [100, 62], zvanja: [[200], []]})]}),
  ];
  const s = tournamentStats(ms, A, {id: 9, name: "Petak u centru"}, 2);
  const by = (k: string) => s.records.find((x) => x.kind === k);
  assert.deepEqual([s.results.partije, s.results.won, s.results.lost, s.place], [2, 1, 1, 2]);
  // the blue counter of the tournament only (DECISIONS 218): 2 partije, 4 dijeljenja, the two kontra štiglje, 1001 +
  // 700 points, two zvanja shown, 40 minutes of play (an hour, rounded); not the league's partija
  assert.deepEqual(s.counter, {partije: 2, dijeljenja: 4, stiglje: 2, bodovi: 1701, broj_zvanja: 2, sati: 1});
  const row = (k: string) => s.game.find((g) => g.key === k)!;
  // ours: 40 points of zvanja, 2 calls, 0 falls, 2 rušenja (the kontra štiglje), 2 štiglje
  assert.deepEqual([row("zvanja").mi, row("zvao").mi, row("padovi").mi, row("rusenja").mi, row("stiglje").mi], [40, 2, 0, 2, 2]);
  // the tournament: 12 team-partije with hands; 40 zvanja points, 8 calls, 6 falls (B twice, C four times), 6 rušenja
  // (A twice, B four times), 2 štiglje in all → per partija × our 2
  assert.deepEqual([row("zvanja").prosjek, row("zvao").prosjek, row("padovi").prosjek, row("rusenja").prosjek, row("stiglje").prosjek], [7, 1, 1, 1, 0]);
  // the tempo against the tournament's (12 sides: 4 of 20 and 8 of 30 minutes), not the league's partija
  assert.deepEqual(s.tempo, {minutes: 20, all: 27});
  // the team's records on the tournament only
  assert.deepEqual([by("biggest")?.value, by("biggest")?.match.competition.id, by("zvanja")?.value], [301, 9, 20]);
  assert.equal(s.po_vrsti[20], 2);
  assert.equal(s.po_vrsti[200], 0);
});

test("a tournament's summaries: the place in Rezultati, the zvanja counted, the tournament's tempo; Igra needs hands; the line under the title names the competition", () => {
  const clock = {start: new Date("2026-11-01T20:00:00Z"), end: new Date("2026-11-01T20:22:00Z")};
  const base = tournamentStats([match({competition: {kind: "tournament", id: 9, name: "Kup"}, ...clock, hands: [real({caller: 1, game: [100, 62], zvanja: [[20, 50], []]})]})], A, {id: 9, name: "Kup"}, 3);
  const sum = tournamentSummaries(base);
  assert.equal(sum.rezultati, "1 – 0 · 3. mjesto · gol razlika +301");
  assert.equal(sum.zvanja, "2 zvanja");
  assert.equal(sum.tempo, "22 min po partiji · turnir 22 min");
  // the records' summary: the biggest win and how many records, no fastest partija, no best hand (DECISIONS 214)
  assert.equal(sum.rekordi, "Najveća pobjeda +301 · 3 rekorda");
  assert.equal(sum.hasHands, true);
  assert.equal(tournamentSummaries(tournamentStats([match({competition: {kind: "tournament", id: 9, name: "Kup"}})], A, {id: 9, name: "Kup"}, null)).hasHands, false);
  assert.equal(scopeLine(null, null), "ukupno, kroz sva natjecanja");
  assert.equal(scopeLine({kind: "league", id: 1, name: "Jesen 2026"}, {kind: "league"}), "Jesen 2026");
  assert.equal(scopeLine(null, {kind: "tournament"}), "na turniru");
});

test("the team's blue counter (DECISIONS 206): its leagues and tournaments, partije, dijeljenja, its štiglje, points, zvanja shown and hours; the line under the big number only overall", () => {
  const at = (min: number) => ({start: new Date("2026-11-01T20:00:00Z"), end: new Date(new Date("2026-11-01T20:00:00Z").getTime() + min * 60_000)});
  const ms = [
    // a league partija: A's štiglja and a 20 and 50; 30 minutes
    match({competition: {kind: "league", id: 1, name: "Jesen"}, score: [1001, 700], ...at(30), hands: [real({caller: 1, game: [252, 0], stiglja: true, zvanja: [[20, 50], []]}), real({caller: 2, game: [62, 100], zvanja: [[], [20]]})]}),
    // two tournaments, no hands; 60 minutes and none measured; a second partija in tournament 7 (still two tournaments)
    match({competition: {kind: "tournament", id: 7, name: "Kup"}, score: [600, 1001], ...at(60)}),
    match({competition: {kind: "tournament", id: 7, name: "Kup"}, score: [1001, 900]}),
    match({competition: {kind: "tournament", id: 8, name: "Kup 2"}, score: [1001, 400]}),
    // B's partija without A
    match({team1: B, team2: 99, names: ["B", "X"]}),
  ];
  const s = teamStats(ms, A);
  assert.deepEqual(s.counter, {leagues: 1, tournaments: 2, partije: 4, dijeljenja: 2, stiglje: 1, bodovi: 1001 + 600 + 1001 + 1001, broj_zvanja: 2, sati: 2});
  assert.equal(teamCounterSentence(s), "u 1 ligi i 2 turnira");
  assert.equal(teamCounterSentence({...s, scope: {kind: "league", id: 1, name: "Jesen"}}), null);
});
