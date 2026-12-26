import assert from "node:assert/strict";
import {test} from "node:test";
import {
  addZvanje,
  CALLER_FIRST,
  clearPoints,
  clearZvanja,
  entryLocked,
  entryOf,
  entryPreview,
  entryToSave,
  newEntry,
  pickCaller,
  pickSide,
  stiglja,
  totalLabel,
  typeDigit,
  zvanjaCounts,
  zvanjaSums,
  type HandEntry,
} from "@/app/_lib/blok/entry";
import {ONE_BELA_ERROR} from "@/app/_lib/blok/rules";

// Upis igre in Bela blok (one screen): nothing but Tko je zvao works before the caller is picked; the keypad types for
// the picked side and gives the other the rest of 162, as the league's hand entry does; Samo Bela takes one bela

const typed = (e: HandEntry, digits: string) => digits.split("").reduce((x, d) => typeDigit(x, Number(d)), e);
// a new hand with the caller picked (side 1 unless said), the keypad on `active`
const called = (active: 1 | 2, caller: 1 | 2 = 1) => pickSide(pickCaller(newEntry(active), caller), active);

test("until Tko je zvao is picked, the zvanja and the keypad change nothing", () => {
  const e = newEntry(1);
  assert.equal(entryLocked(e), true);
  assert.equal(typed(e, "92"), e);
  assert.equal(addZvanje(e, 20, true), e);
  assert.equal(clearZvanja(e), e);
  assert.equal(clearPoints(e), e);
  assert.deepEqual(stiglja(e), {error: CALLER_FIRST});
  // picking the caller opens it, and the keypad moves to the calling side
  const open = pickCaller(e, 2);
  assert.equal(entryLocked(open), false);
  assert.equal(open.active, 2);
  assert.deepEqual(typed(open, "92").gamePoints, [70, 92]);
  // a saved hand opened for a correction has its caller, so it is open
  assert.equal(entryLocked(entryOf({gamePoints: [92, 70], zvanja: [[], []], caller: 2, stiglja: false}, 1)), false);
});

test("a side's box with no caller makes that side the caller and the side typed; with a caller it only switches the side (A5)", () => {
  const e = pickSide(newEntry(1), 2);
  assert.equal(e.caller, 2);
  assert.equal(e.active, 2);
  assert.equal(entryLocked(e), false);
  assert.deepEqual(typed(e, "92").gamePoints, [70, 92]);
  const back = pickSide(e, 1);
  assert.equal(back.caller, 2);
  assert.equal(back.active, 1);
  // a second Tko je zvao changes only the caller
  const re = pickCaller(back, 1);
  assert.equal(re.caller, 1);
  assert.equal(re.active, 1);
  assert.equal(pickCaller(pickSide(e, 2), 1).active, 2);
});

test("digits make the picked side's points and the other side gets the rest of 162", () => {
  const e = typed(called(1), "92");
  assert.deepEqual(e.gamePoints, [92, 70]);
  // picking the other side starts a new number there
  assert.deepEqual(typed(pickSide(e, 2), "100").gamePoints, [62, 100]);
});

test("a number over 162 isn't taken", () => {
  assert.deepEqual(typed(called(1), "163").gamePoints, [16, 146]);
});

test("X clears the points and a štiglja", () => {
  const e = clearPoints(typed(called(1), "92"));
  assert.deepEqual(e.gamePoints, [0, 0]);
  assert.equal(e.fresh, true);
  const st = stiglja(called(1));
  assert.ok(!("error" in st) && st.stiglja);
  const cleared = clearPoints(st as HandEntry);
  assert.deepEqual(cleared.gamePoints, [0, 0]);
  assert.equal(cleared.stiglja, false);
  // the digits work again
  assert.deepEqual(typeDigit(cleared, 5).gamePoints, [5, 157]);
});

test("Štiglja gives the picked side 252 : 0 and stops the digits", () => {
  const e = stiglja(called(2, 2));
  assert.ok(!("error" in e));
  assert.deepEqual(e.gamePoints, [0, 252]);
  assert.equal(e.stiglja, true);
  assert.deepEqual(typeDigit(e, 5).gamePoints, [0, 252]);
});

test("0 typed for the side that didn't call is the caller's štiglja, whichever side called", () => {
  const e = typed(called(2, 1), "0");
  assert.deepEqual(e.gamePoints, [252, 0]);
  assert.equal(e.stiglja, true);
  assert.deepEqual(entryPreview(e), {sums: [252, 0], fell: null, stiglja: 1});
  assert.deepEqual(entryToSave(e, true), {hand: {gamePoints: [252, 0], zvanja: [[], []], caller: 1, stiglja: true}});
  assert.deepEqual(typed(called(1, 2), "0").gamePoints, [0, 252]);
  // X takes it back, and a number can be typed again
  assert.deepEqual(typed(clearPoints(e), "50").gamePoints, [112, 50]);
});

test("0 typed for the caller is a pad, not a štiglja; a 0 inside a number and 162 for the caller are no štiglja", () => {
  const pad = typed(called(1), "0");
  assert.deepEqual(pad.gamePoints, [0, 162]);
  assert.equal(pad.stiglja, false);
  assert.equal(entryPreview(pad).fell, 1);
  const hundred = typed(called(2, 1), "100");
  assert.deepEqual(hundred.gamePoints, [62, 100]);
  assert.equal(hundred.stiglja, false);
  const all = typed(called(1), "162");
  assert.deepEqual(all.gamePoints, [162, 0]);
  assert.equal(all.stiglja, false);
});

