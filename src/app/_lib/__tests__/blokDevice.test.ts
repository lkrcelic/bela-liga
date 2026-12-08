import assert from "node:assert/strict";
import {test} from "node:test";
import {
  addHand,
  deviceGameView,
  deviceResultView,
  deviceSummary,
  editHand,
  finishGame,
  GAME_NOT_OVER,
  GAME_OVER,
  newMiVi,
  nextGame,
  openGame,
  parseDeviceMiVi,
  restartGame,
} from "@/app/_lib/blok/device";
import type {BlokHandInput} from "@/app/_lib/blok/rules";

// A guest's Mi · Vi on the phone (answer 8): hands follow the league's rules, a partija ends at the target with
// Završi partiju, Restart starts the partija again from 0 : 0, and a copy read back from the phone is checked again

const T0 = new Date("2026-11-30T18:00:00Z");
const win: BlokHandInput = {gamePoints: [162, 0], zvanja: [[100], []], caller: 1, stiglja: false};

function playTo501() {
  let s = newMiVi(501, true, T0);
  for (let i = 0; i < 2; i++) s = addHand(s, win, T0);
  return s;
}

test("hands add up and the partija can be finished once a side reaches the target", () => {
  const s = playTo501();
  assert.deepEqual(deviceSummary(s).open?.score, [524, 0]);
  assert.throws(() => addHand(s, win), new RegExp(GAME_OVER));
  const done = finishGame(s, T0);
  assert.equal(openGame(done), null);
  assert.deepEqual(deviceSummary(done).wins, [1, 0]);
  assert.deepEqual(deviceSummary(done).points, [524, 0]);
});

test("Završi partiju refuses a partija nobody has won yet", () => {
  assert.throws(() => finishGame(addHand(newMiVi(1001, true, T0), win)), new RegExp(GAME_NOT_OVER));
});

test("a hand is corrected in place, and a wrong hand is refused", () => {
  const s = editHand(playTo501(), 1, {gamePoints: [62, 100], zvanja: [[], []], caller: 2, stiglja: false});
  assert.deepEqual(deviceSummary(s).open?.score, [262 + 62, 100]);
  assert.throws(() => addHand(s, {...win, gamePoints: [100, 61]}), /162/);
});

test("Restart starts the partija again from 0 : 0 and keeps the serija's tally", () => {
  let s = nextGame(finishGame(playTo501(), T0), T0);
  s = addHand(s, win);
  s = restartGame(s);
  assert.equal(openGame(s)?.hands.length, 0);
  assert.deepEqual(deviceSummary(s).wins, [1, 0]);
  // an empty partija isn't an unfinished one on Blok's home
  assert.equal(deviceSummary(s).open, null);
});

test("a copy read back from the phone is checked again; a broken one is dropped", () => {
  const s = finishGame(playTo501(), T0);
  assert.deepEqual(parseDeviceMiVi(JSON.parse(JSON.stringify(s))), s);
  assert.equal(parseDeviceMiVi({...s, target: 900}), null);
  const forged = {...s, games: [{...s.games[0], hands: [{...win, gamePoints: [200, 0]}]}]};
  assert.equal(parseDeviceMiVi(forged), null);
  // a partija claimed finished that nobody won
  const early = {...s, games: [{...s.games[0], hands: [win]}]};
  assert.equal(parseDeviceMiVi(early), null);
  assert.equal(parseDeviceMiVi("x"), null);
});

test("a guest's scorepad shows the open partija, the serija's tally and the finished partije's stats, and no public link", () => {
  const lose: BlokHandInput = {gamePoints: [0, 162], zvanja: [[], [50]], caller: 2, stiglja: false};
  const s = addHand(nextGame(finishGame(playTo501(), T0), T0), lose, T0);
  const v = deviceGameView(s);
  assert.deepEqual(v.score, [0, 212]);
  assert.equal(v.winner, null);
  assert.deepEqual(v.hands.map((h) => h.id), [0]);
  assert.deepEqual(v.series.tally, [1, 0]);
  // Ukupno: only the finished partija (two hands of 100 in zvanja for Mi), not the open one's 50
  assert.deepEqual([v.series.stats[0].zvanja, v.series.stats[1].zvanja], [200, 0]);
  assert.deepEqual([v.stats[0].zvanja, v.stats[1].zvanja], [0, 50]);
  // a guest's Mi · Vi has no copy on the server: Podijeli offers no Poveznica
  assert.equal(v.publicId, null);
  assert.equal(v.series.publicId, null);
  assert.deepEqual(v.series.sides.map((x) => x.name), ["Mi", "Vi"]);
});

test("Blok's row opens a guest's last finished partija as its win screen, also after Nova partija started the next", () => {
  const lose: BlokHandInput = {gamePoints: [0, 162], zvanja: [[], [50]], caller: 2, stiglja: false};
  // nothing finished yet: no win screen
  assert.equal(deviceResultView(playTo501()), null);
  const finished = finishGame(playTo501(), T0);
  // the next partija started and played a little: the win screen is still the finished one's
  const s = addHand(nextGame(finished, T0), lose, T0);
  const v = deviceResultView(s)!;
  assert.equal(v.winner, 1);
  assert.deepEqual(v.score, [524, 0]);
  assert.equal(v.finishedAt, T0.toISOString());
  assert.deepEqual(v.hands.map((h) => h.totals), [
    [262, 0],
    [262, 0],
  ]);
  assert.deepEqual([v.stats[0].zvanja, v.stats[1].zvanja], [200, 0]);
  assert.deepEqual(v.series.tally, [1, 0]);
  assert.deepEqual(v.series.points, [524, 0]);
  // right after Završi partiju it is the same as the scorepad's own win screen
  assert.deepEqual(deviceResultView(finished), deviceGameView(finished));
});
