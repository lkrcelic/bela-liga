// C3 · Playoff s repasažom on the phones (DECISIONS 192; canvas Format turnira PR4–PR6): 8 teams of the test's own,
// Repasaž do 1/2 of 10 €, every game 1. The form can't make one yet (package 9), so the Playoff is made by the form and
// given its repasaž in the database. Kolo 1 (the 1/4 finala) is played through the routes, the stronger team (earlier in
// the test's order) winning; one of its losers has paid. A loser who hasn't sees the card with the price and the
// deadline; the organizer switches its repasaž on in Prijave (its line says until when, the note says the Kolo waits),
// so the waiting draft of Kolo 2 seats it in Repasaž 1 against the team that paid; once Kolo 2 is out, its Kolo shows
// the 1/2 finala and Repasaž 1 apart, with the team's table under Repasaž 1.
import type {Page} from "@playwright/test";
import {addTeams, day, expect, koloTables, markArrived, pickTeams, publishNextKolo, setSignUps, test} from "../../helpers/c3";
import {phoneOf, publishKolo, setRepechage} from "../../helpers/repasaz";
import {playByStrength} from "../../helpers/turnir";

const BYE = 0;
const prijave = (page: Page, id: number) => page.goto(`/turniri/${id}/upravljanje?view=prijave`);
const rowOf = (page: Page, team: string) => page.getByRole("listitem", {name: team, exact: true});
const toggle = (page: Page, team: string) => page.getByRole("switch", {name: `Repasaž: ${team}`});

test("Playoff s repasažom: ispali u 1/4 finala vidi cijenu i rok, organizator mu uključi repasaž, a nakon objave igra Repasaž 1", async ({as, admin: a, db, tournaments, healthy}) => {
  test.setTimeout(180_000);
  const teams = await pickTeams(db, 8, {phones: 8});
  const strength = teams.map((x) => x.id);
  const play = playByStrength(a, strength);
  const nameOf = (id: number) => teams.find((x) => x.id === id)!.name;
  const t = await tournaments.make({
    name: "C3 · Playoff s repasažom",
    date: day(),
    rounds: 0,
    max_teams: 8,
    format: "PLAYOFF",
    playoff_size: null,
    repechage: false,
    repechage_fee: 0,
    playoff_best_of: [1, 1, 1, 1, 1],
    third_place_best_of: 1,
  });
  await db.tournament.update({
    where: {tournament_id: t.id},
    data: {repechage: true, repechage_fee: 10, repechage_until: 1, extra_life: false, repechage_best_of: [1, 1, 1], third_place_best_of: null},
  });
  await addTeams(a, t.id, teams);
  await markArrived(a, t.id, teams);
  await setSignUps(a, t.id, false);

  // Kolo 1, the 1/4 finala: 4 tables, the stronger team winning each
  const {tables: quarter} = await publishNextKolo(a, db, t.id);
  expect(quarter.filter((r) => r.team2_id !== BYE)).toHaveLength(4);
  for (const r of quarter) await play(r);
  const losers = quarter.map((r) => (strength.indexOf(r.team1_id) < strength.indexOf(r.team2_id) ? r.team2_id : r.team1_id));
  const [payer, late] = [...losers].sort((x, y) => strength.indexOf(x) - strength.indexOf(y));
  await setRepechage(a, t.id, payer, true);
  // Kolo 2's draft: the 1/2 finala and the payer alone in Repasaž 1, a free pass
  await expect.poll(async () => (await koloTables(db, t.id, 2)).filter((r) => r.repechage).map((r) => [r.team1_id, r.team2_id])).toEqual([[payer, BYE]]);

  // the late team's player: out of the 1/4 finala, the price and until when (PR6)
  const player = await as(await phoneOf(db, late));
  await player.goto("/");
  await expect(player.getByText("Ispali ste u 1/4 finala")).toBeVisible();
  await expect(player.getByText("Repasaž 10 € po ekipi, do objave Kola 2.")).toBeVisible();
  await expect(player.getByText("Platite organizatoru i igrate Repasaž 1. Pobjednik Repasaža igra veliko finale. Bez repasaža turnir za vas završava.")).toBeVisible();
  await expect(player.getByText("Kupite repasaž?")).toBeVisible();
  await healthy(player);

  // the organizer's Prijave: the late team's line and switch, the note that Kolo 2 waits (PR5)
  const page = await as("admin");
  await prijave(page, t.id);
  await expect(page.getByText("Kolo 2 (Repasaž 1) čeka objavu: uključi Repasaž ekipama koje su platile, 10 € po ekipi. Tko nije platio do objave, ispao je.")).toBeVisible();
  await expect(rowOf(page, nameOf(late))).toContainText("Ispali u 1/4 finala · plaća do objave Kola 2");
  await expect(rowOf(page, nameOf(payer))).toContainText("Repasaž od Kola 2");
  await expect(toggle(page, nameOf(late))).toHaveAttribute("aria-checked", "false");
  await expect(toggle(page, nameOf(late))).toHaveAttribute("title", "Uključi kad ekipa plati repasaž, do objave Kola 2.");
  // a winner of the 1/4 finala has nothing to pay
  const winner = strength[0];
  await expect(rowOf(page, nameOf(winner))).toContainText("Glavni kostur");
  await expect(toggle(page, nameOf(winner))).toBeDisabled();
  await toggle(page, nameOf(late)).click();
  await expect(toggle(page, nameOf(late))).toHaveAttribute("aria-checked", "true");
  await expect(rowOf(page, nameOf(late))).toContainText("Repasaž od Kola 2");
  // the draft is made again: Repasaž 1 is the two of them at one table
  await expect.poll(async () => (await koloTables(db, t.id, 2)).filter((r) => r.repechage).map((r) => [r.team1_id, r.team2_id].sort((x, y) => x - y))).toEqual([[payer, late].sort((x, y) => x - y)]);
  // at the club its table comes after the 1/2 finala's two: Stol 3
  expect((await koloTables(db, t.id, 2)).map((r) => [r.repechage, r.table_number])).toEqual([[false, 1], [false, 2], [true, 3]]);
  await healthy(page);

  // Kolo 2 out: the switch is locked, and the player's Kolo 2 shows the 1/2 finala and Repasaž 1 apart (PR4)
  await publishKolo(a, t.id, 2);
  await prijave(page, t.id);
  await expect(toggle(page, nameOf(late))).toBeDisabled();
  await expect(toggle(page, nameOf(late))).toHaveAttribute("title", "Repasaž je zaključan: ekipa igra u Repasažu od Kola 2.");
  await player.goto(`/turniri/${t.id}/poredak?kolo=2`);
  await expect(player.getByRole("tab", {name: "Kolo 2"})).toBeVisible();
  const main = player.getByRole("region", {name: "1/2 finala · 1 partija"});
  const repasaz = player.getByRole("region", {name: "Repasaž 1 · 1 partija"});
  await expect(repasaz).toBeVisible();
  await expect(repasaz).toContainText(nameOf(late));
  await expect(repasaz).toContainText(nameOf(payer));
  await expect(main).not.toContainText(nameOf(late));
  await healthy(player);
});
