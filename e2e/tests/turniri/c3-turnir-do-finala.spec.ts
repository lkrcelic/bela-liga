// C3 · Švicarac + playoff played from Kolo 1 to the final through the organizer's routes (DECISIONS 172), as a real
// Sunday goes: 8 teams, 3 Kolos, playoff 4 with a repasaž of 10 €.
// - Kolo 1: Složi kolo takes the format (refused before phase 2), everyone plays in Glavna.
// - After Kolo 2 the last 4 drop; two of them pay at the organizer's table (the best of them and the last), the other
//   two don't. Kolo 3: Glavna's 4 at two tables, Repasaž's 2 at one; the two that didn't pay sit nowhere.
// - After Kolo 3 Glavna keeps one team; of the 3 that drop, the best pays late and joins Repasaž, so the playoff is
//   Glavna's one (seed 1) and Repasaž's 3. Once the playoff is out nobody can pay any more.
// - 1/2 finala of 1 game; the final round goes out by itself: the final to 2 wins and the match for 3rd place.
// - The end: places 1–4 from the final and the match for 3rd place, then the teams out without a repasaž, the later
//   out above (§11 D); each team's phone says its place.
// Who wins: the stronger team (teams[0] the strongest), by a margin set by the loser's rank as a power of two, so the
// teams around a drop line never end level (two teams lower down can: each beat only the next weaker one, and the
// rule's head-to-head sets them apart). Expected values come from the test's own count (standingsAfter, which breaks
// ties by head-to-head as the rule does) and the rules, not from the app.
import type {Page} from "@playwright/test";
import {addHands, startMatch} from "../../helpers/scorepad";
import {addTeams, day, escape, expect, koloTables, markArrived, pickTeams, setSignUps, test} from "../../helpers/c3";
import {publishKolo, setRepechage, stageOf, standingsAfter} from "../../helpers/repasaz";

const admin = (id: number) => `/api/admin/tournaments/${id}`;

