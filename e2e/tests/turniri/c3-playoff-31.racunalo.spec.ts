// C3 · A Playoff of 31 teams, played as a real tournament night goes (DECISIONS 174, 181, 184, 189, 198): a bracket of
// 32 with one free pass, not the even 8 or 16 of the other specs. The tables are played through the scorepad's
// routes, the stronger team (earlier in the test's order) winning unless the test says otherwise. Expected values are
// worked out here from the tables as they were played and the rules (DECISIONS 174 for the plain Playoff, PR8/PR8b and
// DECISIONS 186 for the repasaž), not read from the app's standings.
// - Playoff: 32 signed up, one never comes, so the draw makes the bracket of 31; in the 1/16 finala a team doesn't come
//   to its table (Ne, nisu došli), and a result typed wrong gives the table to the wrong team, corrected after the
//   1/8 finala's draft is made; a team that won its 1/8 finala goes home, so its 1/4 finala opponent has a free pass.
//   The final standings: the final and the match for 3rd place, then by the round, the team that didn't come last.
// - Playoff s repasažom do 1/4: nine of the 1/16 finala's fifteen losers pay (one at the bar in Prijave), one pays and
//   changes its mind, one asks after Kolo 2 is out and is refused; five of the 1/8 finala's losers pay and one of them
//   goes home before its Repasaž; a team doesn't come to its Repasaž 2 table; three of the 1/4 finala's losers pay; a
//   1/2 finala's loser can't buy one. Repasaž runs six rounds next to the main bracket, with free passes where the
//   number is odd, and its winner plays Veliko finale. The final standings by group: Veliko finale, the main final's
//   and the 1/2 finala's losers, then the rounds of Repasaž, then the teams without a repasaž.
import type {Page} from "@playwright/test";
import {addTeams, day, expect, koloTables, koloOutFor, markArrived, pickTeams, setSignUps, test, type Admin} from "../../helpers/c3";
import type {Db} from "../../helpers/db";
import {publishKolo, setRepechage, stageOf} from "../../helpers/repasaz";
import {correctHand, knockoutCup, playByStrength} from "../../helpers/turnir";

const BYE = 0;
type Table = Awaited<ReturnType<typeof koloTables>>[number];
const kola = (page: Page, id: number, kolo: number) => page.goto(`/turniri/${id}/upravljanje?view=kola&kolo=${kolo}`);
const prijave = (page: Page, id: number) => page.goto(`/turniri/${id}/upravljanje?view=prijave`);
const real = (r: Table) => r.team1_id !== BYE && r.team2_id !== BYE;
const majority = (bestOf: number) => Math.floor(bestOf / 2) + 1;
// a closed table's winner and loser by its games; a free pass's winner is its team
const winnerOf = (r: Table) => (!real(r) ? (r.team1_id === BYE ? r.team2_id : r.team1_id) : r.team1_wins > r.team2_wins ? r.team1_id : r.team2_id);
const loserOf = (r: Table) => (r.team1_wins > r.team2_wins ? r.team2_id : r.team1_id);
const seated = (rs: Table[]) => rs.flatMap((r) => [r.team1_id, r.team2_id]).filter((x) => x !== BYE);
const sorted = (ids: number[]) => [...ids].sort((x, y) => x - y);

// The organizer's Objavi kolo in Kola, then every table of it published
async function publishInKola(page: Page, db: Db, id: number, kolo: number) {
  await kola(page, id, kolo);
  await page.getByRole("button", {name: "Objavi kolo"}).click();
  await expect.poll(async () => (await koloTables(db, id, kolo)).every((r) => r.status === "PUBLISHED")).toBe(true);
}

// Ne, nisu došli from a player of the team at the table, 10 minutes after the Kolo went out (the answer unlocks then)
async function noShow(api: (who: string) => Promise<Admin>, db: Db, id: number, table: Table, kolo: number, reporter: string) {
  await koloOutFor(db, id, kolo, 10);
  const res = await (await api(reporter)).post(`/api/rounds/${table.id}/attendance`, {data: {answer: "NO_SHOW"}});
  expect(res.ok(), `Ne, nisu došli: ${await res.text()}`).toBeTruthy();
  expect(((await res.json()) as {outcome: string}).outcome).toBe("NO_SHOW");
}

// The final standings' rows (Poredak's lists), each with its place
const standingRows = (page: Page) => page.getByRole("listitem").and(page.locator("[data-place]"));

