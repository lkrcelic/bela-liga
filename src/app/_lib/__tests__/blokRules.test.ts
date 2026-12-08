import assert from "node:assert/strict";
import {test} from "node:test";
import {
  addStats,
  blokHandError,
  type BlokHandInput,
  forSide,
  gameScore,
  gameWinner,
  handStats,
  ONE_BELA_ERROR,
  SAMO_BELA_ERROR,
  scoreHand,
  seriesTally,
  tallyAfterEach,
  ZVANJE_ERROR,
} from "@/app/_lib/blok/rules";

// Bela blok's rules of play: a hand is scored as at a league table, a partija runs to the serija's target, the serija
// counts partije won, and the win screen's Padovi and Rušenja mirror each other (REDESIGN_PLAN.md answer 20)

const hand = (h: Partial<BlokHandInput> = {}): BlokHandInput => ({gamePoints: [100, 62], zvanja: [[], []], caller: 1, stiglja: false, ...h});

test("a hand the caller wins counts each side's points and zvanja", () => {
  const h = scoreHand(hand({gamePoints: [92, 70], zvanja: [[20, 50], []]}));
  assert.deepEqual(h.totals, [162, 70]);
  assert.equal(h.pass, true);
});

test("a caller with no more than the others falls: 0 for them, 162 and every zvanje for the others (pad)", () => {
  const h = scoreHand(hand({gamePoints: [70, 92], zvanja: [[20], [50]], caller: 1}));
  assert.deepEqual(h.totals, [0, 162 + 70]);
  assert.equal(h.pass, false);
  // a tie is a fall for the calling side too
  assert.deepEqual(scoreHand(hand({gamePoints: [81, 81], caller: 2})).totals, [162, 0]);
});

test("a štiglja takes 252 and every zvanje", () => {
  const h = scoreHand(hand({gamePoints: [0, 252], zvanja: [[20], [100]], caller: 2, stiglja: true}));
  assert.deepEqual(h.totals, [0, 252 + 120]);
  assert.equal(h.pass, true);
});

test("a hand's game points must make 162 (or 252 : 0 for a štiglja), and only the five zvanja exist", () => {
  assert.equal(blokHandError(hand({gamePoints: [100, 61]}), true), "Bodovi igre moraju zajedno biti 162.");
  assert.equal(blokHandError(hand({gamePoints: [252, 1], stiglja: true}), true), "Štiglja mora biti 252 : 0.");
  assert.equal(blokHandError(hand({zvanja: [[30], []]}), true), ZVANJE_ERROR);
  assert.equal(blokHandError(hand({zvanja: [[20, 50, 100, 150, 200], [20]]}), true), null);
});

test("Samo Bela takes one bela (20) a hand and no other zvanje", () => {
  assert.equal(blokHandError(hand({zvanja: [[20], []]}), false), null);
  assert.equal(blokHandError(hand({zvanja: [[50], []]}), false), SAMO_BELA_ERROR);
  assert.equal(blokHandError(hand({zvanja: [[20], [20]]}), false), ONE_BELA_ERROR);
});

test("a partija is won once a side reaches the target with more points; level scores play on", () => {
  assert.equal(gameWinner([1001, 742], 1001), 1);
  assert.equal(gameWinner([742, 1001], 1001), 2);
  assert.equal(gameWinner([990, 600], 1001), null);
  assert.equal(gameWinner([1010, 1010], 1001), null);
  assert.equal(gameWinner([510, 400], 501), 1);
  assert.deepEqual(gameScore([scoreHand(hand()), scoreHand(hand({gamePoints: [40, 122], caller: 2}))]), [140, 184]);
});

test("one side's Rušenja are the other side's Padovi; Zvao adut counts the calls, Štiglje the whole hands", () => {
  const hands = [
    scoreHand(hand({gamePoints: [100, 62], zvanja: [[20], []], caller: 1})),
    scoreHand(hand({gamePoints: [70, 92], caller: 1})), // side 1 falls
    scoreHand(hand({gamePoints: [100, 62], caller: 2})), // side 2 falls
    scoreHand(hand({gamePoints: [120, 42], caller: 2})), // side 2 falls
    scoreHand(hand({gamePoints: [252, 0], zvanja: [[], [50]], caller: 1, stiglja: true})),
  ];
  const [a, b] = handStats(hands);
  assert.deepEqual(a, {zvanja: 20, padovi: 1, rusenja: 2, zvaoAdut: 3, stiglje: 1});
  assert.deepEqual(b, {zvanja: 50, padovi: 2, rusenja: 1, zvaoAdut: 2, stiglje: 0});
  assert.equal(a.rusenja, b.padovi);
  assert.equal(b.rusenja, a.padovi);
  assert.deepEqual(addStats([a, b], [a, b])[0], {zvanja: 40, padovi: 2, rusenja: 4, zvaoAdut: 6, stiglje: 2});
});

test("a serija counts the partije each side won and their points; an unfinished partija doesn't count yet", () => {
  const games = [
    {winner: 1 as const, score: [1001, 742] as [number, number]},
    {winner: 2 as const, score: [800, 1010] as [number, number]},
    {winner: 1 as const, score: [1100, 990] as [number, number]},
    {winner: null, score: [612, 548] as [number, number]},
  ];
  assert.deepEqual(seriesTally(games), {wins: [2, 1], points: [2901, 2742], games: 3});
  assert.deepEqual(
    tallyAfterEach(games).map((t) => t.tally),
    [
      [1, 0],
      [1, 1],
      [2, 1],
    ]
  );
});

test("a viewer on side 2 sees their own side on the left", () => {
  assert.deepEqual(forSide([3, 4], 1), [3, 4]);
  assert.deepEqual(forSide([3, 4], 2), [4, 3]);
});
