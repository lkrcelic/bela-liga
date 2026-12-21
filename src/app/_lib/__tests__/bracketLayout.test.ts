import assert from "node:assert/strict";
import {test} from "node:test";
import {
  activeRound,
  bracketLayout,
  centerOn,
  clampView,
  fitScale,
  fitView,
  nextSlot,
  panBy,
  pinchView,
  splitColumns,
  viewRect,
  zoomAt,
  zoomLabel,
  zoomRounds,
  wheelView,
  ZOOM_MAX,
  ZOOM_MIN,
} from "@/app/_lib/ui/bracketLayout";

// The drawn bracket (DECISIONS 182; canvas Format turnira PO3, PO4–PO4c): every match level with the two it comes from
// and the lines between them, for brackets of 4 to 128; the TV's three zoom levels; the phone's pan and pinch.

const S = {boxW: 200, boxH: 60, gapX: 40, gapY: 10, headH: 50};
const mid = (b: {y: number; h: number}) => b.y + b.h / 2;

test("a bracket of 8: the 1/4 finala evenly spaced, each later match level with its two, the lines across the gaps, the match for 3rd place under the final", () => {
  const l = bracketLayout([4, 2, 1], true, S);
  const at = (round: number, index: number) => l.boxes.find((b) => b.round === round && b.index === index && !b.third)!;
  assert.deepEqual([0, 1, 2, 3].map((i) => mid(at(0, i))), [80, 150, 220, 290]);
  assert.deepEqual([mid(at(1, 0)), mid(at(1, 1))], [115, 255]);
  assert.equal(mid(at(2, 0)), 185);
  assert.deepEqual(l.columns, [0, 240, 480]);
  assert.deepEqual([at(2, 0).x, at(2, 0).w, at(2, 0).h], [480, 200, 60]);
  // 4 + 2 lines: from a feeder's right side to the middle of the gap, down or up to the next match, into it
  assert.equal(l.lines.length, 6);
  assert.equal(l.lines[0].d, "M 200 80 H 220 V 115 H 240");
  assert.equal(l.lines[5].d, "M 440 255 H 460 V 185 H 480");
  const third = l.boxes.find((b) => b.third)!;
  assert.deepEqual([third.round, third.x, third.y], [2, 480, 155 + 60 + 20 + 50]);
  assert.equal(l.width, 680);
  assert.equal(l.height, third.y + 60);
  // without the match for 3rd place the board ends with the 1/4 finala
  const plain = bracketLayout([4, 2, 1], false, S);
  assert.equal(plain.boxes.filter((b) => b.third).length, 0);
  assert.equal(plain.height, 320);
});

test("a bracket of 128 (64 tables first): every match sits between its two, the board as tall as the first round and as wide as 7 rounds", () => {
  const counts = [64, 32, 16, 8, 4, 2, 1];
  const l = bracketLayout(counts, false, S);
  assert.equal(l.boxes.length, 127);
  for (let r = 1; r < counts.length; r++) {
    for (let i = 0; i < counts[r]; i++) {
      const me = l.boxes.find((b) => b.round === r && b.index === i)!;
      const a = l.boxes.find((b) => b.round === r - 1 && b.index === 2 * i)!;
      const b = l.boxes.find((x) => x.round === r - 1 && x.index === 2 * i + 1)!;
      assert.equal(mid(me), (mid(a) + mid(b)) / 2);
    }
  }
  assert.equal(l.lines.length, 126);
  assert.equal(l.width, 6 * 240 + 200);
  assert.equal(l.height, 50 + 64 * 70 - 10);
  // the smallest, 4: the 1/2 finala, the final and the match for 3rd place
  const four = bracketLayout([2, 1], true, S);
  assert.deepEqual(four.boxes.map((b) => [b.round, b.index, !!b.third]), [
    [0, 0, false],
    [0, 1, false],
    [1, 0, false],
    [1, 1, true],
  ]);
  assert.equal(mid(four.boxes[2]), (mid(four.boxes[0]) + mid(four.boxes[1])) / 2);
});

test("the zoom follows the round being played, else the latest out, else the first", () => {
  assert.equal(activeRound([{state: "played"}, {state: "live"}, {state: "waiting"}]), 1);
  assert.equal(activeRound([{state: "played"}, {state: "played"}, {state: "waiting"}]), 1);
  assert.equal(activeRound([{state: "waiting"}, {state: "waiting"}]), 0);
});

