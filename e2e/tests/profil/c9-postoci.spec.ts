// C9 · Postoci on Zajednica (STATISTIKA_PLAN.md O109, DECISIONS 211; canvas Ekipa · redizajn Z1, Z2): a signed-in
// player opens Postoci from its row; over every league and tournament (the same dijeljenja as Kuća slavnih's counter):
// Prolaz aduta (prolaz and pad make 100), Zvanja (at least one, then 20, 50, 100, 150, 200, none above "at least
// one", each with "svako N. dijeljenje"), Štiglje (štiglja and kontra štiglja, a kontra one is a štiglja). A guest is
// sent to log in. Reads only.
import {expect, test} from "../../helpers/fixtures";

const pct = (t: string) => Number(t.replace(/\s*%$/, "").replace(",", "."));
// "svako N. dijeljenje" from the percentage: 100 / it, rounded
const often = (v: number) => (Math.round(100 / v) <= 1 ? "svako dijeljenje" : `svako ${Math.round(100 / v)}. dijeljenje`);

test("Postoci sa Zajednice: dijeljenja kao u Kući slavnih, prolaz i pad čine 100 %, zvanja od barem jednog do 200, štiglja i kontra štiglja", async ({as, healthy}) => {
  const page = await as("player");
  // the dijeljenja of every competition, as Kuća slavnih counts them
  await page.goto("/zajednica/kuca-slavnih");
  const dijeljenja = parseInt((await page.getByRole("region", {name: "Brojač zajednice"}).getByRole("listitem").nth(0).textContent())!, 10);
  expect(dijeljenja).toBeGreaterThan(0);

  await page.goto("/zajednica");
  await page.getByRole("navigation", {name: "Zajednica"}).getByRole("link", {name: /^Postoci/}).click();
  await expect(page).toHaveURL(/\/zajednica\/postoci$/);
  await expect(page.getByRole("heading", {level: 1, name: "Postoci"})).toBeVisible();
  await expect(page.getByText(`Sve lige i turniri · ${dijeljenja} dijeljenja`)).toBeVisible();

  // Prolaz aduta: prolaz and pad of the called dijeljenja, together 100, the bar split the same way
  const prolaz = page.getByRole("region", {name: "Prolaz aduta"});
  const bar = prolaz.getByRole("img", {name: /^Prolaz \d+(,\d)? %, pad \d+(,\d)? %$/});
  const [, p, f] = (await bar.getAttribute("aria-label"))!.match(/^Prolaz (.+ %), pad (.+ %)$/)!;
  expect(Math.round((pct(p) + pct(f)) * 10) / 10).toBe(100);
  await expect(prolaz).toContainText(`${p}prolaz`);
  await expect(prolaz).toContainText(`${f}pad`);

  // Zvanja: at least one, then each zvanje from 20 to 200; none more often than "at least one"; each says how often
  const rows = page.getByRole("region", {name: "Zvanja"}).getByRole("listitem");
  await expect(rows).toHaveCount(6);
  const titles = ["Barem jedno zvanje", "Zvanje 20", "Zvanje 50", "Zvanje 100", "Zvanje 150", "Zvanje 200"];
  const values: number[] = [];
  for (let i = 0; i < 6; i++) {
    const name = (await rows.nth(i).getAttribute("aria-label"))!;
    const m = name.match(/^(.+): (\d+(?:,\d)? %)(?:, (.+))?$/)!;
    expect(m[1]).toBe(titles[i]);
    const v = pct(m[2]);
    values.push(v);
    if (v > 0) expect(m[3]).toBe(often(v));
    await expect(rows.nth(i)).toContainText(m[2]);
  }
  expect(Math.max(...values.slice(1))).toBeLessThanOrEqual(values[0]);
  // the 20 (terca, bela) is shown more often than the 50, the 50 more than the 100
  expect(values[1]).toBeGreaterThan(values[2]);
  expect(values[2]).toBeGreaterThan(values[3]);

  // Štiglje: štiglja and kontra štiglja, of every dijeljenje; a kontra štiglja is one of the štiglje
  const tiles = page.getByRole("region", {name: "Štiglje"}).getByRole("listitem");
  await expect(tiles).toHaveCount(2);
  const [st, ko] = await Promise.all([tiles.nth(0).getAttribute("aria-label"), tiles.nth(1).getAttribute("aria-label")]);
  expect(st).toMatch(/^Štiglja: \d+(,\d)? %/);
  expect(ko).toMatch(/^Kontra štiglja: \d+(,\d)? %/);
  const valueOf = (label: string) => pct(label.match(/: (\d+(?:,\d)? %)/)![1]);
  // the seed has both (a kontra štiglja is a štiglja taken by the side that didn't call): neither is 0, the kontra
  // ones are fewer
  expect(valueOf(ko!)).toBeGreaterThan(0);
  expect(valueOf(ko!)).toBeLessThan(valueOf(st!));
  expect(ko).toBe(`Kontra štiglja: ${ko!.match(/: (.+ %)/)![1]}, ${often(valueOf(ko!))}`);
  await healthy(page);

  // a guest is sent to log in
  const guest = await as("guest");
  await guest.goto("/zajednica/postoci");
  await expect(guest).toHaveURL(/\/login\?next=%2Fzajednica%2Fpostoci$/);
});
