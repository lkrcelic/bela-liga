// C3 · Playoff (the format without the Swiss) for the organizer on the computer (DECISIONS 181; canvas Format turnira
// PO1, PO1b, PO2, PO7; FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md §5):
// - Novi turnir picks Playoff: no Broj kola, no Ekipa u playoffu, Repasaž Da locked, Meč za 3. mjesto an option, the
//   games of 5 rounds and of the match for 3rd place; Vremenska simulacija follows Broj ekipa (16 at first, never stored)
//   and Pogledaj kostur draws the bracket for it; the tournament is stored without Broj kola and without a bracket size.
// - Kola before the draw: the bracket planned from the teams here and Složi ždrijeb. The seeded "Playoff · ždrijeb"
//   (tomorrow): Kolo 1 drawn, its free passes, Novi ždrijeb, and Objavi kolo waiting for the day.
// - Poredak: the seeded "Playoff u tijeku" with the teams still in and the ones out of the 1/4 finala, and "Playoff
//   završen" with the 1/4 finala's losers sharing 5th.
// Složi ždrijeb and Novi ždrijeb pressed, and the tournament played to its end: c3-playoff-do-finala.racunalo.spec.ts.
import type {Page} from "@playwright/test";
import {addTeams, day, expect, fillOrganizerPhone, markArrived, pickTeams, test} from "../../helpers/c3";

const games = (page: Page, round: string) => page.getByRole("group", {name: round}).locator("output");

