// Guards a team's achievements (STATISTIKA_PLAN.md package 6, DECISIONS 195): what earns each, that something done in
// a partija counts every time (×N) and a milestone once, streaks reaching 5 and 10, the first time, the rarest first.
import assert from "node:assert/strict";
import {test} from "node:test";
import {computeHandTotals} from "../bela/scoring";
import {ACHIEVEMENTS, achievementBoard, teamAchievements, timesLabel} from "../stats/achievements";
import type {StatHand, StatMatch, ZvanjeType} from "../stats/teamStats";

const A = 1,
  B = 2;
let id = 1;
function real(h: {caller: 1 | 2; game: [number, number]; zvanja?: [ZvanjeType[], ZvanjeType[]]; stiglja?: boolean}): StatHand {
  const zvanja = h.zvanja ?? [[], []];
  const ann: [number, number] = [zvanja[0].reduce((x, y) => x + y, 0), zvanja[1].reduce((x, y) => x + y, 0)];
  const t = computeHandTotals({gamePoints1: h.game[0], gamePoints2: h.game[1], announcementPoints1: ann[0], announcementPoints2: ann[1], trumpCaller: h.caller, completeVictory: h.stiglja ?? false});
  return {caller: h.caller, pass: t.pass, stiglja: h.stiglja ?? false, game: h.game, ann, total: [t.totalPoints1, t.totalPoints2], zvanja};
}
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
const keys = (ms: StatMatch[], team = A) => Object.fromEntries(teamAchievements(ms, team).map((a) => [a.key, a.count]));

test("in a partija: a kontra štiglja each time, a win with none of our zvanja, a win with none of theirs, two štiglje, the other side under 300, a 200", () => {
  const ms = [
    // B calls twice, A takes every trick both times (two kontra štiglje, so two štiglje); A shows no zvanje, B none either
    match({date: "2026-11-01", score: [1001, 250], hands: [real({caller: 2, game: [252, 0], stiglja: true}), real({caller: 2, game: [252, 0], stiglja: true})]}),
    // A wins with a 200; B shows a 20
    match({date: "2026-11-02", hands: [real({caller: 1, game: [100, 62], zvanja: [[200], [20]]})]}),
    // A loses: nothing for a win, but its 200 still counts
    match({date: "2026-11-03", score: [600, 1001], hands: [real({caller: 1, game: [100, 62], zvanja: [[200], []]})]}),
  ];
  assert.deepEqual(keys(ms), {kontra: 2, bez_rijeci: 1, pregazili: 1, zid: 1, dvostruka: 1, dvjesto: 2});
  // B won the third without a zvanje of its own (A's 200 is A's): Bez riječi; its 20 came in a partija it lost
  assert.deepEqual(keys(ms, B), {bez_rijeci: 1});
});

test("what is not one: our own štiglja on our call isn't Kontra, the other side's štiglja is never ours, two štiglje in a lost partija or one each, 300 isn't under 300", () => {
  const ms = [
    // A calls and takes every trick (a štiglja, not a kontra), both show a 20; A wins, B at exactly 300
    match({date: "2026-11-01", score: [1001, 300], hands: [real({caller: 1, game: [252, 0], stiglja: true}), real({caller: 1, game: [100, 62], zvanja: [[20], [20]]})]}),
    // A calls, B takes every trick twice; A loses (B's two štiglje, not A's); A shows a 50
    match({date: "2026-11-02", score: [400, 1001], hands: [real({caller: 1, game: [0, 252], stiglja: true, zvanja: [[50], []]}), real({caller: 1, game: [0, 252], stiglja: true})]}),
    // A takes every trick twice on its own call but loses the partija; both show a 20
    match({date: "2026-11-03", score: [600, 1001], hands: [real({caller: 1, game: [252, 0], stiglja: true, zvanja: [[20], [20]]}), real({caller: 1, game: [252, 0], stiglja: true})]}),
    // A wins with one štiglja of its own and one of B's (on B's call): one štiglja, not two
    match({date: "2026-11-04", score: [1001, 500], hands: [real({caller: 1, game: [252, 0], stiglja: true, zvanja: [[20], [20]]}), real({caller: 2, game: [0, 252], stiglja: true})]}),
  ];
  assert.deepEqual(keys(ms), {});
  // B: two kontra štiglje (A called), a win with both; A's 50 means no Zid, and B has no zvanje of its own: Bez riječi
  assert.deepEqual(keys(ms, B), {kontra: 2, bez_rijeci: 1, dvostruka: 1});
});

