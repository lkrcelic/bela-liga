// C9 · Kuća slavnih on the computer (STATISTIKA_PLAN.md package 4, O90; canvas D4, D5): the menu item under Burza igrača
// opens it; every section open, the four top 10 lists side by side, no records of all time (DECISIONS 203). Reads only.
import {expect, test} from "../../helpers/fixtures";

test("Kuća slavnih na računalu: stavka izbornika ispod Burze igrača, brojač s pet pločica u jednom redu, sve sekcije otvorene, četiri top 10 liste jedna do druge, bez Rekorda svih vremena", async ({as, healthy}) => {
  const page = await as("player");
  await page.goto("/");
  await page.getByRole("button", {name: "Izbornik"}).click();
  const menu = page.getByRole("navigation", {name: "Glavni izbornik"});
  const names = await menu.getByRole("link").allTextContents();
  expect(names.indexOf("Kuća slavnih")).toBe(names.indexOf("Burza igrača") + 1);
  await menu.getByRole("link", {name: "Kuća slavnih"}).click();
  await expect(page).toHaveURL(/\/zajednica\/kuca-slavnih$/);
  // the counter: the big number on the left, the five tiles in one row (DECISIONS 208)
  const tiles = page.getByRole("region", {name: "Brojač zajednice"}).getByRole("listitem");
  await expect(tiles).toHaveCount(5);
  const ys = await tiles.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(new Set(ys).size).toBe(1);
  // nothing to open or close on the computer
  await expect(page.getByRole("region", {name: "Najviše pobjeda"})).toBeVisible();
  await expect(page.getByRole("main").getByRole("button", {name: /^(Najviše|Najbolji|Rekordi)/})).toHaveCount(0);
  const tops = await Promise.all(["Najviše pobjeda", "Najbolji % pobjeda", "Najviše partija", "Najviše trofeja"].map(async (n) => (await page.getByRole("region", {name: n}).boundingBox())!));
  expect(new Set(tops.map((b) => Math.round(b.y))).size).toBe(1);
  for (let i = 1; i < 4; i++) expect(tops[i - 1].x).toBeLessThan(tops[i].x);
  await expect(page.getByRole("region", {name: "Najviše pobjeda"}).getByRole("listitem")).toHaveCount(10);
  await expect(page.getByRole("region", {name: "Rekordi svih vremena"})).toHaveCount(0);
  await healthy(page);
});
