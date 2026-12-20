// C3 · Playoff s repasažom over the whole screen (DECISIONS 194; canvas Format turnira PR3): 8 teams of the test's own,
// Repasaž do finala, every game 1. Kolo 1 played through the routes (the stronger team winning), three of its four
// losers paid, Kolo 2 out. Preko cijelog ekrana: the board's columns are the Kolos, the main bracket on top, Repasaž
// below, Veliko finale to the right; + shows the Kolo being played with one on each side, then that Kolo alone, both
// its rounds.
import type {Page} from "@playwright/test";
import {expect, pickTeams, publishNextKolo, test} from "../../helpers/c3";
import {publishKolo, setRepechage} from "../../helpers/repasaz";
import {knockoutCup, playByStrength} from "../../helpers/turnir";

const openScreen = async (page: Page, id: number, kolo: number) => {
  await page.goto(`/turniri/${id}/upravljanje?view=kola&kolo=${kolo}`);
  await page.getByRole("button", {name: "Preko cijelog ekrana"}).click();
  return page.getByRole("dialog");
};

test("Playoff s repasažom preko cijelog ekrana: kolo po stupcu, Repasaž ispod glavnog kostura, Veliko finale desno, zum po kolima", async ({as, admin: a, db, tournaments, healthy}) => {
  test.setTimeout(180_000);
  const teams = await pickTeams(db, 8);
  const strength = teams.map((x) => x.id);
  const play = playByStrength(a, strength);
  const t = await knockoutCup(tournaments.make, a, db, teams, "C3 · Repasaž na ekranu", {until: 0, extraLife: true});
  const {tables: quarter} = await publishNextKolo(a, db, t.id);
  for (const r of quarter) await play(r);
  const losers = quarter.map((r) => (strength.indexOf(r.team1_id) < strength.indexOf(r.team2_id) ? r.team2_id : r.team1_id)).sort((x, y) => strength.indexOf(x) - strength.indexOf(y));
  for (const id of losers.slice(0, 3)) await setRepechage(a, t.id, id, true);
  await publishKolo(a, t.id, 2);

  const page = await as("admin");
  const screen = await openScreen(page, t.id, 2);
  const zoom = screen.getByRole("group", {name: "Zum kostura"});
  await expect(zoom).toContainText("Cijeli kostur");
  // the whole board: every round of both brackets, Veliko finale and Revanš
  for (const name of ["1/4 finala", "1/2 finala", "Finale glavnog", "Repasaž 1", "Repasaž 2", "Repasaž 3", "Finale repasaža", "Veliko finale", "Revanš"]) {
    await expect(screen.getByRole("list", {name, exact: true})).toHaveCount(1);
  }
  // Repasaž 1: the 3 who paid, at one table and a free pass, under the main bracket and in Kolo 2's column
  await expect(screen.getByRole("list", {name: "Repasaž 1"}).getByRole("group")).toHaveCount(2);
  const semi = (await screen.getByRole("list", {name: "1/2 finala"}).getByRole("group").first().boundingBox())!;
  const lb = (await screen.getByRole("list", {name: "Repasaž 1"}).getByRole("group").first().boundingBox())!;
  expect(Math.abs(lb.x - semi.x)).toBeLessThan(2);
  expect(lb.y).toBeGreaterThan(semi.y + semi.height);
  // Veliko finale to the right of Finale repasaža
  const finale = (await screen.getByRole("list", {name: "Finale repasaža"}).getByRole("group").first().boundingBox())!;
  const grand = (await screen.getByRole("list", {name: "Veliko finale"}).getByRole("group").first().boundingBox())!;
  expect(grand.x).toBeGreaterThan(finale.x + finale.width);

  // + : Kolo 1 to Kolo 3 around Kolo 2 being played; + again: Kolo 2 alone, its two rounds
  await zoom.getByRole("button", {name: "Više"}).click();
  await expect(zoom).toContainText("Kolo 1 – Kolo 3");
  await expect(screen.getByRole("list", {name: "Repasaž 3"})).toHaveCount(0);
  await expect(screen.getByRole("list", {name: "Repasaž 2"})).toHaveCount(1);
  await zoom.getByRole("button", {name: "Više"}).click();
  await expect(zoom).toContainText("Kolo 2");
  await expect(screen.getByRole("list", {name: "1/2 finala"})).toHaveCount(1);
  await expect(screen.getByRole("list", {name: "Repasaž 1"})).toHaveCount(1);
  await expect(screen.getByRole("list", {name: "1/4 finala"})).toHaveCount(0);
  await expect(screen.getByRole("list", {name: "Veliko finale"})).toHaveCount(0);
  await healthy(page);
});