test("a win under 300 counts without hands too; nothing that needs hands comes from a partija without them", () => {
  // score only: A wins 1001 : 299 and 1001 : 700, no hands written in
  const ms = [match({date: "2026-11-01", score: [1001, 299]}), match({date: "2026-11-02"})];
  assert.deepEqual(keys(ms), {pregazili: 1});
});

test("a streak counts each time it reaches 5 and 10, a partija with no winner leaves it; milestones once at 100", () => {
  const win = (date: string) => match({date});
  const loss = (date: string) => match({date, score: [700, 1001]});
  const day = (i: number) => `2026-${String(Math.floor(i / 28) + 1).padStart(2, "0")}-${String((i % 28) + 1).padStart(2, "0")}`;
  const draw = (date: string) => match({date, score: [1001, 1001]});
  // 5 wins and a 1001 : 1001 right after the fifth, 5 more wins and another draw right after the tenth, a win (11 in
  // the run), a loss, 5 wins, then losses up to 100 partije; no hands anywhere
  const ms: StatMatch[] = [];
  const push = (f: (d: string) => StatMatch, n = 1) => {
    for (let i = 0; i < n; i++) ms.push(f(day(ms.length)));
  };
  push(win, 5);
  push(draw);
  push(win, 5);
  push(draw);
  push(win);
  push(loss);
  push(win, 5);
  while (ms.length < 100) push(loss);
  const a = teamAchievements(ms, A);
  const by = (k: string) => a.find((x) => x.key === k);
  // the first run reaches 5 and 10 once each (the draws neither break it nor reach 5 or 10 again); the second run
  // reaches 5 again; 100 partije once; nothing that needs hands
  assert.deepEqual(keys(ms), {niz5: 2, niz10: 1, p100: 1});
  assert.equal(by("p100")!.first.date, day(99));
  assert.equal(by("niz10")!.first.date, day(10));
  assert.equal(by("niz5")!.first.date, day(4));
});

test("every achievement in the order of DECISIONS 195, rarest first, with its tier's colour (DECISIONS 210)", () => {
  assert.deepEqual(
    ACHIEVEMENTS.map((a) => [a.key, a.tier]),
    [
      ["kontra", "gold"],
      ["bez_rijeci", "gold"],
      ["p1000", "gold"],
      ["niz10", "gold"],
      ["p500", "silver"],
      ["pregazili", "silver"],
      ["zid", "silver"],
      ["dvostruka", "silver"],
      ["dvjesto", "bronze"],
      ["niz5", "bronze"],
      ["p100", "bronze"],
    ]
  );
});

test("the rarest first, the first time, and what the screen says", () => {
  const ms = [
    match({date: "2026-11-05", score: [1001, 200], hands: [real({caller: 2, game: [252, 0], stiglja: true})]}),
    match({date: "2026-11-09", score: [1001, 200], hands: [real({caller: 2, game: [252, 0], stiglja: true})]}),
  ];
  const a = teamAchievements(ms, A);
  assert.deepEqual(a.map((x) => x.key), ["kontra", "bez_rijeci", "pregazili", "zid"]);
  assert.ok(a.every((x, i) => i === 0 || a[i - 1].rank > x.rank));
  assert.deepEqual([a[0].count, a[0].first.date], [2, "2026-11-05"]);
  assert.deepEqual([timesLabel(1), timesLabel(3)], ["", "×3"]);
  // Bedževi's grid (option C, DECISIONS 210): all 11 in this order, the earned ones with the team's earning, the rest
  // null; 4 of 11
  const board = achievementBoard(a);
  assert.deepEqual(board.tiles.map((t) => t.key), ACHIEVEMENTS.map((x) => x.key));
  assert.deepEqual(board.tiles.filter((t) => t.earned).map((t) => [t.key, t.earned!.count]), [["kontra", 2], ["bez_rijeci", 2], ["pregazili", 2], ["zid", 2]]);
  assert.deepEqual([board.earned, board.total], [4, 11]);
  assert.deepEqual([achievementBoard([]).earned, achievementBoard([]).tiles.every((t) => t.earned === null)], [0, true]);
});