test("Švicarac + playoff od Kola 1 do finala: ispadanje, repasaž i kasni repasaž, playoff koji ide sam i konačni poredak po rundi ispadanja", async ({as, admin: a, db, tournaments, healthy}) => {
  test.setTimeout(300_000);
  const teams = await pickTeams(db, 8, {phones: 8});
  const rank = (teamId: number) => teams.findIndex((t) => t.id === teamId);
  const team = (teamId: number) => teams[rank(teamId)];
  const t = await tournaments.make({
    name: "Nedjeljni kup s repasažem",
    date: day(),
    rounds: 3,
    max_teams: 8,
    format: "SWISS_PLAYOFF",
    playoff_size: 4,
    repechage: true,
    repechage_fee: 10,
    playoff_best_of: [1, 3],
    third_place_best_of: 1,
  });
  const id = t.id;
  await addTeams(a, id, teams);
  await markArrived(a, id, teams);
  await setSignUps(a, id, false);

  // a table played to its end: the stronger team takes each game, by 1007 + 2^(loser's rank − 1) of the 7 hands' 1134
  const playGame = async (roundId: number, winnerIsTeam1: boolean, loser: number) => {
    const total = 1007 + 2 ** (rank(loser) - 1);
    const hands = Array.from({length: 7}, (_, i) => Math.floor(total / 7) + (i < total % 7 ? 1 : 0));
    const matchId = await startMatch(a, roundId);
    await addHands(a, matchId, hands.map((g) => ({caller: winnerIsTeam1 ? 1 : 2, game1: winnerIsTeam1 ? g : 162 - g})));
    const done = await a.post("/api/matches", {data: matchId});
    expect(done.ok(), `Završi meč: ${await done.text()}`).toBeTruthy();
  };
  const playTable = async (r: {id: number; team1_id: number; team2_id: number}, games = 1) => {
    const team1Wins = rank(r.team1_id) < rank(r.team2_id);
    for (let g = 0; g < games; g++) await playGame(r.id, team1Wins, team1Wins ? r.team2_id : r.team1_id);
  };
  const slozi = async (n: number) => {
    const res = await a.post(`${admin(id)}/kola`, {data: {}});
    expect(res.ok(), `Složi kolo ${n}: ${await res.text()}`).toBeTruthy();
    expect(((await res.json()) as {made: {number: number}}).made.number).toBe(n);
  };
  const seated = (tables: {team1_id: number; team2_id: number}[]) => tables.flatMap((r) => [r.team1_id, r.team2_id]).filter((x) => x !== 0);
  const sorted = (ids: number[]) => [...ids].sort((x, y) => x - y);

  // ---------- Kolo 1: the organizer starts it, everyone in Glavna ----------
  await slozi(1);
  await publishKolo(a, id, 1);
  const k1 = await koloTables(db, id, 1);
  expect(sorted(seated(k1))).toEqual(sorted(teams.map((x) => x.id)));
  const top = teams[0];
  const mine1 = k1.find((r) => r.team1_id === top.id || r.team2_id === top.id)!;
  const phone = await as(top.phone!);
  await phone.goto("/");
  await expect(phone.getByRole("button", {name: new RegExp(`^STOL ${mine1.table_number}\\s*Kolo 1/3 · Glavna.*Započni igru$`)})).toBeVisible();
  await healthy(phone);
  for (const r of k1) await playTable(r);

  // ---------- Kolo 2, then the last 4 drop ----------
  await slozi(2);
  await publishKolo(a, id, 2);
  for (const r of await koloTables(db, id, 2)) await playTable(r);
  const after2 = await standingsAfter(db, id, 2);
  const out2 = after2.slice(4).map((r) => r.teamId);
  const stage2 = await stageOf(a, id);
  expect(stage2.kolos[1].drops, "8 → 4 → 1: 4 drop after Kolo 2, 3 after Kolo 3").toBe(4);
  expect(stage2.kolos[2].drops).toBe(3);
  expect(sorted(stage2.teams.filter((x) => x.stage === "dropped").map((x) => x.team_id))).toEqual(sorted(out2));

  // a team out: its card with the price, and no table in Kolo 3's draft
  const [best2, other2a, , last2] = out2;
  const outPhone = await as(team(other2a).phone!);
  await outPhone.goto("/");
  const card = outPhone.getByRole("region", {name: "Ispali iz Glavne"});
  await expect(card).toContainText("Ispali ste iz Glavne");
  await expect(card).toContainText("Repasaž je 10 € po ekipi");
  await healthy(outPhone);

  // two pay: the best of them and the last; Kolo 3 seats Glavna's 4 at two tables and the two that paid at one
  await setRepechage(a, id, best2, true);
  await setRepechage(a, id, last2, true);
  await slozi(3);
  const k3 = await koloTables(db, id, 3);
  expect(k3).toHaveLength(3);
  expect(sorted(seated(k3))).toEqual(sorted([...after2.slice(0, 4).map((r) => r.teamId), best2, last2]));
  const repasazTable = k3.find((r) => r.team1_id === best2 || r.team2_id === best2)!;
  expect(sorted([repasazTable.team1_id, repasazTable.team2_id]), "the two that paid play each other in Repasaž").toEqual(sorted([best2, last2]));
  await publishKolo(a, id, 3);
  const payerPhone = await as(team(last2).phone!);
  await payerPhone.goto("/");
  await expect(payerPhone.getByRole("button", {name: new RegExp(`^STOL ${repasazTable.table_number}\\s*Kolo 3/3 · Repasaž.*Započni igru$`)})).toBeVisible();
  await expect(payerPhone.getByRole("region", {name: "Ispali iz Glavne"})).toHaveCount(0);
  await healthy(payerPhone);
  // the two that didn't pay: still their card, and (once the page has read the Kolo) no table
  await outPhone.reload();
  await expect(outPhone.getByRole("region", {name: "Ispali iz Glavne"})).toBeVisible();
  await expect(outPhone.getByRole("button", {name: /^STOL /})).toHaveCount(0);
  for (const r of k3) await playTable(r);

  // ---------- after Kolo 3: Glavna keeps one, the best of the 3 out pays late, the playoff waits as a draft ----------
  const after3 = await standingsAfter(db, id, 3);
  const glavna3 = after3.filter((r) => after2.slice(0, 4).some((x) => x.teamId === r.teamId)).map((r) => r.teamId);
  const [seed1, late, ...out3] = glavna3;
  await setRepechage(a, id, late, true);
  const repasaz = after3.filter((r) => [best2, last2, late].includes(r.teamId)).map((r) => r.teamId);
  const k4 = await koloTables(db, id, 4);
  const at = (slot: number) => k4.find((r) => r.bracket_slot === slot)!;
  expect(k4.every((r) => r.status === "DRAFT" && r.majority && r.matches_per_round === 1)).toBeTruthy();
  expect([at(1).team1_id, at(1).team2_id], "seed 1 (Glavna's) against seed 4").toEqual([seed1, repasaz[2]]);
  expect([at(2).team1_id, at(2).team2_id], "seeds 2 and 3, Repasaž's best").toEqual([repasaz[0], repasaz[1]]);
  await publishKolo(a, id, 4);
  // the playoff has started: nobody pays any more
  const tooLate = await a.patch(`${admin(id)}/teams/${out3[0]}`, {data: {repechage: true}});
  expect(tooLate.status()).toBe(400);
  expect(await tooLate.text()).toContain("Playoff je počeo");

  const seedPhone = await as(team(seed1).phone!);
  await seedPhone.goto("/");
  await expect(seedPhone.getByRole("button", {name: /^STOL 1\s*1\/2 finala · 1 partija.*Započni igru$/})).toBeVisible();
  await expect(seedPhone.getByRole("button", {name: /Odlazimo/})).toHaveCount(0);
  await healthy(seedPhone);
  // a team out of Glavna after Kolo 3 that didn't pay: its tournament is over
  const out3Phone = await as(team(out3[1]).phone!);
  await out3Phone.goto("/");
  await expect(out3Phone.getByRole("region", {name: "Kraj turnira"})).toContainText("Niste u playoffu");
  await healthy(out3Phone);

  // ---------- 1/2 finala, then the final round goes out by itself ----------
  for (const r of k4) await playTable(r);
  const k5 = await koloTables(db, id, 5);
  expect(k5.map((r) => [r.bracket_slot, r.status, r.matches_per_round])).toEqual([
    [1, "PUBLISHED", 3],
    [2, "PUBLISHED", 1],
  ]);
  const winnerOf = (r: (typeof k4)[number]) => (rank(r.team1_id) < rank(r.team2_id) ? r.team1_id : r.team2_id);
  const loserOf = (r: (typeof k4)[number]) => (winnerOf(r) === r.team1_id ? r.team2_id : r.team1_id);
  const final = k5.find((r) => r.bracket_slot === 1)!;
  const third = k5.find((r) => r.bracket_slot === 2)!;
  expect(sorted([final.team1_id, final.team2_id])).toEqual(sorted(k4.map(winnerOf)));
  expect(sorted([third.team1_id, third.team2_id])).toEqual(sorted(k4.map(loserOf)));
  // seed 1 (the strongest) won its 1/2 finala: the final; table 2's loser: the match for 3rd place
  expect(winnerOf(at(1))).toBe(seed1);
  await seedPhone.reload();
  await expect(seedPhone.getByRole("button", {name: /^STOL 1\s*Finale · do 2 pobjede.*Započni igru$/})).toBeVisible();
  const thirdPhone = await as(team(loserOf(at(2))).phone!);
  await thirdPhone.goto("/");
  await expect(thirdPhone.getByRole("button", {name: /^STOL 2\s*Za 3\. mjesto · 1 partija.*Započni igru$/})).toBeVisible();
  await expect(thirdPhone.getByRole("button", {name: /Odlazimo/})).toHaveCount(0);
  await healthy(thirdPhone);

  // the final to 2 wins: 2:0 closes it, and a third game can't be started at it
  await playTable(final, 2);
  const closed = await db.round.findUniqueOrThrow({where: {id: final.id}});
  expect([closed.open, Math.max(closed.team1_wins, closed.team2_wins)]).toEqual([false, 2]);
  const thirdGame = await a.post("/api/ongoing-matches", {data: {round_id: final.id, score_threshold: 1001}});
  expect(thirdGame.ok(), `a third game at the final: ${await thirdGame.text()}`).toBe(false);
  // while the match for 3rd place is played, the final's teams have Kraj turnira with their place
  const champion = winnerOf(final);
  const runnerUp = loserOf(final);
  const championPhone = await as(team(champion).phone!);
  const runnerUpPhone = await as(team(runnerUp).phone!);
  for (const [page, place] of [
    [championPhone, "1. mjesto"],
    [runnerUpPhone, "2. mjesto"],
  ] as const) {
    await page.goto("/");
    await expect(page.getByRole("region", {name: "Kraj turnira"})).toContainText(place);
    await healthy(page);
  }
  await playTable(third);

  // ---------- the end: places by the round each team went out in (§11 D) ----------
  const places = [champion, runnerUp, winnerOf(third), loserOf(third), ...out3, ...after2.slice(4).map((r) => r.teamId).filter((x) => x !== best2 && x !== last2)];
  expect(new Set(places).size, "every team has its place").toBe(8);
  const results = (await (await a.get(`/api/tournaments/${id}/results`)).json()) as {phase: string; standings: {team_id?: number}[]};
  expect(results.phase).toBe("finished");
  expect(results.standings.map((s) => s.team_id)).toEqual(places);

  // Natjecanja · Završeno: each team its place, the team out of Glavna after Kolo 2 below the one out after Kolo 3
  const placeOf = async (page: Page, teamId: number) => {
    await page.goto("/natjecanja?prikaz=zavrseno");
    const row = page.getByRole("tabpanel").getByRole("link", {name: new RegExp(`^${escape(t.name)}, `)});
    await expect(row, team(teamId).name).toHaveAccessibleName(new RegExp(`, Vaše mjesto: ${places.indexOf(teamId) + 1}\\.$`));
  };
  await placeOf(championPhone, champion);
  await placeOf(out3Phone, out3[1]);
  await placeOf(outPhone, other2a);
  await placeOf(payerPhone, last2);
  await healthy(championPhone);

  // Poredak i rezultati: Konačni poredak, the champion on top
  await championPhone.goto(`/turniri/${id}/poredak`);
  await expect(championPhone.getByText("Konačni poredak")).toBeVisible();
  await expect(championPhone.getByRole("list", {name: "Prva tri mjesta"}).getByRole("listitem").first()).toContainText(team(champion).name);
  await healthy(championPhone);
});
