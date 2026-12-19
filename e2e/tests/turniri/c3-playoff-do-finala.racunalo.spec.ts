// C3 · A Playoff from the draw to the final (DECISIONS 184; FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md §7): 6 teams of the
// test's own, the 1/4 finala of 1 game, the 1/2 finala and the final to 2 wins, the match for 3rd place of 1, the
// organizer publishing every round. The organizer's Kola: Složi ždrijeb draws the bracket of 8 with 2 free passes, Novi
// ždrijeb draws it again, Objavi kolo starts it; each next round waits as a draft for Objavi kolo. The tables are
// played through the scorepad's routes, the stronger team (earlier in the test's order) winning every game. At the end
// Poredak is the final standings with the 1/4 finala's losers sharing 5th, and Završeni turniri says 5th to both.
import type {Page} from "@playwright/test";
import {addTeams, day, expect, koloTables, markArrived, pickTeams, setSignUps, test} from "../../helpers/c3";
import {playByStrength} from "../../helpers/turnir";

const kola = (page: Page, id: number, kolo: number) => page.goto(`/turniri/${id}/upravljanje?view=kola&kolo=${kolo}`);
const BYE = 0;

test("Playoff od ždrijeba do finala: Složi ždrijeb, Novi ždrijeb, Objavi kolo za svaku rundu, mečevi do većine i konačni poredak s dijeljenim 5. mjestom", async ({as, admin: a, db, tournaments, healthy}) => {
  test.setTimeout(240_000);
  const teams = await pickTeams(db, 6, {phones: 6});
  const strength = teams.map((x) => x.id);
  const play = playByStrength(a, strength);
  const stronger = (x: number, y: number) => (strength.indexOf(x) < strength.indexOf(y) ? x : y);
  const weaker = (x: number, y: number) => (stronger(x, y) === x ? y : x);
  const t = await tournaments.make({
    name: "C3 · Playoff do finala",
    date: day(),
    rounds: 0,
    max_teams: 8,
    format: "PLAYOFF",
    playoff_size: null,
    repechage: false,
    repechage_fee: 0,
    playoff_best_of: [1, 1, 1, 3, 3],
    third_place_best_of: 1,
  });
  await addTeams(a, t.id, teams);
  await markArrived(a, t.id, teams);
  await setSignUps(a, t.id, false);

  // Složi ždrijeb: the bracket of 8, its 1/4 finala 2 tables and 2 free passes
  const page = await as("admin");
  await kola(page, t.id, 1);
  await expect(page.getByText("Kolo 1 je ždrijeb u kostur. 6 ekipa je potvrdilo dolazak: kostur 8, 2 stola i 2 slobodna prolaza.", {exact: false})).toBeVisible();
  await page.getByRole("button", {name: "Složi ždrijeb"}).click();
  await expect(page.getByRole("heading", {name: "Skica 1/4 finala"})).toBeVisible();
  await expect(page.getByText("6 ekipa je potvrdilo dolazak: kostur 8, 2 stola i 2 slobodna prolaza iz ždrijeba.", {exact: false})).toBeVisible();
  const first = await koloTables(db, t.id, 1);
  expect(first.map((r) => r.status)).toEqual(["DRAFT", "DRAFT", "DRAFT", "DRAFT"]);
  expect(first.filter((r) => r.team2_id === BYE)).toHaveLength(2);
  expect((await db.tournament.findUniqueOrThrow({where: {tournament_id: t.id}})).playoff_size).toBe(8);
  // Novi ždrijeb: a new draft of the same bracket (new tables), every team in it once
  await page.getByRole("button", {name: "Novi ždrijeb"}).click();
  await expect.poll(async () => (await koloTables(db, t.id, 1)).every((r) => !first.some((f) => f.id === r.id))).toBe(true);
  const quarter = await koloTables(db, t.id, 1);
  expect(quarter).toHaveLength(4);
  expect(quarter.flatMap((r) => [r.team1_id, r.team2_id]).filter((id) => id !== BYE).sort((x, y) => x - y)).toEqual([...strength].sort((x, y) => x - y));
  await page.getByRole("button", {name: "Objavi kolo"}).click();
  await expect.poll(async () => (await koloTables(db, t.id, 1)).every((r) => r.status === "PUBLISHED")).toBe(true);
  expect((await db.tournament.findUniqueOrThrow({where: {tournament_id: t.id}})).started_at).not.toBeNull();
  await healthy(page);

  // the 1/4 finala played (1 game each): the 1/2 finala waits as a draft of 3 games, the winners and the free passes
  const real = quarter.filter((r) => r.team2_id !== BYE);
  for (const r of real) await play(r, 1);
  const quarterLosers = real.map((r) => weaker(r.team1_id, r.team2_id));
  const semis = await koloTables(db, t.id, 2);
  expect(semis.map((r) => [r.status, r.matches_per_round, r.majority])).toEqual([
    ["DRAFT", 3, true],
    ["DRAFT", 3, true],
  ]);
  expect(semis.flatMap((r) => [r.team1_id, r.team2_id]).sort((x, y) => x - y)).toEqual(strength.filter((id) => !quarterLosers.includes(id)).sort((x, y) => x - y));
  await kola(page, t.id, 2);
  await expect(page.getByRole("heading", {name: "Skica 1/2 finala"})).toBeVisible();
  await page.getByRole("button", {name: "Objavi kolo"}).click();
  await expect.poll(async () => (await koloTables(db, t.id, 2)).every((r) => r.status === "PUBLISHED")).toBe(true);

  // the 1/2 finala to 2 wins: the final and the match for 3rd place wait as a draft
  for (const r of semis) await play(r, 2);
  const last = await koloTables(db, t.id, 3);
  const final = last.find((r) => r.bracket_slot === 1)!;
  const third = last.find((r) => r.bracket_slot === 2)!;
  const finalists = semis.map((r) => stronger(r.team1_id, r.team2_id));
  const semiLosers = semis.map((r) => weaker(r.team1_id, r.team2_id));
  expect([final.team1_id, final.team2_id].sort((x, y) => x - y)).toEqual([...finalists].sort((x, y) => x - y));
  expect([third.team1_id, third.team2_id].sort((x, y) => x - y)).toEqual([...semiLosers].sort((x, y) => x - y));
  expect([final.status, final.matches_per_round, third.status, third.matches_per_round]).toEqual(["DRAFT", 3, "DRAFT", 1]);
  await kola(page, t.id, 3);
  await page.getByRole("button", {name: "Objavi kolo"}).click();
  await expect.poll(async () => (await koloTables(db, t.id, 3)).every((r) => r.status === "PUBLISHED")).toBe(true);
  await play(final, 2);
  await play(third, 1);

  // over: 1st and 2nd from the final, 3rd and 4th from the match for 3rd place, the 1/4 finala's losers 5th both
  const places = [stronger(finalists[0], finalists[1]), weaker(finalists[0], finalists[1]), stronger(semiLosers[0], semiLosers[1]), weaker(semiLosers[0], semiLosers[1])];
  const results = (await (await a.get(`/api/tournaments/${t.id}/results`)).json()) as {phase: string; standings: {team_id: number; place?: number | null}[]};
  expect(results.phase).toBe("finished");
  expect(results.standings.slice(0, 4).map((s) => s.team_id)).toEqual(places);
  expect(results.standings.map((s) => s.place)).toEqual([1, 2, 3, 4, 5, 5]);
  expect(results.standings.slice(4).map((s) => s.team_id).sort((x, y) => x - y)).toEqual([...quarterLosers].sort((x, y) => x - y));
  await page.goto(`/turniri/${t.id}/upravljanje?view=poredak`);
  await expect(page.getByText("Konačni poredak")).toBeVisible();
  const top = page.getByRole("region", {name: "Finale i za 3. mjesto"}).getByRole("listitem");
  await expect(top).toHaveCount(4);
  const name = (id: number) => teams.find((x) => x.id === id)!.name;
  for (const [i, id] of places.entries()) await expect(top.nth(i)).toContainText(name(id));
  const fifth = page.getByRole("region", {name: "Poraženi u 1/4 finala"}).getByRole("listitem");
  await expect(fifth).toHaveCount(2);
  for (const i of [0, 1]) await expect(fifth.nth(i)).toHaveAttribute("data-place", "5");
  await healthy(page);

  // both 1/4 finala losers: 5th in Završeni turniri
  for (const id of quarterLosers) {
    const player = await as(teams.find((x) => x.id === id)!.phone!);
    await player.goto("/turniri/zavrseni");
    await expect(player.getByRole("link").filter({hasText: t.name}).getByLabel("Vaše mjesto: 5.")).toBeVisible();
    await healthy(player);
  }
});
