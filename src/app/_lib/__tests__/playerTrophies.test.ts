// Guards a player's trophies through their teams (STATISTIKA_PLAN.md package 5, O5, O7): a team's top three place
// counts for a player who played a Kolo of that competition for that team, by the Kolo's lineup, or by the team's
// roster of today for a Kolo without one; a player who left before the competition, or played for another team, gets
// nothing; leagues and tournaments apart; the card only with a trophy; what a row reads.
import assert from "node:assert/strict";
import {test} from "node:test";
import {hasTrophies, medalsLabel, playerTrophies, type PlacedPodium, type PlayedKolo} from "../stats/playerTrophies";

const ME = 7;
const podium = (kind: "league" | "tournament", competition_id: number, team_id: number, place: 1 | 2 | 3): PlacedPodium => ({kind, competition_id, team_id, place});
const kolo = (kind: "league" | "tournament", competition_id: number, team_id: number, lineup: number[] = []): PlayedKolo => ({kind, competition_id, team_id, lineup});

test("a trophy counts for a player in the Kolo's lineup; a Kolo without one goes by the roster of today", () => {
  const podiums = [podium("league", 1, 10, 1), podium("tournament", 2, 10, 2), podium("tournament", 3, 11, 3)];
  // league 1: ME in a lineup; tournament 2: no lineup, ME on team 10's roster; tournament 3: no lineup, ME on 11's roster
  const kolos = [kolo("league", 1, 10, [ME, 8]), kolo("tournament", 2, 10), kolo("tournament", 3, 11)];
  const t = playerTrophies(ME, podiums, kolos, new Map([[10, [ME]], [11, [ME, 9]]]));
  assert.deepEqual(t, {leagues: {gold: 1, silver: 0, bronze: 0}, tournaments: {gold: 0, silver: 1, bronze: 1}});
});

test("no trophy for a player missing from every lineup, for one off the roster when no lineup was saved, or for another team's place", () => {
  const podiums = [podium("league", 1, 10, 1), podium("league", 2, 10, 2), podium("league", 3, 12, 1)];
  // league 1: lineups without ME (ME on the roster today does not count where a lineup was saved); league 2: no lineup
  // and ME not on the roster; league 3: ME played for team 10 there, the place is team 12's
  const kolos = [kolo("league", 1, 10, [8, 9]), kolo("league", 2, 10), kolo("league", 3, 10, [ME])];
  const t = playerTrophies(ME, podiums, kolos, new Map([[10, [8]], [12, [ME]]]));
  // put on team 10's roster, ME would get league 2's silver (its Kolos have no lineup)
  assert.equal(hasTrophies(playerTrophies(ME, podiums, kolos, new Map([[10, [ME]], [12, []]]))), true);
  assert.deepEqual(t, {leagues: {gold: 0, silver: 0, bronze: 0}, tournaments: {gold: 0, silver: 0, bronze: 0}});
  assert.equal(hasTrophies(t), false);
});

test("one Kolo is enough, more Kolos still one trophy, and a Kolo of another competition is not", () => {
  const podiums = [podium("tournament", 5, 10, 1)];
  assert.equal(playerTrophies(ME, podiums, [kolo("tournament", 5, 10, [ME]), kolo("tournament", 5, 10, [ME]), kolo("tournament", 5, 10)], new Map([[10, [ME]]])).tournaments.gold, 1);
  assert.equal(playerTrophies(ME, podiums, [kolo("tournament", 5, 10, [8]), kolo("tournament", 5, 10, [ME])], new Map()).tournaments.gold, 1);
  assert.equal(playerTrophies(ME, podiums, [kolo("tournament", 6, 10, [ME]), kolo("league", 5, 10, [ME])], new Map()).tournaments.gold, 0);
});

test("what a row reads: each medal with its count", () => {
  assert.equal(medalsLabel("Lige", {gold: 2, silver: 1, bronze: 0}), "Lige: 2 zlata, 1 srebro, 0 bronci");
  assert.equal(medalsLabel("Turniri", {gold: 5, silver: 3, bronze: 1}), "Turniri: 5 zlata, 3 srebra, 1 bronca");
});
