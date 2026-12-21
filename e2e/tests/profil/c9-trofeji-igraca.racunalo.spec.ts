// C9 · a player's trophies on the computer (STATISTIKA_PLAN.md package 5): in the card Trofeji kroz ekipe, Lige and
// Turniri side by side. Reads only.
import {expect, test} from "../../helpers/fixtures";

test("Trofeji igrača na računalu: u kartici Trofeji su Lige i Turniri jedno do drugog", async ({as, api, world, db, healthy}) => {
  const t = world.tournaments.finished;
  const results = await (await (await api("player")).get(`/api/tournaments/${t.id}/results`)).json();
  const winner = results.standings[0].team_id as number;
  const lined = await db.roundPlayer.findFirst({where: {team_id: winner, round: {tournamentRounds: {some: {tournament_id: t.id}}}}, select: {player_id: true}});
  const playerId = lined?.player_id ?? (await db.teamPlayer.findFirstOrThrow({where: {team_id: winner}, select: {player_id: true}})).player_id;

  const page = await as("player");
  await page.goto(`/players/${playerId}`);
  const card = page.getByRole("region", {name: "Trofeji"});
  const [lige, turniri] = [card.getByRole("group", {name: /^Lige: /}), card.getByRole("group", {name: /^Turniri: [1-9]/})];
  await expect(turniri).toBeVisible();
  const [a, b] = [(await lige.boundingBox())!, (await turniri.boundingBox())!];
  expect(Math.round(a.y)).toBe(Math.round(b.y));
  expect(a.x).toBeLessThan(b.x);
  await healthy(page);
});