test("Novi turnir s Playoffom: bez Broja kola, meč za 3. mjesto po izboru, Vremenska simulacija i Pogledaj kostur; spremljen bez kostura", async ({as, db, tournaments, healthy}) => {
  test.setTimeout(120_000);
  void tournaments;
  const name = "C3 · Playoff iz obrasca";
  const page = await as("admin");
  await page.goto("/turniri/novi");
  await page.getByRole("textbox", {name: "Naziv turnira"}).fill(name);
  await page.getByRole("textbox", {name: "Datum"}).fill(day(20));
  await fillOrganizerPhone(page, "+385 91 000 0001");

  const formats = page.getByRole("radiogroup", {name: "Format turnira"});
  await formats.getByRole("radio", {name: /^Playoff Samo eliminacija/}).click();
  await expect(formats.getByRole("radio", {name: /^Playoff Samo eliminacija/})).toBeChecked();
  // the bracket is every team that comes: no Broj kola, no Partija po kolu, no Ekipa u playoffu (PO1)
  await expect(page.getByRole("spinbutton", {name: "Broj kola"})).toHaveCount(0);
  await expect(page.getByRole("radiogroup", {name: "Partija po kolu"})).toHaveCount(0);
  await expect(page.getByRole("radiogroup", {name: "Ekipa u playoffu"})).toHaveCount(0);
  await expect(page.getByText(/^U kosturu su sve ekipe koje dođu, najmanje 4\./)).toBeVisible();
  // a Playoff starts without a repasaž; Da can be picked since package 9 (DECISIONS 198)
  const repasaz = page.getByRole("radiogroup", {name: "Repasaž"});
  await expect(repasaz.getByRole("radio", {name: "Ne"})).toBeChecked();
  await expect(repasaz.getByRole("radio", {name: "Da"})).toBeEnabled();
  // the games: 5 rows and the match for 3rd place, played by default
  for (const [round, n] of [["Ranije runde", "1"], ["1/8 finala", "1"], ["1/4 finala", "3"], ["1/2 finala", "3"], ["Finale", "5"], ["Za 3. mjesto", "3"]]) await expect(games(page, round)).toHaveText(n);
  const third = page.getByRole("radiogroup", {name: "Meč za 3. mjesto"});
  await expect(third.getByRole("radio", {name: "Da"})).toBeChecked();
  await third.getByRole("radio", {name: "Ne"}).click();
  await expect(page.getByRole("group", {name: "Za 3. mjesto"})).toHaveCount(0);
  await expect(page.getByText("Poraženi u 1/2 finala dijele 3. mjesto.")).toBeVisible();
  await third.getByRole("radio", {name: "Da"}).click();
  await page.getByRole("button", {name: "Povećaj: Finale"}).click();
  await expect(games(page, "Finale")).toHaveText("7");

  // Vremenska simulacija: 16 teams while nobody signed up; 13: a bracket of 16 with 3 free passes, 4 Kolos
  const sim = page.getByRole("region", {name: "Vremenska simulacija"});
  const teams = sim.getByRole("textbox", {name: "Broj ekipa"});
  await expect(teams).toHaveValue("16");
  await expect(sim.getByText("Kostur 16 · 4 kola")).toBeVisible();
  await teams.fill("13");
  await expect(sim.getByText("Kostur 16, 3 slobodna prolaza · 4 kola")).toBeVisible();
  const rows = sim.getByRole("table", {name: "Kola playoffa"}).getByRole("row");
  await expect(rows).toHaveCount(4);
  await expect(rows.nth(0)).toHaveText(/^Kolo 1\s*1\/8 finala\s*5 stolova · 3 prolaza\s*1 partija$/);
  await expect(rows.nth(3)).toHaveText(/^Kolo 4\s*Finale · Za 3\. mjesto\s*2 stola\s*do 4 · do 2$/);
  await expect(sim.getByText(/^≈ \d+ h( \d+ min)?$/)).toBeVisible();
  await expect(sim.getByText(/^Početak 10:00, kraj oko \d{1,2}:\d\d$/)).toBeVisible();
  await expect(sim.getByText("najkasnije u 8:00")).toBeVisible();

  // Pogledaj kostur: the bracket for 13 before the draw, the number changes there too
  await sim.getByRole("button", {name: "Pogledaj kostur"}).click();
  const bracket = page.getByRole("dialog", {name: "Kostur za 13 ekipa"});
  await expect(bracket).toBeVisible();
  const first = bracket.getByRole("region", {name: "Kolo 1 · 1/8 finala"});
  await expect(first.getByText("slobodan prolaz")).toHaveCount(3);
  await expect(bracket.getByRole("region", {name: "Kolo 2 · 1/4 finala"}).getByText("Ekipa sa slobodnim prolazom")).toHaveCount(3);
  await expect(bracket.getByRole("region", {name: "Kolo 4 · Finale"}).getByText("Za 3. mjesto · do 2 pobjede")).toBeVisible();
  // its name follows the number (14, 15 …), so the clicks go to the one dialog open
  for (let i = 0; i < 4; i++) await page.getByRole("dialog").getByRole("button", {name: "Više ekipa"}).click();
  await expect(page.getByRole("dialog", {name: "Kostur za 17 ekipa"}).getByRole("region", {name: "Kolo 1 · 1/16 finala"})).toBeVisible();
  await page.getByRole("dialog", {name: "Kostur za 17 ekipa"}).getByRole("button", {name: "Zatvori"}).click();
  await expect(sim.getByText("Kostur 32, 15 slobodnih prolaza · 5 kola")).toBeVisible();

  // Iduća kola: Automatski is allowed without a repasaž; Prijave tijekom cijelog turnira only for Švicarac
  await expect(page.getByRole("radiogroup", {name: "Iduća kola"}).getByRole("radio", {name: "Automatski"})).toBeEnabled();
  await expect(page.getByRole("radiogroup", {name: "Prijave"}).getByRole("radio", {name: "Cijeli turnir"})).toBeDisabled();
  await healthy(page);

  // stored without Broj kola and without a bracket size (the draw writes it), the 17 of the simulation nowhere
  await page.getByRole("button", {name: "Kreiraj turnir"}).click();
  await expect.poll(() => db.tournament.count({where: {tournament_name: name}})).toBe(1);
  const t = await db.tournament.findFirstOrThrow({where: {tournament_name: name}});
  expect([t.format, t.rounds, t.playoff_size, t.repechage, t.playoff_best_of, t.third_place_best_of]).toEqual(["PLAYOFF", 0, null, false, [1, 1, 3, 3, 7], 3]);
  // the tournament's page says how the bracket comes
  const guest = await as("guest");
  await guest.goto(`/turniri/${t.tournament_id}`);
  const about = guest.getByRole("region", {name: "O turniru"});
  await expect(about).toContainText("Playoff · kostur prema broju ekipa");
  await expect(about).toContainText("U kosturu su sve ekipe koje dođu, najmanje 4");
  await healthy(guest);
});

