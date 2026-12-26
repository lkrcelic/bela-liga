import assert from "node:assert/strict";
import {test} from "node:test";
import {boardChange, type BoardState} from "@/app/_lib/blok/boardChange";

// What Bela blok's scorepad animates when it comes back from Upis igre: the totals from the old ones, the new hand's
// row, the corrected hand's row

const board = (...hands: [id: number, one: number, two: number][]): BoardState => ({
  score: hands.reduce<[number, number]>((s, h) => [s[0] + h[1], s[1] + h[2]], [0, 0]),
  hands: hands.map(([id, one, two]) => ({id, totals: [one, two]})),
});

test("a new hand: the totals count from the ones before it, and its row comes in", () => {
  assert.deepEqual(boardChange(board([7, 100, 62]), board([7, 100, 62], [9, 162, 0]), 1), {from: [100, 62], added: 9, changed: null});
  assert.deepEqual(boardChange(board(), board([0, 90, 72]), 1), {from: [0, 0], added: 0, changed: null}, "the partija's first hand");
});

test("the second team's phone counts from its own old total, which it shows on the left", () => {
  assert.deepEqual(boardChange(board([7, 100, 62]), board([7, 100, 62], [9, 162, 0]), 2)?.from, [62, 100]);
});

test("a corrected hand: the totals count from the old ones, and its row flashes", () => {
  assert.deepEqual(boardChange(board([7, 100, 62], [9, 162, 0]), board([7, 62, 100], [9, 162, 0]), 1), {from: [262, 62], added: null, changed: 7});
});

test("nothing moves on the first look, when nothing changed, or on an empty partija", () => {
  const b = board([7, 100, 62]);
  assert.equal(boardChange(undefined, b, 1), null);
  assert.equal(boardChange(b, board([7, 100, 62]), 1), null);
  assert.equal(boardChange(b, board(), 1), null);
});
