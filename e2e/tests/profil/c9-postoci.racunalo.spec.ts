// C9 · Postoci on the computer (STATISTIKA_PLAN.md O109, DECISIONS 211; canvas Ekipa · redizajn Z3): the menu item under
// Kuća slavnih opens it; Zvanja on the left, Prolaz aduta and Štiglje under it on the right. Reads only.
import {expect, test} from "../../helpers/fixtures";

test("Postoci na računalu: stavka izbornika ispod Kuće slavnih, zvanja lijevo, prolaz aduta i štiglje desno", async ({as, healthy}) => {
  const page = await as("player");
  await page.goto("/");
  await page.getByRole("button", {name: "Izbornik"}).click();
  const menu = page.getByRole("navigation", {name: "Glavni izbornik"});
  const names = await menu.getByRole("link").allTextContents();
  expect(names.indexOf("Postoci")).toBe(names.indexOf("Kuća slavnih") + 1);
  await menu.getByRole("link", {name: "Postoci"}).click();
  await expect(page).toHaveURL(/\/zajednica\/postoci$/);
  const [zvanja, prolaz, stiglje] = await Promise.all(["Zvanja", "Prolaz aduta", "Štiglje"].map(async (n) => (await page.getByRole("region", {name: n}).boundingBox())!));
  // Zvanja on the left, the other two on the right, Štiglje under Prolaz aduta
  expect(zvanja.x + zvanja.width).toBeLessThanOrEqual(prolaz.x);
  expect(Math.round(prolaz.x)).toBe(Math.round(stiglje.x));
  expect(stiglje.y).toBeGreaterThan(prolaz.y + prolaz.height - 1);
  await expect(page.getByRole("region", {name: "Zvanja"}).getByRole("listitem")).toHaveCount(6);
  await healthy(page);
});
