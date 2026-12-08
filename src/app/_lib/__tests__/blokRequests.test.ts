import assert from "node:assert/strict";
import {test} from "node:test";
import {parseHandAdd, parseSaying, parseSettings} from "@/app/_interfaces/blok";

// What Bela blok's routes take from a phone: a saying of 1–120 characters, a target of 501, 701 or 1001, a hand with
// two sides' points; anything else is refused before it reaches the rules

test("an izreka has 1 to 120 characters, without the spaces around it", () => {
  assert.equal(parseSaying({text: "x".repeat(120), suit: "HERC", showUsername: true}).text.length, 120);
  assert.equal(parseSaying({text: "  Tko zove, nosi.  ", suit: "PIK", showUsername: false}).text, "Tko zove, nosi.");
  assert.throws(() => parseSaying({text: "x".repeat(121), suit: "HERC", showUsername: true}), /najviše 120 znakova/);
  assert.throws(() => parseSaying({text: "   ", suit: "HERC", showUsername: true}), /Upiši izreku/);
  assert.throws(() => parseSaying({text: "Bela", suit: "SRCE", showUsername: true}));
});

test("a serija is played to 501, 701 or 1001", () => {
  assert.deepEqual(parseSettings({target: 701, declarations: false}), {target: 701, declarations: false});
  assert.throws(() => parseSettings({target: 900, declarations: true}), /501, 701 ili 1001/);
});

test("a hand has both sides' points and zvanja and who called; expectedHands may be left out by the player's answer", () => {
  const hand = {gamePoints: [100, 62], zvanja: [[20], []], caller: 1, stiglja: false};
  assert.deepEqual(parseHandAdd({hand, expectedHands: 3}), {hand, expectedHands: 3});
  assert.deepEqual(parseHandAdd({hand, expectedHands: null}).expectedHands, null);
  assert.throws(() => parseHandAdd({hand: {...hand, caller: 3}, expectedHands: 0}));
  assert.throws(() => parseHandAdd({hand: {...hand, gamePoints: [100]}, expectedHands: 0}));
});