// The final standings as Poredak shows them: how many rows have each place
async function expectPlaces(page: Page, id: number, counts: [number, number][]) {
  await page.goto(`/turniri/${id}/upravljanje?view=poredak`);
  await expect(page.getByText("Konačni poredak")).toBeVisible();
  await expect(standingRows(page)).toHaveCount(counts.reduce((s, [, n]) => s + n, 0));
  const shown = await standingRows(page).evaluateAll((rows) => rows.map((r) => Number(r.getAttribute("data-place"))));
  expect(counts.map(([place]) => [place, shown.filter((x) => x === place).length])).toEqual(counts);
}

test("Playoff s 31 ekipom: kostur 32 s jednim slobodnim prolazom, nedolazak, ispravak koji mijenja pobjednika, ekipa koja ode usred turnira i konačni poredak", async ({as, api, admin: a, db, tournaments, healthy}) => {
  test.setTimeout(420_000);
  const teams = await pickTeams(db, 32, {phones: 32});
  const strength = teams.map((x) => x.id);
  const team = (teamId: number) => teams.find((x) => x.id === teamId)!;
  const play = playByStrength(a, strength);
  const t = await tournaments.make({
    name: "C3 · Playoff 31 ekipa",
    date: day(),
    rounds: 0,
    max_teams: 32,
    format: "PLAYOFF",
    playoff_size: null,
    repechage: false,
    repechage_fee: 0,
    playoff_best_of: [1, 1, 3, 3, 3],
    third_place_best_of: 1,
  });
  const id = t.id;
  const tables = (kolo: number) => koloTables(db, id, kolo);
  const playKolo = async (kolo: number, skip: number[] = []) => {
    for (const r of await tables(kolo)) if (real(r) && r.open && !skip.includes(r.id)) await play(r, majority(r.matches_per_round));
  };
  // 32 signed up, the last one never comes
  await addTeams(a, id, teams);
  const missing = teams[31].id;
  await markArrived(a, id, teams.slice(0, 31));
  await setSignUps(a, id, false);

  // Kolo 1: the draw in Kola, a bracket of 32 with one free pass, then Objavi kolo
  const page = await as("admin");
  await kola(page, id, 1);
  await page.getByRole("button", {name: "Složi ždrijeb"}).click();
  await expect.poll(async () => (await tables(1)).length).toBe(16);
  await expect(page.getByText("31 ekipa je potvrdilo dolazak: kostur 32, 15 stolova i 1 slobodan prolaz iz ždrijeba.", {exact: false})).toBeVisible();
  const drawn = await tables(1);
  expect(drawn.filter(real)).toHaveLength(15);
  expect(sorted(seated(drawn))).toEqual(sorted(strength.slice(0, 31)));
  expect(seated(drawn)).not.toContain(missing);
  await page.getByRole("button", {name: "Objavi kolo"}).click();
  await expect.poll(async () => (await tables(1)).every((r) => r.status === "PUBLISHED")).toBe(true);
  await healthy(page);

  // the 1/16 finala: at one table a team doesn't come, the other tables are played, that one last
  const [absentTable, fixTable] = drawn.filter(real);
  const [present, absent] = [absentTable.team1_id, absentTable.team2_id];
  await playKolo(1, [absentTable.id]);
  await noShow(api, db, id, absentTable, 1, team(present).phone!);
  const closed = await db.round.findUniqueOrThrow({where: {id: absentTable.id}});
  expect([closed.attendance, closed.open, winnerOf(closed)]).toEqual(["NO_SHOW", false, present]);
  const gone = await db.tournamentTeam.findUniqueOrThrow({where: {tournament_id_team_id: {tournament_id: id, team_id: absent}}});
  expect([gone.excluded_reason, gone.excluded_kolo]).toEqual(["NO_SHOW", 1]);

  // the last table made the 1/8 finala's draft: the 16 winners, the free pass's team among them
  const played = await tables(1);
  expect(played.every((r) => !r.open)).toBe(true);
  await expect.poll(async () => sorted(seated(await tables(2)))).toEqual(sorted(played.map(winnerOf)));
  expect(await tables(2)).toHaveLength(8);

  // a hand typed wrong: the table went to the wrong team; its last hand corrected, 1000 more to the other team, gives
  // it the table, and the waiting draft seats it instead
  const fix = played.find((r) => r.id === fixTable.id)!;
  const [wrongWinner, rightWinner] = [winnerOf(fix), loserOf(fix)];
  const match = await db.match.findFirstOrThrow({where: {round_id: fix.id}, orderBy: {id: "desc"}});
  const last = await db.belaResult.findFirstOrThrow({where: {match_id: match.id}, orderBy: {result_id: "desc"}});
  const rightIs1 = fix.team1_id === rightWinner;
  await correctHand(a, last.result_id, last.player_pair1_total_points + (rightIs1 ? 1000 : 0), last.player_pair2_total_points + (rightIs1 ? 0 : 1000));
  await expect.poll(async () => winnerOf(await db.round.findUniqueOrThrow({where: {id: fix.id}}))).toBe(rightWinner);
  await expect.poll(async () => seated(await tables(2))).toContain(rightWinner);
  expect(seated(await tables(2))).not.toContain(wrongWinner);
  const k1 = await tables(1);

  // the 1/8 finala, published in Kola and played
  await publishInKola(page, db, id, 2);
  await playKolo(2);
  const k2 = await tables(2);
  await expect.poll(async () => (await tables(3)).length).toBe(4);
  // a team that won its 1/8 finala goes home (Otišli) while the 1/4 finala waits: it is out, and its opponent has a
  // free pass in the draft made again
  const leaver = winnerOf(k2[0]);
  const opponent = seated((await tables(3)).filter((r) => [r.team1_id, r.team2_id].includes(leaver))).find((x) => x !== leaver)!;
  const left = await a.patch(`/api/admin/tournaments/${id}/teams/${leaver}`, {data: {arrived: false}});
  expect(left.ok(), `Otišli: ${await left.text()}`).toBeTruthy();
  expect((await db.tournamentTeam.findUniqueOrThrow({where: {tournament_id_team_id: {tournament_id: id, team_id: leaver}}})).excluded_reason).toBe("LEFT");
  await expect.poll(async () => (await tables(3)).filter((r) => !real(r)).map((r) => seated([r]))).toEqual([[opponent]]);
  expect(seated(await tables(3))).not.toContain(leaver);

  // the 1/4 and 1/2 finala to two wins, the final to two, the match for 3rd place of one game
  await publishInKola(page, db, id, 3);
  await playKolo(3);
  for (const kolo of [4, 5]) {
    await publishInKola(page, db, id, kolo);
    await playKolo(kolo);
  }
  const [k3, k4, k5] = [await tables(3), await tables(4), await tables(5)];
  expect(k3.filter(real)).toHaveLength(3);
  expect(sorted(seated(k4))).toEqual(sorted(k3.map(winnerOf)));
  const final = k5.find((r) => r.bracket_slot === 1)!;
  const third = k5.find((r) => r.bracket_slot === 2)!;
  expect(final.matches_per_round).toBe(3);
  expect(third.matches_per_round).toBe(1);

  // the final standings (DECISIONS 174): 1–4 from the final and the match for 3rd place; the 1/4 finala's three losers
  // 5th; the 1/8 finala's eight losers and the team that left after winning its table 8th (placed with the round it
  // played); the 1/16 finala's fourteen losers who played 17th; the team that didn't come 31st, last
  const expected = [
    [1, [winnerOf(final)]],
    [2, [loserOf(final)]],
    [3, [winnerOf(third)]],
    [4, [loserOf(third)]],
    [5, k3.filter(real).map(loserOf)],
    [8, [...k2.map(loserOf), leaver]],
    [17, k1.filter((r) => real(r) && r.id !== absentTable.id).map(loserOf)],
    [31, [absent]],
  ] as const;
  const stage = await stageOf(a, id);
  expect(stage.places!.map((g) => [g.place, sorted(g.team_ids)])).toEqual(expected.map(([place, ids]) => [place, sorted([...ids])]));
  expect(stage.places!.flatMap((g) => g.team_ids)).not.toContain(missing);
  await expectPlaces(page, id, expected.map(([place, ids]) => [place, ids.length]));
  await expect(standingRows(page).filter({hasText: team(absent).name})).toHaveAttribute("data-place", "31");
  await healthy(page);
});

