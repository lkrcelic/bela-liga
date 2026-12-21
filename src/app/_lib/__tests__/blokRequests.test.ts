import assert from "node:assert/strict";
import {test} from "node:test";
import {parseDealing, parseHandAdd, parseNewSeries, parseSaying, parseSettings} from "@/app/_interfaces/blok";

// What Bela blok's routes take from a phone: a saying of 1–80 characters, a target of 501, 701 or 1001, a hand with
// two sides' points; anything else is refused before it reaches the rules

test("an izreka has 1 to 80 characters, without the spaces around it", () => {
  assert.equal(parseSaying({text: "x".repeat(80), suit: "HERC", showUsername: true}).text.length, 80);
  assert.equal(parseSaying({text: "  Tko zove, nosi.  ", suit: "PIK", showUsername: false}).text, "Tko zove, nosi.");
  assert.throws(() => parseSaying({text: "x".repeat(81), suit: "HERC", showUsername: true}), /najviše 80 znakova/);
  assert.throws(() => parseSaying({text: "   ", suit: "HERC", showUsername: true}), /Upiši izreku/);
  assert.throws(() => parseSaying({text: "Bela", suit: "SRCE", showUsername: true}));
});

test("a serija is played to 501, 701 or 1001", () => {
  // (Tko miješa: the serija's direction of the deal comes with its settings, udesno when the request has none)
  assert.deepEqual(parseSettings({target: 701, declarations: false}), {target: 701, declarations: false, dealDir: 1});
  assert.throws(() => parseSettings({target: 900, declarations: true}), /501, 701 ili 1001/);
});

test("a serija is dealt udesno or ulijevo, and Tko miješa picks one of the four seats", () => {
  assert.deepEqual(parseSettings({target: 1001, declarations: true, dealDir: -1}), {target: 1001, declarations: true, dealDir: -1});
  assert.throws(() => parseSettings({target: 1001, declarations: true, dealDir: 2}));
  assert.deepEqual(parseDealing({dealer: 3, dealDir: 1}), {dealer: 3, dealDir: 1});
  assert.throws(() => parseDealing({dealer: 4, dealDir: 1}));
  assert.throws(() => parseDealing({dealer: 0}));
  // a new team serija too: udesno when the request has none
  const series = {team1Id: 1, team2Id: 2, target: 701, declarations: true, players: [[1, 2], [3, 4]]};
  assert.equal(parseNewSeries(series).dealDir, 1);
  assert.equal(parseNewSeries({...series, dealDir: -1}).dealDir, -1);
  assert.throws(() => parseNewSeries({...series, dealDir: 0}));
});

test("a hand has both sides' points and zvanja and who called; expectedHands may be left out by the player's answer", () => {
  const hand = {gamePoints: [100, 62], zvanja: [[20], []], caller: 1, stiglja: false};
  assert.deepEqual(parseHandAdd({hand, expectedHands: 3}), {hand, expectedHands: 3});
  assert.deepEqual(parseHandAdd({hand, expectedHands: null}).expectedHands, null);
  assert.throws(() => parseHandAdd({hand: {...hand, caller: 3}, expectedHands: 0}));
  assert.throws(() => parseHandAdd({hand: {...hand, gamePoints: [100]}, expectedHands: 0}));
});
