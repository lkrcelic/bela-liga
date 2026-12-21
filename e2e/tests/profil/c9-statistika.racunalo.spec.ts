// C9 · Statistika ekipe on the computer (STATISTIKA_PLAN.md package 1, O90, canvas D1, T1): the Statistika strip under
// the team's card shows its partije and P – I and opens the page, where every section is open in three columns. Reads
// only.
import {expect, test} from "../../helpers/fixtures";
import {settledTeam} from "../../helpers/stats";

test("Statistika na računalu: traka ispod kartice s partijama i P – I iz baze otvara stranicu sa svim sekcijama otvorenim, Zvanja bez zvanja protivnika, plavi brojač u jednom redu", async ({as, db, healthy}) => {
  const t = await settledTeam(db, 40);
  expect(t, "the generated world has a team with 40+ settled partije").toBeTruthy();
  const page = await as("player");
  await page.goto(`/teams/${t!.team}`);
  const strip = page.getByRole("region", {name: "Statistika"});
  const tiles = strip.getByRole("listitem");
  await expect(tiles.nth(0)).toHaveText(`${t!.partije}partije`);
  await expect(tiles.nth(1)).toHaveText(`${t!.won} – ${t!.partije - t!.won}pobjede – porazi`);
  await strip.getByRole("link", {name: "Otvori statistiku"}).click();
  await expect(page).toHaveURL(new RegExp(`/teams/${t!.team}/statistika$`));
  // on the computer the sections have no button to open them: their items are there at once
  const rez = page.getByRole("region", {name: "Rezultati"});
  await expect(rez.getByRole("group", {name: "Pobjede – porazi"})).toContainText(`${t!.won} – ${t!.partije - t!.won}`);
  await expect(page.getByRole("region", {name: "Brojač ekipe"}).getByRole("group", {name: new RegExp(`^${t!.partije} partij[ae]$`)})).toBeVisible();
  await expect(rez.getByRole("button")).toHaveCount(0);
  await expect(page.getByRole("region", {name: "Adut"}).getByRole("group", {name: "Zovete", exact: true})).toBeVisible();
  // the blue counter's five tiles in one row above the sections (DECISIONS 206, 208)
  const counterTiles = page.getByRole("region", {name: "Brojač ekipe"}).getByRole("listitem");
  await expect(counterTiles).toHaveCount(5);
  const ys = await counterTiles.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(new Set(ys).size).toBe(1);
  // Zvanja without the other side's zvanja per partija (the user, 20.12., DECISIONS 204)
  const zvanja = page.getByRole("region", {name: "Zvanja"});
  await expect(zvanja.getByRole("group", {name: "Zvanja po partiji", exact: true})).toBeVisible();
  await expect(zvanja.getByRole("group", {name: "Zvanja protivnika po partiji"})).toHaveCount(0);
  await healthy(page);
});