test("Kola prije ždrijeba: kostur prema ekipama koje su tu i Složi ždrijeb; izvučena skica sa slobodnim prolazima, Novi ždrijeb i Objavi kolo", async ({as, admin: a, db, world, tournaments, healthy}) => {
  // a Playoff of today with 5 teams here: the bracket of 8 planned, 1 table and 3 free passes
  const teams = await pickTeams(db, 5);
  const t = await tournaments.make({name: "C3 · Playoff prije ždrijeba", date: day(), rounds: 0, max_teams: 8, format: "PLAYOFF", playoff_size: null, repechage: false, repechage_fee: 0, playoff_best_of: [1, 1, 3, 3, 5], third_place_best_of: 3});
  await addTeams(a, t.id, teams);
  await markArrived(a, t.id, teams);
  const page = await as("admin");
  await page.goto(`/turniri/${t.id}/upravljanje?view=kola`);
  await expect(page.getByText("Kolo 1 je ždrijeb u kostur. 5 ekipa je potvrdilo dolazak: kostur 8, 1 stol i 3 slobodna prolaza. Slobodne prolaze daje ždrijeb, nasumično.")).toBeVisible();
  await expect(page.getByRole("button", {name: "Složi ždrijeb"})).toBeEnabled();
  // the Kolos to come are the bracket's rounds
  await expect(page.getByRole("tablist", {name: "Kola turnira"}).getByRole("tab")).toHaveText(["1/4", "1/2", "F"]);
  await healthy(page);

  // the seed's draw for tomorrow, waiting as a draft: the 6 teams signed up, 2 tables and 2 free passes; Objavi kolo
  // waits for the tournament's day (DECISIONS 175)
  const draw = world.tournaments.knockoutDraw.id;
  await page.goto(`/turniri/${draw}/upravljanje?view=kola&kolo=1`);
  await expect(page.getByRole("heading", {name: "Skica 1/4 finala"})).toBeVisible();
  await expect(page.getByText("6 ekipa je prijavljeno: kostur 8, 2 stola i 2 slobodna prolaza iz ždrijeba. Novi ždrijeb složi parove i slobodne prolaze ponovo, nasumično.")).toBeVisible();
  await expect(page.getByRole("list", {name: /^1\/4 finala: 4 stola$/}).getByText("Slobodan prolaz")).toHaveCount(2);
  await expect(page.getByRole("button", {name: "Novi ždrijeb"})).toBeEnabled();
  await expect(page.getByRole("button", {name: "Objavi kolo"})).toBeDisabled();
  expect((await db.tournament.findUniqueOrThrow({where: {tournament_id: draw}})).playoff_size).toBe(8);
  await healthy(page);
});

