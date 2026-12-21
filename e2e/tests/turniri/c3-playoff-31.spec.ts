// C3 · A Playoff s repasažom of 31 teams on a player's phone (DECISIONS 192, 194): Repasaž do 1/4, every game 1, made
// through Novi turnir's route (knockoutCup). The bracket is 32 with one free pass; the 1/16 finala is played through
// the routes, the stronger team (earlier in the test's order) winning, and nine of its fifteen losers pay. A loser sees
// the price and the deadline on Početna before it pays; once Kolo 2 is out its Kolo shows the 1/8 finala and Repasaž 1
// apart with its table under Repasaž 1, and Kostur holds the 1/16 finala's sixteen matches, Repasaž and Veliko finale,
// all of it inside the phone with Cijeli kostur, and Moja ekipa brings its table to the middle.
import {expect, koloTables, pickTeams, publishNextKolo, test} from "../../helpers/c3";
import {phoneOf, publishKolo, setRepechage} from "../../helpers/repasaz";
import {knockoutCup, playByStrength} from "../../helpers/turnir";

const BYE = 0;

test("Playoff s repasažom s 31 ekipom na mobitelu: ispali u 1/16 finala vidi cijenu i rok, igra Repasaž 1, a kostur od 32 stane na ekran", async ({as, admin: a, db, tournaments, healthy}) => {
  test.setTimeout(240_000);
  const teams = await pickTeams(db, 31, {phones: 31});
  const strength = teams.map((x) => x.id);
  const nameOf = (id: number) => teams.find((x) => x.id === id)!.name;
  const play = playByStrength(a, strength);
  const t = await knockoutCup(tournaments.make, a, db, teams, "C3 · Playoff s repasažom 31 na mobitelu", {until: 2});

  // Kolo 1, the 1/16 finala: 15 tables and a free pass, the stronger team winning each
  const {tables} = await publishNextKolo(a, db, t.id);
  expect(tables.filter((r) => r.team1_id !== BYE && r.team2_id !== BYE)).toHaveLength(15);
  for (const r of tables) if (r.team1_id !== BYE && r.team2_id !== BYE) await play(r);
  const losers = tables
    .filter((r) => r.team1_id !== BYE && r.team2_id !== BYE)
    .map((r) => (strength.indexOf(r.team1_id) < strength.indexOf(r.team2_id) ? r.team2_id : r.team1_id))
    .sort((x, y) => strength.indexOf(x) - strength.indexOf(y));
  // the weakest of the nine who pay: on Početna before it pays, the price and until when (PR6)
  const paid = losers.slice(0, 9);
  const mine = paid[8];
  const player = await as(await phoneOf(db, mine));
  await player.goto("/");
  await expect(player.getByText("Ispali ste u 1/16 finala")).toBeVisible();
  await expect(player.getByText("Repasaž 10 € po ekipi, do objave Kola 2.")).toBeVisible();
  await expect(player.getByText("Kupite repasaž?")).toBeVisible();
  await healthy(player);

  for (const x of paid) await setRepechage(a, t.id, x, true);
  await expect.poll(async () => (await koloTables(db, t.id, 2)).filter((r) => r.repechage).flatMap((r) => [r.team1_id, r.team2_id]).filter((x) => x !== BYE).length).toBe(9);
  await publishKolo(a, t.id, 2);
  const table = (await koloTables(db, t.id, 2)).find((r) => r.repechage && [r.team1_id, r.team2_id].includes(mine))!;

  // its Kolo 2: the 1/8 finala and Repasaž 1 apart, its table under Repasaž 1 (PR4)
  await player.goto(`/turniri/${t.id}/poredak?kolo=2`);
  const main = player.getByRole("region", {name: "1/8 finala · 1 partija"});
  const repasaz = player.getByRole("region", {name: "Repasaž 1 · 1 partija"});
  await expect(repasaz).toContainText(nameOf(mine));
  await expect(main).not.toContainText(nameOf(mine));
  await healthy(player);

  // Kostur (PR3): the 1/16 finala's sixteen matches, Repasaž 1 with its table at its table of the club, Veliko finale;
  // Cijeli kostur shows all of it inside the phone, Moja ekipa brings its table to the middle
  await player.getByRole("tab", {name: "Kostur"}).click();
  const map = player.getByRole("region", {name: "Kostur"});
  await expect(map.getByRole("list", {name: "1/16 finala"}).getByRole("group")).toHaveCount(16);
  await expect(map.getByRole("list", {name: "Repasaž 1"}).getByRole("group", {name: new RegExp(`^Repasaž 1 · stol ${table.table_number}: `)})).toContainText(nameOf(mine));
  await expect(map.getByRole("list", {name: "Finale repasaža"}).getByRole("group")).toHaveCount(1);
  await expect(map.getByRole("list", {name: "Veliko finale"}).getByRole("group")).toHaveCount(1);
  await map.getByRole("button", {name: "Cijeli kostur"}).click();
  const area = (await map.boundingBox())!;
  for (const g of await map.getByRole("group").all()) {
    const box = (await g.boundingBox())!;
    expect(box.x >= area.x - 1 && box.x + box.width <= area.x + area.width + 1, "every match inside the map").toBe(true);
    expect(box.y >= area.y - 1 && box.y + box.height <= area.y + area.height + 1, "every match inside the map").toBe(true);
  }
  await map.getByRole("button", {name: "Moja ekipa"}).click();
  const own = map.getByRole("list", {name: "Repasaž 1"}).getByRole("group", {name: new RegExp(`stol ${table.table_number}:`)});
  await expect
    .poll(async () => {
      const b = (await own.boundingBox())!;
      return Math.round(Math.abs(b.x + b.width / 2 - (area.x + area.width / 2)) + Math.abs(b.y + b.height / 2 - (area.y + area.height / 2)));
    })
    .toBeLessThan(8);
  await healthy(player);
});
