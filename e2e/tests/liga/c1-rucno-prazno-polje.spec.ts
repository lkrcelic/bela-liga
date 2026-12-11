// C1 · Ručni unos on the admin's phone scorepad: a field left empty shows the placeholder "0" and counts as 0, so a
// one-sided total like 1100 : 0 saves straight away (#132). Spremi igru used to stay grey until the admin typed the 0.
// The test publishes its own one-table Kolo in "E2E · Novo kolo"; the `night` fixture removes it afterwards.
import {expect, pickTeams, test} from "../../helpers/c1";
import {expectTotal, handRows, publishTable} from "../../helpers/scorepad";

test("admin u Ručnom unosu upiše 1100 jednoj ekipi, a prazno polje druge ekipe vrijedi 0 pa Spremi igru sprema 1100 : 0 (#132)", async ({as, db, night, healthy}) => {
  const {home, away} = await pickTeams(db, night.league.id);
  const table = await publishTable(night.admin, db, night.league.id, night.night, [home.id, away.id]);

  const page = await as("admin");
  await page.goto(`/league/${night.league.id}/daily-standings/table/${table.roundId}`);
  await expect(page.getByRole("heading", {name: /^Tko (igra|je igrao) ovu rundu\?$/})).toBeVisible();
  await page.getByRole("button", {name: /^Potvrdi/}).click();

  await page.getByRole("button", {name: "Ručni unos"}).click();
  const other = page.getByLabel(`Bodovi ${table.team2.name}`);
  await page.getByLabel(`Bodovi ${table.team1.name}`).fill("1100");
  await expect(other).toHaveValue("");
  await expect(other).toHaveAttribute("placeholder", "0");
  await page.getByRole("button", {name: "Spremi igru"}).click();

  await expect(handRows(page)).toHaveCount(1);
  await expectTotal(page, table.team1.name, 1100);
  await expectTotal(page, table.team2.name, 0);
  await healthy(page);
});
