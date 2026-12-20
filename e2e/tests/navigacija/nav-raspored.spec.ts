// Raspored has no league tabs (asked 20.12.): it shows the one league the player is on. A player whose team plays in two
// leagues used to get a tab per league; now ?league= (a league's card or its Završeno page) picks the league, with the
// team's nights there, and a league without the player's team shows its own nights, without a team.
import {expect, test} from "../../helpers/fixtures";
import {ONBOARDED} from "../../helpers/db";

test("Raspored ekipe u dvije lige: bez pilova lige, ?league= otvara tu ligu s ekipom, a liga bez ekipe samo ligu", async ({as, db, healthy}) => {
  // an active team of two in two leagues, with an onboarded player, and a league it doesn't play in
  const teams = await db.team.findMany({
    where: {team_id: {not: 0}, leagueTeams: {some: {active: true}}},
    orderBy: {team_name: "asc"},
    select: {team_name: true, leagueTeams: {where: {active: true}, select: {league: {select: {league_id: true, league_name: true}}}}, teamPlayers: {select: {player: {select: {username: true}}}}},
  });
  const onboarded = new Set((await db.player.findMany({where: ONBOARDED, select: {username: true}})).map((p) => p.username));
  const team = teams.find((t) => t.leagueTeams.length === 2 && t.teamPlayers.some((tp) => onboarded.has(tp.player.username)));
  if (!team) throw new Error("no active team in two leagues with an onboarded player");
  const [a, b] = team.leagueTeams.map((lt) => lt.league);
  // the player's other teams' leagues are theirs too; the league without the team is one none of their teams plays in
  const username = team.teamPlayers.find((tp) => onboarded.has(tp.player.username))!.player.username;
  const theirs = await db.leagueTeam.findMany({where: {team: {teamPlayers: {some: {player: {username}}}}}, select: {league_id: true}});
  const other = await db.league.findFirst({where: {league_id: {notIn: theirs.map((l) => l.league_id)}}, select: {league_id: true, league_name: true}});
  if (!other) throw new Error("no league without the player's teams");

  const page = await as(username);
  for (const league of [a, b]) {
    await page.goto(`/raspored?league=${league.league_id}`);
    await expect(page.getByText(`${league.league_name} · ${team.team_name}`, {exact: true})).toBeVisible();
    await expect(page.getByRole("tablist")).toHaveCount(0);
    await healthy(page);
  }

  await page.goto(`/raspored?league=${other.league_id}`);
  // the eyebrow is the league's name alone: no team there, and not the player's own league
  await expect(page.getByText(other.league_name, {exact: true})).toBeVisible();
  await expect(page.getByText(` · ${team.team_name}`)).toHaveCount(0);
  await expect(page.getByRole("tablist")).toHaveCount(0);
  await healthy(page);
});
