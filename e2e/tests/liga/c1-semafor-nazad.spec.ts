// C1 · the phone's Back (Android back, iOS swipe-back, the browser's ←) between the steps of Upiši igru on the admin's
// phone scorepad: Spremi still goes back to that table's board, not past it to Dnevni poredak or out of the app (#154).
// The test publishes its own one-table Kolo in "E2E · Novo kolo"; the `night` fixture removes it afterwards.
import {expect, pickTeams, test} from "../../helpers/c1";
import {expectTotal, handRows, publishTable, saveHand, startMatch} from "../../helpers/scorepad";

test("admin se telefonom vrati korak unatrag u Upiši igru, a Spremi ga vrati na ploču istog stola s novom igrom (#154)", async ({as, db, night, healthy}) => {
  const {home, away} = await pickTeams(db, night.league.id);
  const table = await publishTable(night.admin, db, night.league.id, night.night, [home.id, away.id]);
  await startMatch(night.admin, table.roundId);

  const page = await as("admin");
  const boardPath = `/league/${night.league.id}/daily-standings/table/${table.roundId}`;
  // the admin comes from Dnevni poredak, as at the venue: a Spremi that goes back too far lands there
  await page.goto(`/league/${night.league.id}/daily-standings`);
  await page.goto(boardPath);
  await expect(page.getByRole("heading", {name: /^Tko (igra|je igrao) ovu rundu\?$/})).toBeVisible();
  await page.getByRole("button", {name: /^Potvrdi/}).click();
  const add = page.getByRole("button", {name: "Upiši igru", exact: true});
  await expect(add).toBeVisible();
  await expect(handRows(page)).toHaveCount(0);

  const pickCaller = page.getByRole("heading", {name: "Izaberi tko je zvao"});
  const zvanja = page.getByRole("radiogroup", {name: "Zvanja: upis za ekipu"});
  const keypad = page.getByRole("group", {name: "Bodovi igre"});

  await add.click();
  await expect(pickCaller).toBeVisible();
  const caller = page.getByRole("radiogroup", {name: "Tko je zvao"}).getByRole("radio", {name: table.team1.name, exact: true});
  await caller.click();
  await page.getByRole("button", {name: "Dalje", exact: true}).click();
  await expect(zvanja).toBeVisible();
  // the phone's Back from Zvanja: Korak 1 with the caller still picked, then on again
  await page.goBack();
  await expect(pickCaller).toBeVisible();
  await expect(caller).toBeChecked();
  await page.getByRole("button", {name: "Dalje", exact: true}).click();
  await expect(zvanja).toBeVisible();
  await page.getByRole("button", {name: "Nema zvanja", exact: true}).click();
  await expect(keypad).toBeVisible();
  // and once more from Igra back to Zvanja
  await page.goBack();
  await expect(zvanja).toBeVisible();
  await page.getByRole("button", {name: "Nema zvanja", exact: true}).click();
  await expect(keypad).toBeVisible();

  const box = page.getByRole("radiogroup", {name: "Igra: upis za ekipu"}).getByRole("radio", {name: new RegExp(`^${table.team1.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}: igra \\d+$`)});
  await box.click();
  for (const d of "100") await keypad.getByRole("button", {name: d, exact: true}).click();
  await expect(box).toHaveAccessibleName(`${table.team1.name}: igra 100`);
  await saveHand(page);

  // back on this table's board with the hand, not on Dnevni poredak or a blank page
  await expect(handRows(page)).toHaveCount(1);
  await expectTotal(page, table.team1.name, 100);
  await expectTotal(page, table.team2.name, 62);
  await expect(page).toHaveURL((url) => url.pathname === boardPath && !url.searchParams.has("korak"));
  // and the phone's Back from the board leaves the table for Dnevni poredak, as before the hand
  await page.goBack();
  await expect(page).toHaveURL((url) => url.pathname === `/league/${night.league.id}/daily-standings`);
  await healthy(page);
});
