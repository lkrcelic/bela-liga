import assert from "node:assert/strict";
import {test} from "node:test";
import {
  addZvanje,
  CALLER_FIRST,
  clearPoints,
  clearZvanja,
  entryOf,
  entryPreview,
  entryToSave,
  newEntry,
  pickCaller,
  pickSide,
  stiglja,
  typeDigit,
  zvanjaCounts,
  type HandEntry,
} from "@/app/_lib/blok/entry";
import {ONE_BELA_ERROR} from "@/app/_lib/blok/rules";

// Upis igre in Bela blok (one screen): the keypad types for the picked side and gives the other the rest of 162, as
// the league's hand entry does; Štiglja needs the caller; Samo Bela takes one bela

const typed = (e: HandEntry, digits: string) => digits.split("").reduce((x, d) => typeDigit(x, Number(d)), e);

test("digits make the picked side's points and the other side gets the rest of 162", () => {
  const e = typed(newEntry(1), "92");
  assert.deepEqual(e.gamePoints, [92, 70]);
  // picking the other side starts a new number there
  assert.deepEqual(typed(pickSide(e, 2), "100").gamePoints, [62, 100]);
});

test("a number over 162 isn't taken", () => {
  assert.deepEqual(typed(newEntry(1), "163").gamePoints, [16, 146]);
});

test("X clears the points and a štiglja", () => {
  const e = clearPoints(typed(newEntry(1), "92"));
  assert.deepEqual(e.gamePoints, [0, 0]);
  assert.equal(e.fresh, true);
  const st = stiglja(pickCaller(newEntry(1), 1));
  assert.ok(!("error" in st) && st.stiglja);
  const cleared = clearPoints(st as HandEntry);
  assert.deepEqual(cleared.gamePoints, [0, 0]);
  assert.equal(cleared.stiglja, false);
  // the digits work again
  assert.deepEqual(typeDigit(cleared, 5).gamePoints, [5, 157]);
});

test("Štiglja needs the caller first, then gives the picked side 252 : 0 and stops the digits", () => {
  assert.deepEqual(stiglja(newEntry(2)), {error: CALLER_FIRST});
  const e = stiglja(pickCaller(newEntry(2), 2));
  assert.ok(!("error" in e));
  assert.deepEqual(e.gamePoints, [0, 252]);
  assert.equal(e.stiglja, true);
  assert.deepEqual(typeDigit(e, 5).gamePoints, [0, 252]);
});

test("zvanja go to the picked side with their counts; Obriši zvanja clears only that side", () => {
  let e = addZvanje(addZvanje(addZvanje(newEntry(1), 20, true), 50, true), 20, true);
  e = addZvanje(pickSide(e, 2), 100, true);
  assert.deepEqual(zvanjaCounts(e, 1), {20: 2, 50: 1});
  assert.deepEqual(zvanjaCounts(e, 2), {100: 1});
  e = clearZvanja(e);
  assert.deepEqual(e.zvanja, [[20, 50, 20], []]);
});

test("Samo Bela: a second bela in the hand isn't taken, on either side", () => {
  const e = addZvanje(pickSide(addZvanje(newEntry(1), 20, false), 2), 20, false);
  assert.deepEqual(e.zvanja, [[20], []]);
});

test("Spremi asks for the caller and the points, and keeps the league's rules", () => {
  assert.deepEqual(entryToSave(typed(newEntry(1), "92"), true), {error: CALLER_FIRST});
  assert.deepEqual(entryToSave(pickCaller(newEntry(1), 1), true), {error: "Upiši bodove igre."});
  const ok = entryToSave(pickCaller(typed(newEntry(1), "92"), 1), true);
  assert.deepEqual(ok, {hand: {gamePoints: [92, 70], zvanja: [[], []], caller: 1, stiglja: false}});
  // a saved hand opened again keeps everything, and Samo Bela still refuses two bele
  const two = entryOf({gamePoints: [92, 70], zvanja: [[20], [20]], caller: 1, stiglja: false}, 1);
  assert.deepEqual(entryToSave(two, false), {error: ONE_BELA_ERROR});
});

test("the Σ line shows the totals Spremi saves and the side that falls", () => {
  const e = pickCaller(addZvanje(typed(newEntry(1), "70"), 20, true), 1);
  assert.deepEqual(entryPreview(e), {sums: [0, 162 + 20], fell: 1});
  assert.deepEqual(entryPreview(typed(newEntry(1), "92")), {sums: [92, 70], fell: null});
});