test("the TV's three levels: the whole bracket, the active round with one on each side (three at an end), the active round alone", () => {
  assert.deepEqual(zoomRounds(5, 0, 0), [0, 1, 2, 3, 4]);
  assert.deepEqual(zoomRounds(5, 0, 1), [0, 1, 2]);
  assert.deepEqual(zoomRounds(5, 2, 1), [1, 2, 3]);
  assert.deepEqual(zoomRounds(5, 4, 1), [2, 3, 4]);
  assert.deepEqual(zoomRounds(3, 1, 1), [0, 1, 2]);
  assert.deepEqual(zoomRounds(5, 3, 2), [3]);
  const names = ["1/16 finala", "1/8 finala", "1/4 finala", "1/2 finala", "Finale"];
  assert.equal(zoomLabel(names, [0, 1, 2, 3, 4], 0), "Cijeli kostur");
  assert.equal(zoomLabel(names, [0, 1, 2], 1), "1/16 – 1/4 finala");
  assert.equal(zoomLabel(names, [2, 3, 4], 1), "1/4 finala – Finale");
  assert.equal(zoomLabel(names, [0], 2), "1/16 finala");
  // the winners of tables 1 and 2 meet at the next round's table 1, of 3 and 4 at table 2 (the circles)
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map(nextSlot), [1, 1, 2, 2, 3, 3, 4, 4]);
  // a round alone in two columns, in the bracket's order, the first column the longer
  assert.deepEqual(splitColumns(8), [[0, 1, 2, 3], [4, 5, 6, 7]]);
  assert.deepEqual(splitColumns(5), [[0, 1, 2], [3, 4]]);
  // fitted: the more teams, the smaller the cards, never above the most
  assert.equal(fitScale({width: 2000, height: 1000}, {width: 1000, height: 1000}), 0.5);
  assert.equal(fitScale({width: 500, height: 400}, {width: 1000, height: 1000}, 1.6), 1.6);
});

const board = {width: 1000, height: 2000};
const view = {width: 400, height: 600};

test("a pinch or + zooms around its point, which stays where it is, within the smallest and largest scale", () => {
  const v = {x: -300, y: -500, k: 1};
  const z = zoomAt(v, 2, {x: 200, y: 300}, board, view);
  assert.equal(z.k, 2);
  // the board point under (200, 300) is the same before and after
  assert.deepEqual([(200 - v.x) / v.k, (300 - v.y) / v.k], [(200 - z.x) / z.k, (300 - z.y) / z.k]);
  assert.equal(zoomAt(v, 100, {x: 0, y: 0}, board, view).k, ZOOM_MAX);
  assert.equal(zoomAt(v, 0.001, {x: 0, y: 0}, board, view).k, ZOOM_MIN);
});

test("a drag moves the board until its edge reaches the middle of the view, never further: any of its points can come to the middle", () => {
  assert.deepEqual(panBy({x: 0, y: 0, k: 1}, 30, 20, board, view), {x: 30, y: 20, k: 1});
  assert.deepEqual(panBy({x: 0, y: 0, k: 1}, 500, 500, board, view), {x: 200, y: 300, k: 1});
  assert.deepEqual(panBy({x: 0, y: 0, k: 1}, -5000, -5000, board, view), {x: 200 - 1000, y: 300 - 2000, k: 1});
  // a board smaller than the view too: its corner can come to the middle, no further
  const small = clampView({x: 999, y: -999, k: 0.25}, board, view);
  assert.deepEqual([small.x, small.y], [200, 300 - 500]);
});

test("fit_screen shows the whole board; Moja ekipa puts the team's match in the middle; the frame on the small bracket is the part shown", () => {
  const fit = fitView(board, view);
  const shown = viewRect(fit, view);
  assert.ok(shown.x <= 0 && shown.y <= 0 && shown.x + shown.width >= board.width && shown.y + shown.height >= board.height);
  // in the middle of the view
  assert.equal(Math.round(fit.x * 2 + board.width * fit.k), view.width);
  // a small bracket's first match comes to the middle as well as any
  const corner = centerOn({x: 0, y: 0, w: 100, h: 40}, 1, {width: 300, height: 200}, view);
  assert.deepEqual([corner.x + 50, corner.y + 20], [200, 300]);
  const box = {x: 500, y: 900, w: 200, h: 60};
  const c = centerOn(box, 1, board, view);
  assert.deepEqual([c.x + (box.x + box.w / 2) * c.k, c.y + (box.y + box.h / 2) * c.k], [200, 300]);
  assert.deepEqual(viewRect({x: -100, y: -200, k: 2}, view), {x: 50, y: 100, width: 200, height: 300});
});

test("a pinch: fingers twice as far apart zoom in twice around their middle, closer zoom out, and the board follows the middle; the wheel down zooms out, up in, around the mouse", () => {
  const v = {x: -300, y: -500, k: 1};
  const wide = pinchView(v, [{x: 150, y: 300}, {x: 250, y: 300}], [{x: 100, y: 300}, {x: 300, y: 300}], board, view);
  assert.equal(wide.k, 2);
  // the board point under their middle (200, 300) stays under it
  assert.deepEqual([(200 - v.x) / v.k, (300 - v.y) / v.k], [(200 - wide.x) / wide.k, (300 - wide.y) / wide.k]);
  const narrow = pinchView(v, [{x: 100, y: 300}, {x: 300, y: 300}], [{x: 150, y: 300}, {x: 250, y: 300}], board, view);
  assert.equal(narrow.k, 0.5);
  // the same distance, the middle 40 down: no zoom, the board 40 down
  assert.deepEqual(pinchView(v, [{x: 150, y: 300}, {x: 250, y: 300}], [{x: 150, y: 340}, {x: 250, y: 340}], board, view), {x: -300, y: -460, k: 1});
  const down = wheelView(v, 100, {x: 200, y: 300}, board, view);
  const up = wheelView(v, -100, {x: 200, y: 300}, board, view);
  assert.ok(down.k < 1 && up.k > 1);
  assert.equal(up.k.toFixed(4), Math.exp(0.15).toFixed(4));
  assert.deepEqual([(200 - v.x) / v.k, (300 - v.y) / v.k], [(200 - up.x) / up.k, (300 - up.y) / up.k]);
});
