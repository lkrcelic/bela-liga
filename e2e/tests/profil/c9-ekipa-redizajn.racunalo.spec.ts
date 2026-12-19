// C9 · the redesigned team page on the computer (STATISTIKA_PLAN.md package 0, O91, canvas Ekipa · redizajn T1, B4):
// the navy card across the page, then Igrači · Moja natjecanja · Moje partije side by side, and Bedževi as a page of
// cards. Reads only.
import {expect, test} from "../../helpers/fixtures";

test("Ekipa na računalu: kartica, pa Igrači, Moja natjecanja i Moje partije jedno do drugog", async ({as, world, healthy}) => {
  const team = world.teams.player;
  const page = await as("player");
  await page.goto(`/teams/${team.id}`);
  await expect(page.getByRole("region", {name: team.name}).getByRole("heading", {name: team.name, level: 1})).toBeVisible();
  // Igrači is the first column's card, with the player's own row
  await expect(page.getByRole("heading", {name: "Igrači", level: 2})).toBeVisible();
  await expect(page.getByRole("link", {name: / @player$/})).toBeVisible();
  await expect(page.getByRole("heading", {name: "Moja natjecanja", level: 2})).toBeVisible();
  await expect(page.getByRole("heading", {name: "Moje partije", level: 2})).toBeVisible();
  // the lists of the two columns are there at once, no page to open
  await expect(page.getByRole("searchbox", {name: "Traži natjecanje"})).toBeVisible();
  await expect(page.getByText(/^Kolo \d+ · Stol \d+$/).first()).toBeVisible();
  await healthy(page);
});

test("Bedževi na računalu: pobjednik završenog turnira vidi taj turnir kao karticu", async ({as, api, world, healthy}) => {
  const t = world.tournaments.finished;
  const results = await (await (await api("player")).get(`/api/tournaments/${t.id}/results`)).json();
  const winner = {team_id: results.standings[0].team_id as number};
  const page = await as("player");
  await page.goto(`/teams/${winner.team_id}`);
  await page.getByRole("link", {name: /^Bedževi: /}).click();
  await expect(page.getByRole("heading", {name: "Bedževi", level: 1})).toBeVisible();
  await expect(page.getByRole("link", {name: `1. mjesto, ${t.name}`})).toHaveAttribute("href", `/turniri/${t.id}`);
  await healthy(page);
});
