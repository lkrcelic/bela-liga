// C3 · A whole Playoff s repasažom (DECISIONS 198; package 9 of FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md): made in Novi
// turnir with Repasaž Da, Repasaž do finala and Ekstra život, 8 teams of the test's own. Kolo 1 drawn and published in
// Kola; the tables played through the scorepad's routes, the stronger team (earlier in the test's order) winning every
// game but Veliko finale's, which the Repasaž's winner takes. Three of the 1/4 finala's four losers pay (one switched on
// in Prijave), both 1/2 finala's losers and the main final's loser too. Veliko finale ends the tournament with the main
// winner 2nd, its page offering Revanš; the organizer switches its repasaž on in Prijave, which reopens the tournament,
// Revanš is made by itself and published in Kola; the main winner wins it. The final standings: Revanš 1st and 2nd,
// then by the round out of Repasaž, the team that didn't pay last.
import type {Page} from "@playwright/test";
import {addTeams, day, expect, fillOrganizerPhone, koloTables, markArrived, pickTeams, playTable, setSignUps, test} from "../../helpers/c3";
import {phoneOf, publishKolo, setRepechage} from "../../helpers/repasaz";
import {playByStrength} from "../../helpers/turnir";

const BYE = 0;
const kola = (page: Page, id: number, kolo: number) => page.goto(`/turniri/${id}/upravljanje?view=kola&kolo=${kolo}`);
const prijave = (page: Page, id: number) => page.goto(`/turniri/${id}/upravljanje?view=prijave`);
const toggle = (page: Page, team: string) => page.getByRole("switch", {name: `Repasaž: ${team}`});
const majority = (bestOf: number) => Math.floor(bestOf / 2) + 1;

