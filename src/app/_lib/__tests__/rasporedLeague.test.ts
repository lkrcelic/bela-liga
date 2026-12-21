// Raspored has no league tabs (asked 20.12.): it shows the one league the player is on, their team's nights there
import {describe, it} from "node:test";
import assert from "node:assert/strict";
import type {MyLeague, MySchedule} from "@/app/_interfaces/burza";
import {homeLeagueId, rasporedLeague, rasporedOwnLeagueId} from "@/app/_lib/league";
import {leagueRows} from "@/app/_lib/ui/zavrseno";

const myLeague = (league_id: number, nights: string[], active = true) => ({league_id, nights, active}) as unknown as MyLeague;
// the player's teams play in league 2 (next night 24.11.) and league 4 (next night 1.12.); league 3 is played now
const schedule: MySchedule = {today: "2026-11-17", leagues: [myLeague(2, ["2026-11-24"]), myLeague(4, ["2026-12-01"])]};
const leagues = [
  {id: 2, active: false},
  {id: 3, active: true},
  {id: 4, active: false},
];

describe("Raspored's league", () => {
  it("nothing asked or picked: the league of the player's next night, with their team", () => {
    const picked = homeLeagueId(null, leagues, rasporedOwnLeagueId(schedule, null));
    const {leagueId, mine} = rasporedLeague(schedule, null, picked);
    assert.equal(leagueId, 2);
    assert.equal(mine?.league_id, 2);
  });

  it("?league= of the player's other league opens that league with their team there", () => {
    const {leagueId, mine} = rasporedLeague(schedule, 4, 2);
    assert.equal(leagueId, 4);
    assert.equal(mine?.league_id, 4);
  });

  it("?league= of a league without the player's team (a finished league's page): that league, without a team", () => {
    assert.deepEqual(rasporedLeague(schedule, 3, 2), {leagueId: 3, mine: null});
  });

  it("a league picked in a league picker where the player has no team: that league, without a team", () => {
    const picked = homeLeagueId(3, leagues, rasporedOwnLeagueId(schedule, null));
    assert.deepEqual(rasporedLeague(schedule, null, picked), {leagueId: 3, mine: null});
  });

  it("the season over (no night ahead): still the player's own league, not the one played now", () => {
    const over: MySchedule = {today: "2026-11-17", leagues: [myLeague(2, ["2026-11-10"])]};
    const picked = homeLeagueId(null, leagues, rasporedOwnLeagueId(over, null));
    assert.equal(rasporedLeague(over, null, picked).mine?.league_id, 2);
  });

  it("a player without a team gets the league played now; undefined while the schedule loads", () => {
    const none: MySchedule = {today: "2026-11-17", leagues: []};
    assert.deepEqual(rasporedLeague(none, null, homeLeagueId(null, leagues, rasporedOwnLeagueId(none, null))), {leagueId: 3, mine: null});
    assert.equal(rasporedOwnLeagueId(null, null), undefined);
    assert.equal(rasporedOwnLeagueId(null, "Greška"), null);
  });

  it("a finished league's page opens Raspored of that league", () => {
    const rows = leagueRows({leagueId: 7, date: "2026-11-10", ended: true, teams: 4, leader: null, myTeamId: null, myOverallPlace: null, myGames: null, nightsPlayed: 3, nightsTotal: 3, nextNight: null, lastNight: "2026-11-10"});
    assert.equal(rows.find((r) => r.key === "raspored")?.href, "/raspored?league=7");
  });
});
