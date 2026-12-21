// C9 · Statistika ekipe on the phone (STATISTIKA_PLAN.md package 1, canvas Ekipa · redizajn S1, S2): the Statistika box
// on the team page, six sections closed on entry with their summaries (O72), Rezultati from the database, Adut with
// Graf hrabrosti, and under 20 partije with hands only Rezultati and what is still missing (O60). Reads only.
import {expect, test} from "../../helpers/fixtures";
import {belaPartijeOf, settledTeam} from "../../helpers/stats";

test("Statistika: boks na ekipi otvara plavi brojač ekipe i šest sekcija, zatvorene sa sažetkom; Rezultati iz baze, Adut u jednom retku i s grafom hrabrosti, Štiglje bez broja partija", async ({as, db, healthy}) => {
  const t = await settledTeam(db, 40);
  expect(t, "the generated world has a team with 40+ settled partije").toBeTruthy();
  const page = await as("player");
  await page.goto(`/teams/${t.team}`);
  await page.getByRole("navigation", {name: "Ekipa"}).getByRole("link", {name: /^Statistika Ukupno, kroz sva natjecanja/}).click();
  await expect(page).toHaveURL(new RegExp(`/teams/${t.team}/statistika$`));
  await expect(page.getByRole("heading", {name: "Statistika"})).toBeVisible();

  // the blue counter on top, as Kuća slavnih's for this team (DECISIONS 206, 208): its partije from the database as the
  // big number, the competitions it played under it, then five tiles
  const counter = page.getByRole("region", {name: "Brojač ekipe"});
  await expect(counter.getByRole("group", {name: new RegExp(`^${t.partije} partij[ae]$`)})).toBeVisible();
  await expect(counter.getByText(/^u \d+ (ligi|lige|liga|turniru|turnira)/)).toBeVisible();
  const tiles = counter.getByRole("listitem");
  await expect(tiles).toHaveCount(5);
  await expect(tiles.nth(4)).toHaveText(/^\d+ hkartanja$/);

  // six sections, every one closed with its summary
  const sections = ["Rezultati", "Adut", "Zvanja", "Štiglje", "Tempo", "Rekordi ekipe"];
  for (const name of sections) await expect(page.getByRole("region", {name}).getByRole("button", {expanded: false})).toBeVisible();
  const lost = t.partije - t.won;
  await expect(page.getByRole("region", {name: "Rezultati"})).toContainText(`${t.won} – ${lost}`);

  // Rezultati opens: partije and P – I from the database, the form's partije open their table
  const rez = page.getByRole("region", {name: "Rezultati"});
  await rez.getByRole("button", {expanded: false}).click();
  // partije and points are in the blue counter, not in Rezultati (DECISIONS 206)
  await expect(rez.getByRole("group", {name: "Partije", exact: true})).toHaveCount(0);
  await expect(rez.getByRole("group", {name: "Ukupno bodova"})).toHaveCount(0);
  await expect(rez.getByRole("group", {name: "Pobjede – porazi"})).toContainText(`${t.won} – ${lost}`);
  const form = rez.getByRole("list", {name: "Forma: zadnjih 10 partija"}).getByRole("link");
  await expect(form.first()).toHaveAttribute("href", /\/(league\/\d+\/daily-standings\/table|turniri\/\d+\/stol)\/\d+$/);

  // Adut: its grey summary on one line, its font smaller as the screen needs (DECISIONS 206)
  const adut = page.getByRole("region", {name: "Adut"});
  const summary = adut.getByText(/^Zovete \d+ % · prođete \d+ % · srušite \d+ %$/);
  await expect(summary).toBeVisible();
  const lineHeight = await summary.evaluate((e) => parseFloat(getComputedStyle(e).lineHeight) || parseFloat(getComputedStyle(e).fontSize) * 1.5);
  expect((await summary.boundingBox())!.height).toBeLessThan(lineHeight * 1.5);
  // and whole: smaller if it has to be, not cut off with "…"
  expect(await summary.evaluate((e) => (e.parentElement as HTMLElement).scrollWidth <= (e.parentElement as HTMLElement).clientWidth + 1)).toBe(true);
  // Adut: the three rates with their averages, and Graf hrabrosti with the team on it
  await adut.getByRole("button", {expanded: false}).click();
  for (const item of ["Zovete", "Prođete", "Srušite"]) await expect(adut.getByRole("group", {name: item, exact: true})).toContainText(/\d+ %.*prosjek \d+ %/);
  // the points rows: with and without calling, not the game-only ones (DECISIONS 226)
  for (const item of ["Bodovi kad zovete", "Bodovi kad ne zovete"]) await expect(adut.getByRole("group", {name: item, exact: true})).toContainText(/\d+.*prosjek \d+/);
  await expect(adut.getByRole("group", {name: /^Bodovi igre/})).toHaveCount(0);
  await expect(adut.getByRole("img", {name: /^Graf hrabrosti: vi zovete/})).toBeVisible();

  // Štiglje and Zvanja without "u N partija" lines (DECISIONS 206)
  for (const name of ["Štiglje", "Zvanja"]) {
    const sec = page.getByRole("region", {name});
    await sec.getByRole("button", {expanded: false}).click();
    await expect(sec.getByRole("group").first()).toBeVisible();
    await expect(sec).not.toContainText(/u \d+ partij/);
  }
  await healthy(page);
});

test("Statistika ispod 20 partija s igrama: samo Rezultati i koliko još treba; boks na ekipi kaže isto", async ({as, world, db, healthy}) => {
  const team = world.teams.newcomer;
  // the threshold counts partije with hands (O60), from the database
  const left = 20 - (await belaPartijeOf(db, team.id));
  expect(left).toBeGreaterThan(0);
  const page = await as("player");
  await page.goto(`/teams/${team.id}`);
  const box = page.getByRole("navigation", {name: "Ekipa"}).getByRole("link", {name: new RegExp(`^Statistika Statistika nakon 20 partija · još ${left}$`)});
  await expect(box).toBeVisible();
  await box.click();
  // every section closed on entry, Rezultati too (DECISIONS 208)
  await expect(page.getByRole("region", {name: "Rezultati"}).getByRole("button", {expanded: false})).toBeVisible();
  // the blue counter is there under 20 partije too (DECISIONS 206)
  await expect(page.getByRole("region", {name: "Brojač ekipe"}).getByRole("listitem")).toHaveCount(5);
  const lock = page.getByRole("region", {name: "Statistika nakon 20 partija"});
  await expect(lock.getByRole("progressbar", {name: "Odigrane partije s igrama"})).toHaveAttribute("aria-valuenow", String(20 - left));
  await expect(lock).toContainText(`Još ${left} partij`);
  for (const name of ["Adut", "Zvanja", "Štiglje", "Tempo", "Rekordi ekipe"]) await expect(page.getByRole("region", {name})).toHaveCount(0);
  await healthy(page);
});