test("Tko je zvao corrected after a 0: the 0 becomes the new caller's štiglja, or their pad", () => {
  // 0 typed for side 1 while it was the caller, then side 2 turns out to have called: side 2's štiglja
  const st = pickCaller(typed(called(1, 1), "0"), 2);
  assert.deepEqual([st.gamePoints, st.stiglja, st.caller], [[0, 252], true, 2]);
  // 0 typed for side 2 on side 1's call, then side 2 turns out to have called: side 2 falls
  const pad = pickCaller(typed(called(2, 1), "0"), 2);
  assert.deepEqual([pad.gamePoints, pad.stiglja, entryPreview(pad).fell], [[162, 0], false, 2]);
  // a štiglja from its own key, a typed number and a cleared 0 stay as they are
  const key = stiglja(called(1, 1));
  assert.ok(!("error" in key));
  assert.deepEqual(pickCaller(key, 2).gamePoints, [252, 0]);
  assert.deepEqual(pickCaller(typed(called(1, 1), "162"), 2).gamePoints, [162, 0]);
  assert.deepEqual(pickCaller(clearPoints(typed(called(2, 1), "0")), 2).gamePoints, [0, 0]);
});

test("each side's zvanja add up for its box's pill", () => {
  assert.deepEqual(zvanjaSums(called(1)), [0, 0]);
  const e = addZvanje(pickSide(addZvanje(addZvanje(called(1), 20, true), 50, true), 2), 100, true);
  assert.deepEqual(zvanjaSums(e), [70, 100]);
});

test("zvanja go to the picked side with their counts; Obriši zvanja clears only that side", () => {
  let e = addZvanje(addZvanje(addZvanje(called(1), 20, true), 50, true), 20, true);
  e = addZvanje(pickSide(e, 2), 100, true);
  assert.deepEqual(zvanjaCounts(e, 1), {20: 2, 50: 1});
  assert.deepEqual(zvanjaCounts(e, 2), {100: 1});
  e = clearZvanja(e);
  assert.deepEqual(e.zvanja, [[20, 50, 20], []]);
});

test("Samo Bela: a second bela in the hand isn't taken, on either side", () => {
  const e = addZvanje(pickSide(addZvanje(called(1), 20, false), 2), 20, false);
  assert.deepEqual(e.zvanja, [[20], []]);
});

test("Spremi asks for the caller and the points, and keeps the league's rules", () => {
  assert.deepEqual(entryToSave(newEntry(1), true), {error: CALLER_FIRST});
  assert.deepEqual(entryToSave(called(1), true), {error: "Upiši bodove igre."});
  const ok = entryToSave(typed(called(1), "92"), true);
  assert.deepEqual(ok, {hand: {gamePoints: [92, 70], zvanja: [[], []], caller: 1, stiglja: false}});
  // a saved hand opened again keeps everything, and Samo Bela still refuses two bele
  const two = entryOf({gamePoints: [92, 70], zvanja: [[20], [20]], caller: 1, stiglja: false}, 1);
  assert.deepEqual(entryToSave(two, false), {error: ONE_BELA_ERROR});
});

test("the Σ line shows the totals Spremi saves and the side that falls", () => {
  const e = addZvanje(typed(called(1), "70"), 20, true);
  assert.deepEqual(entryPreview(e), {sums: [0, 162 + 20], fell: 1, stiglja: null});
  assert.deepEqual(entryPreview(typed(called(1), "92")), {sums: [92, 70], fell: null, stiglja: null});
});

test("a side's box says Pad over the total of the caller who fell, Ukupno over the other's", () => {
  const p = entryPreview(addZvanje(typed(called(1), "70"), 20, true));
  assert.equal(totalLabel(p, 1), "Pad");
  assert.equal(totalLabel(p, 2), "Ukupno");
});

test("Štiglja of the caller: Štiglja over its total, Ukupno over the other's, nobody falls", () => {
  const e = stiglja(called(1));
  assert.ok(!("error" in e));
  const p = entryPreview(e);
  assert.deepEqual(p, {sums: [252, 0], fell: null, stiglja: 1});
  assert.equal(totalLabel(p, 1), "Štiglja");
  assert.equal(totalLabel(p, 2), "Ukupno");
});

test("Štiglja of the other side: Štiglja over its total, Ukupno over the caller's (štiglja is no pad, scoring.ts)", () => {
  const e = stiglja(called(2, 1));
  assert.ok(!("error" in e));
  const p = entryPreview(e);
  assert.deepEqual(p, {sums: [0, 252], fell: null, stiglja: 2});
  assert.equal(totalLabel(p, 2), "Štiglja");
  assert.equal(totalLabel(p, 1), "Ukupno");
});

test("a hand not typed yet says Ukupno on both", () => {
  const p = entryPreview(called(1));
  assert.equal(totalLabel(p, 1), "Ukupno");
  assert.equal(totalLabel(p, 2), "Ukupno");
});
