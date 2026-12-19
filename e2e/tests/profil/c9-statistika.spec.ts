// C9 · Statistika ekipe on the phone (STATISTIKA_PLAN.md package 1, canvas Ekipa · redizajn S1, S2): the Statistika box
// on the team page, six sections closed on entry with their summaries (O72), Rezultati from the database, Adut with
// Graf hrabrosti, and under 20 partije with hands only Rezultati and what is still missing (O60). Reads only.
import {expect, test} from "../../helpers/fixtures";
import {belaPartijeOf, settledTeam} from "../../helpers/stats";

test("Statistika: boks na ekipi otvara šest sekcija, zatvorene sa sažetkom; Rezultati iz baze, Adut s grafom hrabrosti", async ({as, db, healthy}) => {
  const t = await settledTeam(db, 40);
  expect(t, "the generated world has a team with 40+ settled partije").toBeTruthy();
  const page = await as("player");
  await page.goto(`/teams/${t.team}`);
  await page.getByRole("navigation", {name: "Ekipa"}).getByRole("link", {name: /^Statistika Ukupno, kroz sva natjecanja/}).click();
  await expect(page).toHaveURL(new RegExp(`/teams/${t.team}/statistika$`));
  await expect(page.getByRole("heading", {name: "Statistika"})).toBeVisible();

  // six sections, every one closed with its summary
  const sections = ["Rezultati", "Adut", "Zvanja", "Štiglje", "Tempo", "Rekordi ekipe"];
  for (const name of sections) await expect(page.getByRole("region", {name}).getByRole("button", {expanded: false})).toBeVisible();
  const lost = t.partije - t.won;
  await expect(page.getByRole("region", {name: "Rezultati"})).toContainText(`${t.won} – ${lost}`);

  // Rezultati opens: partije and P – I from the database, the form's partije open their table
  const rez = page.getByRole("region", {name: "Rezultati"});
  await rez.getByRole("button", {expanded: false}).click();
  await expect(rez.getByRole("group", {name: "Partije", exact: true})).toContainText(String(t.partije));
  await expect(rez.getByRole("group", {name: "Pobjede – porazi"})).toContainText(`${t.won} – ${lost}`);
  const form = rez.getByRole("list", {name: "Forma: zadnjih 10 partija"}).getByRole("link");
  await expect(form.first()).toHaveAttribute("href", /\/(league\/\d+\/daily-standings\/table|turniri\/\d+\/stol)\/\d+$/);

  // Adut: the three rates with their averages, and Graf hrabrosti with the team on it
  const adut = page.getByRole("region", {name: "Adut"});
  await adut.getByRole("button", {expanded: false}).click();
  for (const item of ["Zovete", "Prođete", "Srušite"]) await expect(adut.getByRole("group", {name: item, exact: true})).toContainText(/\d+ %.*prosjek \d+ %/);
  await expect(adut.getByRole("img", {name: /^Graf hrabrosti: vi zovete/})).toBeVisible();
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
  await expect(page.getByRole("region", {name: "Rezultati"}).getByRole("button", {expanded: true})).toBeVisible();
  const lock = page.getByRole("region", {name: "Statistika nakon 20 partija"});
  await expect(lock.getByRole("progressbar", {name: "Odigrane partije s igrama"})).toHaveAttribute("aria-valuenow", String(20 - left));
  await expect(lock).toContainText(`Još ${left} partij`);
  for (const name of ["Adut", "Zvanja", "Štiglje", "Tempo", "Rekordi ekipe"]) await expect(page.getByRole("region", {name})).toHaveCount(0);
  await healthy(page);
});
