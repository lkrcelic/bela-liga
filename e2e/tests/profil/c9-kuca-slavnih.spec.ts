// C9 · Kuća slavnih (STATISTIKA_PLAN.md package 4, O52–O54, O59, O62, O86, O88; canvas Ekipa · redizajn S7, S8): a
// signed-in player opens it from Zajednica; the counter, the top 10 lists as sections that open and close with their
// first place as the summary (Najviše pobjeda open), trophies in the Olympic order, the Top 3 lists of all time with
// Cijeli poredak and the records opening their tables. A guest is sent to log in. Reads only.
import {expect, test} from "../../helpers/fixtures";

test("Kuća slavnih sa Zajednice: brojač, Najviše pobjeda otvorena s 10 ekipa i sažetkom prvog mjesta, ostale sekcije zatvorene pa se otvaraju", async ({as, healthy}) => {
  const page = await as("player");
  await page.goto("/zajednica");
  await page.getByRole("navigation", {name: "Zajednica"}).getByRole("link", {name: /^Kuća slavnih/}).click();
  await expect(page).toHaveURL(/\/zajednica\/kuca-slavnih$/);
  // the counter as canvas K1 option A (DECISIONS 202): the competitions on top, no date since; partije, dijeljenja,
  // štiglje, then points (shortened from a million), zvanja shown and hours of play; no points of zvanja
  const counter = page.getByRole("region", {name: "Brojač zajednice"});
  await expect(counter.getByRole("heading", {name: /^\d+ (liga|lige) · \d+ (turnir|turnira)$/})).toBeVisible();
  await expect(page.getByText(/^Sva natjecanja/)).toHaveCount(0);
  const tiles = counter.getByRole("listitem");
  await expect(tiles).toHaveCount(6);
  await expect(tiles.nth(0)).toHaveText(/^\d+partij[ae]$/);
  await expect(tiles.nth(3)).toHaveText(/^(\d+|\d+(,\d)? mil\.)bodova$/);
  await expect(tiles.nth(4)).toHaveText(/^\d+zvanj[ea]$/);
  await expect(tiles.nth(5)).toHaveText(/^\d+ hkartanja$/);
  await expect(counter).not.toContainText("bodova zvanja");
  // two rows of three: the fourth tile below the first
  const [tile1, tile4] = [(await tiles.nth(0).boundingBox())!, (await tiles.nth(3).boundingBox())!];
  expect(tile4.y).toBeGreaterThan(tile1.y);
  expect(Math.round(tile4.x)).toBe(Math.round(tile1.x));

  // Najviše pobjeda: open, the top 10 in order, the summary is the first place
  const wins = page.getByRole("region", {name: "Najviše pobjeda"});
  await expect(wins.getByRole("button", {name: /Najviše pobjeda/})).toHaveAttribute("aria-expanded", "true");
  await expect(wins.getByRole("listitem")).toHaveCount(10);
  const values = (await wins.getByRole("listitem").locator("b").allTextContents()).map(Number);
  expect(values).toEqual([...values].sort((a, b) => b - a));
  const first = (await wins.getByRole("listitem").first().getByRole("link").textContent())!;
  await expect(wins.getByRole("button", {name: /Najviše pobjeda/})).toContainText(`1. ${first} · ${values[0]} pobjed`);

  // Najviše partija: closed until tapped
  const partije = page.getByRole("region", {name: "Najviše partija"});
  const toggle = partije.getByRole("button", {name: /Najviše partija/});
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(partije.getByRole("listitem")).toHaveCount(0);
  await toggle.click();
  await expect(partije.getByRole("listitem")).toHaveCount(10);
  await toggle.click();
  await expect(partije.getByRole("listitem")).toHaveCount(0);
  await healthy(page);
});

test("Najviše trofeja po olimpijskom poretku, Top 3 svih vremena s Cijelim poretkom, rekordi otvaraju stol, nigdje najbrže partije, bez Najviše zvanja", async ({as, healthy}) => {
  const page = await as("player");
  await page.goto("/zajednica/kuca-slavnih");

  // trophies: gold first, then silver, then bronze (O62)
  const trophies = page.getByRole("region", {name: "Najviše trofeja"});
  await trophies.getByRole("button", {name: /Najviše trofeja/}).click();
  const medals = await trophies.getByRole("listitem").evaluateAll((rows) =>
    rows.map((r) => ["zlato", "srebro", "bronca"].map((m) => Number(r.querySelector(`[aria-label^="${m} "]`)!.getAttribute("aria-label")!.split(" ")[1])))
  );
  expect(medals.length).toBeGreaterThan(0);
  for (let i = 1; i < medals.length; i++) {
    const [a, b] = [medals[i - 1], medals[i]];
    expect(a[0] > b[0] || (a[0] === b[0] && (a[1] > b[1] || (a[1] === b[1] && a[2] >= b[2])))).toBe(true);
  }

  // a Top 3 list of all time: three teams, Cijeli poredak opens every team that has one
  const stiglje = page.getByRole("region", {name: "Najviše štiglji"});
  await stiglje.getByRole("button", {name: /Najviše štiglji/}).click();
  await expect(stiglje.getByRole("listitem")).toHaveCount(3);
  const all = stiglje.getByRole("button", {name: /^Cijeli poredak \(\d+\)$/});
  const n = Number(/\((\d+)\)/.exec((await all.textContent())!)![1]);
  expect(n).toBeGreaterThan(3);
  await all.click();
  await expect(stiglje.getByRole("listitem")).toHaveCount(n);
  // no Najviše zvanja in Kuća slavnih (the user, 20.12.)
  await expect(page.getByRole("region", {name: "Najviše zvanja"})).toHaveCount(0);
  await expect(page.getByText("Postotne liste samo za ekipe sa 100+ partija.")).toBeVisible();

  // the records of all time open their tables
  const records = page.getByRole("region", {name: "Rekordi svih vremena"});
  await records.getByRole("button", {name: /Rekordi svih vremena/}).click();
  await expect(records.getByRole("link").first()).toHaveAttribute("href", /\/(league\/\d+\/daily-standings\/table|turniri\/\d+\/stol)\/\d+$/);
  // no fastest partija anywhere: a partija can be written in afterwards in a few minutes (the user, 20.12., DECISIONS 191)
  await expect(records.getByRole("link", {name: /^Najbrža partija/})).toHaveCount(0);
  await expect(page.getByRole("region", {name: "Najbrži"})).toHaveCount(0);
  await healthy(page);
});

test("gost na Kući slavnih ide na prijavu", async ({as}) => {
  const guest = await as("guest");
  await guest.goto("/zajednica/kuca-slavnih");
  await expect(guest).toHaveURL(/\/login\?next=%2Fzajednica%2Fkuca-slavnih$/);
});