test("Playoff s repasažom do 1/4 s 31 ekipom: tko plati, tko se predomisli, tko zakasni, tko ode i tko ne dođe; Repasaž od šest rundi, Veliko finale i konačni poredak", async ({as, api, admin: a, db, tournaments, healthy}) => {
  test.setTimeout(420_000);
  const teams = await pickTeams(db, 31, {phones: 31});
  const strength = teams.map((x) => x.id);
  const team = (teamId: number) => teams.find((x) => x.id === teamId)!;
  const byStrength = (ids: number[]) => [...ids].sort((x, y) => strength.indexOf(x) - strength.indexOf(y));
  const play = playByStrength(a, strength);
  const t = await knockoutCup(tournaments.make, a, db, teams, "C3 · Playoff s repasažom 31 ekipa", {until: 2});
  const id = t.id;
  const tables = (kolo: number) => koloTables(db, id, kolo);
  const playKolo = async (kolo: number, skip: number[] = []) => {
    for (const r of await tables(kolo)) if (real(r) && r.open && !skip.includes(r.id)) await play(r, majority(r.matches_per_round));
  };
  const main = (rs: Table[]) => rs.filter((r) => !r.repechage);
  const lb = (rs: Table[]) => rs.filter((r) => r.repechage);
  // a Kolo's Repasaž: the teams it seats and its tables, one a free pass when the number is odd
  const expectRepasaz = async (kolo: number, teamIds: number[]) => {
    await expect.poll(async () => sorted(seated(lb(await tables(kolo)))), `Kolo ${kolo}'s Repasaž`).toEqual(sorted(teamIds));
    const rs = lb(await tables(kolo));
    expect(rs).toHaveLength(Math.ceil(teamIds.length / 2));
    expect(rs.filter((r) => !real(r))).toHaveLength(teamIds.length % 2);
  };
  const refused = async (teamId: number, message: string) => {
    const res = await a.patch(`/api/admin/tournaments/${id}/teams/${teamId}`, {data: {repechage: true}});
    expect(res.ok()).toBe(false);
    expect(await res.text()).toContain(message);
  };
  const page = await as("admin");

  // Kolo 1, the 1/16 finala: 15 tables and a free pass
  await kola(page, id, 1);
  await page.getByRole("button", {name: "Složi ždrijeb"}).click();
  await expect.poll(async () => (await tables(1)).length).toBe(16);
  await page.getByRole("button", {name: "Objavi kolo"}).click();
  await expect.poll(async () => (await tables(1)).every((r) => r.status === "PUBLISHED")).toBe(true);
  await playKolo(1);
  const k1 = await tables(1);
  const losers1 = byStrength(k1.filter(real).map(loserOf));
  expect(losers1).toHaveLength(15);

  // nine pay: the first at the bar, switched on in Prijave, the rest through its route; the tenth pays and changes its
  // mind before Kolo 2 is out; the others don't
  const paid1 = losers1.slice(0, 9);
  await prijave(page, id);
  await expect(page.getByText("Kolo 2 (Repasaž 1) čeka objavu", {exact: false})).toBeVisible();
  await page.getByRole("switch", {name: `Repasaž: ${team(paid1[0]).name}`}).click();
  await expect(page.getByRole("switch", {name: `Repasaž: ${team(paid1[0]).name}`})).toHaveAttribute("aria-checked", "true");
  for (const x of paid1.slice(1)) await setRepechage(a, id, x, true);
  await setRepechage(a, id, losers1[9], true);
  await setRepechage(a, id, losers1[9], false);
  await healthy(page);
  // Kolo 2: the 1/8 finala of the 16 winners, Repasaž 1 of the nine who paid
  await expect.poll(async () => sorted(seated(main(await tables(2))))).toEqual(sorted(k1.map(winnerOf)));
  await expectRepasaz(2, paid1);
  await publishInKola(page, db, id, 2);
  // too late: Kolo 2 is out
  await refused(losers1[10], "Kolo 2 je objavljeno: repasaž se više ne uključuje.");
  await playKolo(2);
  const k2 = await tables(2);

  // the 1/8 finala's losers: five pay, and one of them goes home before Kolo 3 is out; Repasaž 2 is Repasaž 1's
  // winners and the four who paid and stayed
  const losers2 = byStrength(main(k2).map(loserOf));
  const paid2 = losers2.slice(0, 5);
  for (const x of paid2) await setRepechage(a, id, x, true);
  const leaver = paid2[4];
  const left = await a.patch(`/api/admin/tournaments/${id}/teams/${leaver}`, {data: {arrived: false}});
  expect(left.ok(), `Otišli: ${await left.text()}`).toBeTruthy();
  await expect.poll(async () => sorted(seated(main(await tables(3))))).toEqual(sorted(main(k2).map(winnerOf)));
  await expectRepasaz(3, [...lb(k2).map(winnerOf), ...paid2.slice(0, 4)]);
  await publishInKola(page, db, id, 3);

  // Repasaž 2: a team doesn't come to its table; the other tables are played, that one last
  const absentTable = lb(await tables(3)).find(real)!;
  const [present, absent] = [absentTable.team1_id, absentTable.team2_id];
  await playKolo(3, [absentTable.id]);
  await noShow(api, db, id, absentTable, 3, team(present).phone!);
  const k3 = await tables(3);
  expect(winnerOf(k3.find((r) => r.id === absentTable.id)!)).toBe(present);

  // the 1/4 finala's losers come into Repasaž at Kolo 5: three pay, one doesn't
  const losers3 = byStrength(main(k3).map(loserOf));
  const paid3 = losers3.slice(0, 3);
  for (const x of paid3) await setRepechage(a, id, x, true);
  // Kolo 4: the 1/2 finala, and Repasaž 3 of Repasaž 2's winners only
  await expect.poll(async () => sorted(seated(main(await tables(4))))).toEqual(sorted(main(k3).map(winnerOf)));
  await expectRepasaz(4, lb(k3).map(winnerOf));
  await publishKolo(a, id, 4);
  await playKolo(4);
  const k4 = await tables(4);
  // a 1/2 finala's loser is past Repasaž do 1/4: it can't buy one
  await refused(loserOf(main(k4)[0]), "Ekipa je ispala poslije runde do koje vrijedi repasaž.");

  // Kolo 5: the main final, and Repasaž 4 of Repasaž 3's winners and the three who paid in the 1/4 finala
  await expect.poll(async () => sorted(seated(main(await tables(5))))).toEqual(sorted(main(k4).map(winnerOf)));
  await expectRepasaz(5, [...lb(k4).map(winnerOf), ...paid3]);
  await publishKolo(a, id, 5);
  await playKolo(5);
  const k5 = await tables(5);
  // Kolos 6 and 7 are Repasaž alone, to its final
  for (const kolo of [6, 7]) {
    const before = await tables(kolo - 1);
    await expect.poll(async () => main(await tables(kolo))).toHaveLength(0);
    await expectRepasaz(kolo, lb(before).map(winnerOf));
    await publishKolo(a, id, kolo);
    await playKolo(kolo);
  }
  const [k6, k7] = [await tables(6), await tables(7)];
  expect(lb(k7)).toHaveLength(1);

  // Kolo 8, Veliko finale: the main winner against Repasaž's winner; the main winner wins and the tournament is over
  const mainWinner = winnerOf(main(k5)[0]);
  const repasazWinner = winnerOf(lb(k7)[0]);
  await expect.poll(async () => (await tables(8)).map((r) => [r.team1_id, r.team2_id])).toEqual([[mainWinner, repasazWinner]]);
  await publishInKola(page, db, id, 8);
  await playKolo(8);
  await kola(page, id, 8);
  await expect(page.getByText("Turnir je završen")).toBeVisible();

  // the final standings (PR8, PR8b): Veliko finale 1st and 2nd; the main final's loser 3rd and the 1/2 finala's two
  // 4th, who couldn't buy a repasaž; then by the round of Repasaž, the later first (in Repasaž 2 the team that didn't
  // come after the three who lost at the table); then the teams without a repasaž by the round they lost in, the later
  // first: the 1/4 finala's one, the 1/8 finala's three and the one that paid and went home, the 1/16 finala's six
  const lbLosers = (rs: Table[]) => lb(rs).filter(real).map(loserOf);
  const expected = [
    [1, [mainWinner]],
    [2, [repasazWinner]],
    [3, [loserOf(main(k5)[0])]],
    [4, main(k4).map(loserOf)],
    [6, lbLosers(k7)],
    [7, lbLosers(k6)],
    [8, lbLosers(k5)],
    [11, lbLosers(k4)],
    [13, lbLosers(k3).filter((x) => x !== absent)],
    [16, [absent]],
    [17, lbLosers(k2)],
    [21, losers3.slice(3)],
    [22, [...losers2.slice(5), leaver]],
    [26, losers1.slice(9)],
  ] as const;
  const stage = await stageOf(a, id);
  expect(stage.places!.map((g) => [g.place, sorted(g.team_ids)])).toEqual(expected.map(([place, ids]) => [place, sorted([...ids])]));
  expect(stage.places!.map((g) => g.kind)).toEqual(["final", "final", "main", "main", "repasaz", "repasaz", "repasaz", "repasaz", "repasaz", "repasaz", "repasaz", "without", "without", "without"]);
  await expectPlaces(page, id, expected.map(([place, ids]) => [place, ids.length]));
  await healthy(page);
});
