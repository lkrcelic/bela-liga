// Guards a player's trophies through their teams (STATISTIKA_PLAN.md package 5, O5, O7): a team's top three place
// counts for a player who played a Kolo of that competition for that team, by the Kolo's lineup, or by the team's
// roster of today for a Kolo without one, but only from the day the player joined (their account's, the user,
// 20.12.); a player who left before the competition, or played for another team, gets nothing; leagues and tournaments
// apart; what a row reads.
import assert from "node:assert/strict";
import {test} from "node:test";
import {hasTrophies, joinedNight, medalsLabel, playerTrophies, type PlacedPodium, type PlayedKolo} from "../stats/playerTrophies";

const ME = 7;
const podium = (kind: "league" | "tournament", competition_id: number, team_id: number, place: 1 | 2 | 3): PlacedPodium => ({kind, competition_id, team_id, place});
const kolo = (kind: "league" | "tournament", competition_id: number, team_id: number, lineup: number[] = [], date = "2026-11-01"): PlayedKolo => ({kind, competition_id, team_id, date, lineup});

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

test("by the roster only from the day the player joined: an older Kolo without a lineup doesn't count, one in a lineup does", () => {
  const podiums = [podium("league", 1, 10, 1), podium("league", 2, 10, 2), podium("tournament", 3, 10, 3)];
  const kolos = [
    // league 1: before the player joined, no lineup (the roster of today has ME, but ME wasn't there yet)
    kolo("league", 1, 10, [], "2026-03-01"),
    // league 2: the day ME joined, no lineup: counts
    kolo("league", 2, 10, [], "2026-05-10"),
    // tournament 3: before ME joined, but a saved lineup with ME says ME played
    kolo("tournament", 3, 10, [ME], "2026-01-15"),
  ];
  const t = playerTrophies(ME, podiums, kolos, new Map([[10, [ME]]]), "2026-05-10");
  assert.deepEqual(t, {leagues: {gold: 0, silver: 1, bronze: 0}, tournaments: {gold: 0, silver: 0, bronze: 1}});
  // with no date known every Kolo counts by the roster; a Kolo with no date (the oldest) counts by the roster too
  assert.equal(playerTrophies(ME, podiums, kolos, new Map([[10, [ME]]]), null).leagues.gold, 1);
  assert.equal(playerTrophies(ME, [podium("league", 9, 10, 1)], [kolo("league", 9, 10, [], "")], new Map([[10, [ME]]]), "2026-05-10").leagues.gold, 1);
});

test("the joining night: an account made after midnight, before 08:00, belongs to the night before", () => {
  // 01:30 in Zagreb on 2.11. (00:30 UTC) is still the night of 1.11.; 09:00 (08:00 UTC) is the 2.11.
  assert.equal(joinedNight(new Date("2026-11-02T00:30:00Z")), "2026-11-01");
  assert.equal(joinedNight(new Date("2026-11-02T08:00:00Z")), "2026-11-02");
  // so the night's Kolo without a lineup counts for a player whose account was made in that night
  const t = playerTrophies(ME, [podium("league", 1, 10, 1)], [kolo("league", 1, 10, [], "2026-11-01")], new Map([[10, [ME]]]), joinedNight(new Date("2026-11-02T00:30:00Z")));
  assert.equal(t.leagues.gold, 1);
});

test("what a row reads: each medal with its count", () => {
  assert.equal(medalsLabel("Lige", {gold: 2, silver: 1, bronze: 0}), "Lige: 2 zlata, 1 srebro, 0 bronci");
  assert.equal(medalsLabel("Turniri", {gold: 5, silver: 3, bronze: 1}), "Turniri: 5 zlata, 3 srebra, 1 bronca");
});
