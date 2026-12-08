// A team's name in Upis igre goes through three steps: one line at full size, one line a bit smaller, two lines tiny
// (then "…").
import assert from "node:assert/strict";
import {test} from "node:test";
import {fitLines} from "@/app/_lib/ui/fitText";

// a name of `width` px at full size in a box `box` px wide: on n lines it fits when it needs no more than n widths
// (words not counted, enough for the rule)
const name = (width: number, box: number) => (scale: number, lines: 1 | 2) => width * scale <= box * lines;

test("step 1: a name that fits on one line keeps its full size", () => {
  assert.deepEqual(fitLines(name(120, 140)), {scale: 1, lines: 1});
  assert.deepEqual(fitLines(name(140, 140)), {scale: 1, lines: 1});
});

test("step 2: a bit too long for one line, it stays on one line a bit smaller", () => {
  assert.deepEqual(fitLines(name(160, 140)), {scale: 0.85, lines: 1});
});

test("step 3: too long for that, it goes to two lines in a tiny font", () => {
  assert.deepEqual(fitLines(name(200, 140)), {scale: 0.72, lines: 2});
  assert.deepEqual(fitLines(name(380, 140)), {scale: 0.72, lines: 2});
});

test("longer than two tiny lines, it stays at step 3 (the second line ends in …)", () => {
  assert.deepEqual(fitLines(name(900, 140)), {scale: 0.72, lines: 2});
});
