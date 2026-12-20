// C9 · "Svi" on a competition on the computer (STATISTIKA_PLAN.md package 3, canvas D3): the counter in one row, the
// records on the left (no Postoci: on Zajednica, DECISIONS 211), the Top 3 lists three to a row. Reads only.
import {expect, test} from "../../helpers/fixtures";

test("Svi na računalu: plavi brojač s pet pločica u jednom redu, prve tri Top 3 liste jedna do druge, rekordi", async ({as, world, healthy}) => {
  const t = world.tournaments.finished;
  const page = await as("bez.ekipe");
  await page.goto(`/turniri/${t.id}/statistika`);
  // the blue counter (DECISIONS 209): the big number on the left, five tiles in one row
  const tiles = page.getByRole("region", {name: "Brojač natjecanja"}).getByRole("listitem");
  await expect(tiles).toHaveCount(5);
  const ys = await tiles.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(new Set(ys).size).toBe(1);
  const tops = await Promise.all(["Najbolji prolaz aduta", "Najhrabriji", "Najviše ruše"].map(async (n) => (await page.getByRole("region", {name: n}).boundingBox())!));
  expect(new Set(tops.map((b) => Math.round(b.y))).size).toBe(1);
  expect(tops[0].x).toBeLessThan(tops[1].x);
  expect(tops[1].x).toBeLessThan(tops[2].x);
  await expect(page.getByRole("region", {name: "Rekordi natjecanja"})).toBeVisible();
  await healthy(page);
});
