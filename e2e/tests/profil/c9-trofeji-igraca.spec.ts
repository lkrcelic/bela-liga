// C9 · a player's trophies through their teams (STATISTIKA_PLAN.md package 5, O5, O7): on a player's page the card
// Trofeji kroz ekipe shows Lige and Turniri with gold, silver and bronze; a team's place counts for a player who played
// a Kolo of that competition for it (the lineup, else the roster of today). A player with no trophy has no card. Reads only.
import {expect, test} from "../../helpers/fixtures";

test("Trofeji igrača: igrač pobjedničke ekipe završenog turnira ima zlato među turnirima; igrač bez ekipe nema karticu", async ({as, api, world, db, healthy}) => {
  const t = world.tournaments.finished;
  const results = await (await (await api("player")).get(`/api/tournaments/${t.id}/results`)).json();
  const winner = results.standings[0].team_id as number;
  // a player who played the tournament for the winner: in a saved lineup, else on the roster of today
  const lined = await db.roundPlayer.findFirst({where: {team_id: winner, round: {tournamentRounds: {some: {tournament_id: t.id}}}}, select: {player_id: true}});
  const playerId = lined?.player_id ?? (await db.teamPlayer.findFirstOrThrow({where: {team_id: winner}, select: {player_id: true}})).player_id;

  const page = await as("player");
  await page.goto(`/players/${playerId}`);
  const card = page.getByRole("region", {name: "Trofeji"});
  await expect(card.getByRole("heading", {name: "Trofeji kroz ekipe"})).toBeVisible();
  await expect(card.getByRole("group", {name: /^Lige: \d+ zlat\w*, \d+ sreb\w*, \d+ bronc\w*$/})).toBeVisible();
  await expect(card.getByRole("group", {name: /^Turniri: [1-9]\d* zlat\w*, \d+ sreb\w*, \d+ bronc\w*$/})).toBeVisible();
  await healthy(page);

  // a player in no team has no trophy, so no card
  await page.goto(`/players/${world.accounts.noTeam.id}`);
  await expect(page.getByText("Osobni podaci", {exact: true})).toBeVisible();
  await expect(page.getByRole("region", {name: "Trofeji"})).toHaveCount(0);
});