test("Playoff s repasažom od obrasca do Revanša: Repasaž do finala, ekstra život, Veliko finale završava turnir, plaćeni Revanš ga ponovo otvara, konačni poredak", async ({as, admin: a, db, tournaments, healthy}) => {
  test.setTimeout(300_000);
  void tournaments;
  const teams = await pickTeams(db, 8, {phones: 8});
  const strength = teams.map((x) => x.id);
  const nameOf = (id: number) => teams.find((x) => x.id === id)!.name;
  const play = playByStrength(a, strength);
  const page = await as("admin");

  // Novi turnir: Playoff, Repasaž Da, Repasaž do finala, Ekstra život Da (PR1)
  const name = "C3 · Playoff s repasažom iz obrasca";
  await page.goto("/turniri/novi");
  await page.getByRole("textbox", {name: "Naziv turnira"}).fill(name);
  await page.getByRole("textbox", {name: "Datum"}).fill(day());
  await fillOrganizerPhone(page, "+385 91 000 0001");
  await page.getByRole("radiogroup", {name: "Format turnira"}).getByRole("radio", {name: /^Playoff Samo eliminacija/}).click();
  await page.getByRole("radiogroup", {name: "Repasaž"}).getByRole("radio", {name: "Da"}).click();
  const extra = page.getByRole("radiogroup", {name: "Ekstra život u velikom finalu"});
  await expect(extra.getByRole("radio", {name: "Da"})).toBeDisabled();
  await page.getByRole("radiogroup", {name: "Repasaž do"}).getByRole("radio", {name: "Finale"}).click();
  await extra.getByRole("radio", {name: "Da"}).click();
  await expect(page.getByRole("radiogroup", {name: "Meč za 3. mjesto"}).getByRole("radio", {name: "Ne"})).toBeChecked();
  await expect(page.getByRole("group", {name: "Revanš"})).toBeVisible();
  await expect(page.getByRole("radiogroup", {name: "Iduća kola"}).getByRole("radio", {name: "Automatski"})).toBeDisabled();
  await page.getByRole("button", {name: "Kreiraj turnir"}).click();
  await expect.poll(() => db.tournament.count({where: {tournament_name: name}})).toBe(1);
  const t = await db.tournament.findFirstOrThrow({where: {tournament_name: name}});
  const id = t.tournament_id;
  expect([t.format, t.repechage, t.repechage_fee, t.repechage_until, t.extra_life, t.repechage_best_of, t.third_place_best_of, t.auto_publish]).toEqual(["PLAYOFF", true, 10, 0, true, [3, 3, 5, 5], null, false]);
  await addTeams(a, id, teams);
  await markArrived(a, id, teams);
  await setSignUps(a, id, false);

  const tables = (kolo: number) => koloTables(db, id, kolo);
  const real = (r: {team1_id: number; team2_id: number}) => r.team1_id !== BYE && r.team2_id !== BYE;
  const playKolo = async (kolo: number) => {
    for (const r of await tables(kolo)) if (real(r) && r.open) await play(r, majority(r.matches_per_round));
  };
  const loserOf = (r: {team1_id: number; team2_id: number; team1_wins: number; team2_wins: number}) => (r.team1_wins > r.team2_wins ? r.team2_id : r.team1_id);
  const winnerOf = (r: {team1_id: number; team2_id: number; team1_wins: number; team2_wins: number}) => (r.team1_wins > r.team2_wins ? r.team1_id : r.team2_id);
  const publishInKola = async (kolo: number) => {
    await kola(page, id, kolo);
    await page.getByRole("button", {name: "Objavi kolo"}).click();
    await expect.poll(async () => (await tables(kolo)).every((r) => r.status === "PUBLISHED")).toBe(true);
  };

  // Kolo 1: the draw, then Objavi kolo
  await kola(page, id, 1);
  await page.getByRole("button", {name: "Složi ždrijeb"}).click();
  await expect.poll(async () => (await tables(1)).length).toBe(4);
  await page.getByRole("button", {name: "Objavi kolo"}).click();
  await expect.poll(async () => (await tables(1)).every((r) => r.status === "PUBLISHED")).toBe(true);
  await playKolo(1);
  const quarterLosers = (await tables(1)).map(loserOf).sort((x, y) => strength.indexOf(x) - strength.indexOf(y));
  const unpaid = quarterLosers[3];

  // Prijave: one loser pays at the bar (switched on here), two more through the route; the weakest doesn't
  await prijave(page, id);
  await expect(page.getByText("Kolo 2 (Repasaž 1) čeka objavu", {exact: false})).toBeVisible();
  await toggle(page, nameOf(quarterLosers[0])).click();
  await expect(toggle(page, nameOf(quarterLosers[0]))).toHaveAttribute("aria-checked", "true");
  for (const x of quarterLosers.slice(1, 3)) await setRepechage(a, id, x, true);
  await healthy(page);
  // Repasaž 1: the three who paid, a table and a free pass; the one who didn't nowhere
  await expect.poll(async () => (await tables(2)).filter((r) => r.repechage).length).toBe(2);
  expect((await tables(2)).some((r) => r.team1_id === unpaid || r.team2_id === unpaid)).toBe(false);
  await publishInKola(2);
  await playKolo(2);

  // the 1/2 finala's losers pay for Repasaž 2 (Kolo 3), the main final's loser for Finale repasaža (Kolo 5)
  for (const x of (await tables(2)).filter((r) => !r.repechage).map(loserOf)) await setRepechage(a, id, x, true);
  await publishKolo(a, id, 3);
  await playKolo(3);
  const final = (await tables(3)).find((r) => !r.repechage)!;
  const mainWinner = winnerOf(final);
  await setRepechage(a, id, loserOf(final), true);
  for (const kolo of [4, 5]) {
    await publishKolo(a, id, kolo);
    await playKolo(kolo);
  }
  const finale = (await tables(5)).filter((r) => r.repechage);
  expect(finale).toHaveLength(1);
  expect([finale[0].team1_id, finale[0].team2_id]).toContain(loserOf(final));
  const repasazWinner = winnerOf(finale[0]);

  // Veliko finale (5 games): the Repasaž's winner takes three
  await publishKolo(a, id, 6);
  const grand = (await tables(6))[0];
  expect([grand.team1_id, grand.team2_id]).toEqual([mainWinner, repasazWinner]);
  for (let g = 0; g < 3; g++) await playTable(a, grand.id, [20, 20, 20, 20, 20, 20, 20, 20]);
  // over: the main winner's page offers Revanš (PR7)
  const winner = await as(await phoneOf(db, mainWinner));
  await winner.goto(`/turniri/${id}`);
  await expect(winner.getByText("Završeno", {exact: false}).first()).toBeVisible();
  await expect(winner.getByText(`Izgubili ste veliko finale 0:3. Kao pobjednik glavnog kostura imate ekstra život: repasaž 10 €.`, {exact: false})).toBeVisible();
  await expect(winner.getByText("Kupite revanš?", {exact: false})).toBeVisible();
  await healthy(winner);
  // Kola: over after the 6 Kolos played (Revanš only one it may have)
  await kola(page, id, 6);
  await expect(page.getByText("Turnir je završen")).toBeVisible();
  await expect(page.getByText("Odigrano je svih 6 kola, s finalom.")).toBeVisible();

  // it pays: Revanš is made by itself and the tournament goes on (DECISIONS 198), Objavi kolo in Kola, the main winner
  // wins it
  await prijave(page, id);
  await toggle(page, nameOf(mainWinner)).click();
  await expect(toggle(page, nameOf(mainWinner))).toHaveAttribute("aria-checked", "true");
  await expect.poll(async () => (await tables(7)).map((r) => [r.team1_id, r.team2_id, r.status])).toEqual([[mainWinner, repasazWinner, "DRAFT"]]);
  await publishInKola(7);
  await winner.goto(`/turniri/${id}`);
  await expect(winner.getByText("Kupite revanš?", {exact: false})).toHaveCount(0);
  await playKolo(7);

  // the final standings (PR8b): Revanš 1st and 2nd, then by the round out of Repasaž, the team that didn't pay last
  await page.goto(`/turniri/${id}/upravljanje?view=poredak`);
  await expect(page.getByText("Konačni poredak")).toBeVisible();
  const group = (title: string) => page.getByRole("region", {name: title, exact: true}).getByRole("listitem");
  await expect(group("Revanš")).toHaveCount(2);
  await expect(group("Revanš").nth(0)).toHaveAttribute("data-place", "1");
  await expect(group("Revanš").nth(0)).toContainText(nameOf(mainWinner));
  await expect(group("Revanš").nth(1)).toContainText(nameOf(repasazWinner));
  for (const [title, places] of [
    ["Finale repasaža", ["3"]],
    ["Repasaž 3", ["4"]],
    ["Repasaž 2", ["5", "5"]],
    ["Repasaž 1", ["7"]],
    ["Bez repasaža", ["8"]],
  ] as const) {
    await expect(group(title)).toHaveCount(places.length);
    for (const [i, p] of places.entries()) await expect(group(title).nth(i)).toHaveAttribute("data-place", p);
  }
  await expect(group("Bez repasaža").first()).toContainText(nameOf(unpaid));
  await healthy(page);
});