test("Poredak Playoffa: dok traje, kostur s 1/4 finala uživo i rundama koje dolaze; na kraju poraženi u 1/4 finala dijele 5. mjesto", async ({as, db, world, healthy}) => {
  const page = await as("admin");
  // being played: the bracket (DECISIONS 182), the 1/4 finala's table 2 live and table 3 over, the 1/2 finala to come
  const live = world.tournaments.knockoutLive.id;
  const quarter = await db.round.findMany({where: {tournamentRounds: {some: {tournament_id: live}}, round_number: 1}, orderBy: {bracket_slot: "asc"}, include: {team1: true, team2: true}});
  const [t2, t3] = [quarter.find((r) => r.bracket_slot === 2)!, quarter.find((r) => r.bracket_slot === 3)!];
  await page.goto(`/turniri/${live}/upravljanje?view=poredak`);
  const map = page.getByRole("region", {name: "Kostur"});
  const quarters = map.getByRole("list", {name: "1/4 finala"});
  await expect(quarters.getByRole("group", {name: new RegExp(`^1/4 finala · stol 2: ${t2.team1.team_name} 0, ${t2.team2.team_name} 0, uživo$`)})).toBeVisible();
  await expect(quarters.getByRole("group", {name: new RegExp(`^1/4 finala · stol 3: .*, završeno$`)})).toBeVisible();
  const winner3 = t3.team1_wins > t3.team2_wins ? t3.team1 : t3.team2;
  // the 1/2 finala to come: place 2 has table 3's winner through, place 1 waits for table 2's winner
  await expect(map.getByRole("list", {name: "1/2 finala"}).getByRole("group", {name: new RegExp(`^1/2 finala · stol 2: .*${winner3.team_name}`)})).toBeVisible();
  await expect(page.getByRole("region", {name: "U igri"})).toHaveCount(0);
  await healthy(page);

  // over: 1–4 from the final and the match for 3rd place, the 1/4 finala's two losers 5th both
  const done = world.tournaments.knockoutDone.id;
  await page.goto(`/turniri/${done}/upravljanje?view=poredak`);
  await expect(page.getByText("Konačni poredak")).toBeVisible();
  const top = page.getByRole("region", {name: "Finale i za 3. mjesto"}).getByRole("listitem");
  await expect(top).toHaveCount(4);
  for (const [i, p] of ["1.", "2.", "3.", "4."].entries()) await expect(top.nth(i)).toHaveAttribute("data-place", p.replace(".", ""));
  await expect(top.nth(0)).toContainText(/Finale \d:\d$/);
  await expect(top.nth(2)).toContainText(/Za 3\. mjesto \d:\d$/);
  const fifth = page.getByRole("region", {name: "Poraženi u 1/4 finala"}).getByRole("listitem");
  await expect(fifth).toHaveCount(2);
  for (const i of [0, 1]) await expect(fifth.nth(i)).toHaveAttribute("data-place", "5");
  await healthy(page);
});

test("Playoff preko cijelog ekrana: cijeli kostur, pa + i − kroz tri razine; samo aktivna runda u dva stupca s mečem u koji ide pobjednik (PO4–PO4c)", async ({as, world, healthy}) => {
  const page = await as("admin");
  const id = world.tournaments.knockoutLive.id;
  await page.goto(`/turniri/${id}/upravljanje?view=kola&kolo=1`);
  await page.getByRole("button", {name: "Preko cijelog ekrana"}).click();
  const screen = page.getByRole("dialog");
  const tree = screen.getByRole("region", {name: "Playoff"});
  const zoom = tree.getByRole("group", {name: "Zum kostura"});
  await expect(zoom).toHaveText("Cijeli kostur");
  await expect(zoom.getByRole("button", {name: "Manje"})).toBeDisabled();
  await expect(tree.getByRole("heading", {level: 3})).toHaveText(["1/4 finala", "1/2 finala", "Finale", "Za 3. mjesto"]);
  // a bracket of 8 has three rounds: the active one with its neighbours is all of it
  await zoom.getByRole("button", {name: "Više"}).click();
  await expect(zoom).toHaveText("1/4 finala – Finale");
  // the 1/4 finala alone, in two columns; beside each match the 1/2 finala's table its winner goes to
  await zoom.getByRole("button", {name: "Više"}).click();
  await expect(zoom).toHaveText("1/4 finala");
  await expect(zoom.getByRole("button", {name: "Više"})).toBeDisabled();
  await expect(tree.getByRole("list", {name: "1/4 finala"})).toHaveCount(2);
  await expect(tree.getByRole("list", {name: "1/4 finala"}).first().getByRole("group")).toHaveCount(2);
  // tables 1 and 2 (the first column) go to the 1/2 finala's table 1, tables 3 and 4 to its table 2
  const circles = (i: number) => tree.getByRole("list", {name: "1/4 finala"}).nth(i).locator('[aria-label^="pobjednik ide u"]').evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  expect(await circles(0)).toEqual(["pobjednik ide u 1/2 finala, stol 1", "pobjednik ide u 1/2 finala, stol 1"]);
  expect(await circles(1)).toEqual(["pobjednik ide u 1/2 finala, stol 2", "pobjednik ide u 1/2 finala, stol 2"]);
  await zoom.getByRole("button", {name: "Manje"}).click();
  await zoom.getByRole("button", {name: "Manje"}).click();
  await expect(zoom).toContainText("Cijeli kostur");
  await healthy(page);
});
