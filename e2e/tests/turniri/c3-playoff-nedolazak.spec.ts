// C3 · A team doesn't come to its playoff table (DECISIONS 168, 174): Švicarac + playoff without a repasaž, 8 teams,
// 2 Kolos, playoff 4. Expected teams from the test's own count; results by strength (helpers/turnir.ts).
// - 1/2 finala: at table 2 one team never shows up; the other answers Jesu li … za stolom? on its phone, Ne, nisu
//   došli, and goes to the final. The team that didn't come is out of the tournament: it isn't seated at the match for
//   3rd place, so the loser of the other 1/2 finala is 3rd without playing (a free pass), instead of waiting at a table
//   for a team that went home and being skipped with it at 10 minutes. The final standings: the final, the free pass
//   3rd, the team that didn't come 4th (it went out in the 1/2 finala), then the Swiss standings.
// - Finale: one finalist never shows up; the other wins it by Ne, nisu došli. A team that didn't play its table never
//   ranks above one that played that round, so the finalist that didn't come is below the match for 3rd place, whose
//   winner is 2nd (to be confirmed with the user, DECISIONS 174).
// Every screen names the playoff's rounds ("1/2 finala · Stol 2", "Čekate Finale", "1/2 finala uživo", "u 1/2
// finala", "u finalu", "Zadnje kolo"), never "Kolo 3" or "Kolo 4" of a tournament of 2 Kolos, and the Kolos that stay
// in the standings are the Swiss ones (Kola 1 i 2).
import type {Page} from "@playwright/test";
import {addTeams, day, escape, expect, koloOutFor, koloTables, markArrived, openAndAsk, pickTeams, setSignUps, test, type Admin, type Spec} from "../../helpers/c3";
import type {Db} from "../../helpers/db";
import {publishKolo, standingsAfter} from "../../helpers/repasaz";
import {playByStrength, slozi} from "../../helpers/turnir";

// the tournament played up to its 1/2 finala, published: seeds 1–4 from the Swiss, 1 v 4 and 2 v 3, the better seed
// first
async function toSemis(a: Admin, db: Db, make: (spec: Spec) => Promise<{id: number; name: string}>) {
  const teams = await pickTeams(db, 8, {phones: 8});
  const strength = teams.map((x) => x.id);
  const play = playByStrength(a, strength);
  const team = (id: number) => teams.find((x) => x.id === id)!;
  // a table's [winner, loser]: the stronger team wins (playByStrength), whatever its seed
  const byStrength = (x: number, y: number) => (strength.indexOf(x) < strength.indexOf(y) ? [x, y] : [y, x]);
  const t = await make({
    name: "Kup bez repasaža",
    date: day(),
    rounds: 2,
    max_teams: 8,
    format: "SWISS_PLAYOFF",
    playoff_size: 4,
    repechage: false,
    repechage_fee: 0,
    playoff_best_of: [1, 3],
    third_place_best_of: 1,
  });
  await addTeams(a, t.id, teams);
  await markArrived(a, t.id, teams);
  await setSignUps(a, t.id, false);
  for (const k of [1, 2]) {
    expect(await slozi(a, t.id)).toBe(k);
    await publishKolo(a, t.id, k);
    for (const r of await koloTables(db, t.id, k)) await play(r);
  }
  const swiss = (await standingsAfter(db, t.id, 2)).map((r) => r.teamId);
  expect(await slozi(a, t.id)).toBe(3);
  await publishKolo(a, t.id, 3);
  const semis = await koloTables(db, t.id, 3);
  const semi1 = semis.find((r) => r.bracket_slot === 1)!;
  const semi2 = semis.find((r) => r.bracket_slot === 2)!;
  expect([semi1.team1_id, semi1.team2_id, semi2.team1_id, semi2.team2_id]).toEqual([swiss[0], swiss[3], swiss[1], swiss[2]]);
  return {t, play, team, byStrength, swiss, semi1, semi2};
}

// the place in Natjecanja · Završeno ("Vaše mjesto: n.") of the team on that phone
async function placeShown(p: Page, name: string, place: number) {
  await p.goto("/natjecanja?prikaz=zavrseno");
  const row = p.getByRole("tabpanel").getByRole("link", {name: new RegExp(`^${escape(name)}, `)});
  await expect(row).toHaveAccessibleName(new RegExp(`, Vaše mjesto: ${place}\\.$`));
}

test("ekipa ne dođe za stol 1/2 finala: protivnik ide u finale, ona ne igra za 3. mjesto pa je poraženi s drugog stola treći bez igre", async ({as, admin: a, db, tournaments, healthy}) => {
  test.setTimeout(180_000);
  const {t, play, team, byStrength, swiss, semi1, semi2} = await toSemis(a, db, tournaments.make);
  // at table 2 seed 3 doesn't come
  const here = team(semi2.team1_id);
  const absent = team(semi2.team2_id);

  // 4 minutes: the question names the 1/2 finala and its table
  const page = await as(here.phone!);
  await koloOutFor(db, t.id, 3, 4);
  expect((await openAndAsk(page, `/turniri/${t.id}`)).prompt).toMatchObject({round_id: semi2.id, kolo_name: "1/2 finala", next_kolo: "Finale"});
  const question = page.getByRole("alertdialog", {name: `Jesu li ${absent.name} za stolom?`});
  await expect(question).toContainText(`1/2 finala · Stol ${semi2.table_number}`);
  // 6 minutes: Ne, nisu došli; what it means: they win, the others are out without a ban, the final next
  await koloOutFor(db, t.id, 3, 6);
  await openAndAsk(page, `/turniri/${t.id}`);
  await question.getByRole("button", {name: "Ne, nisu došli"}).click();
  const confirm = page.getByRole("alertdialog", {name: `${absent.name} nisu došli?`});
  await expect(confirm).toContainText(`${here.name} pobjeđuju`);
  await expect(confirm).toContainText("Čekate Finale");
  await expect(confirm).toContainText(`${absent.name} ne dobivaju zabranu prijava.`);
  await confirm.getByRole("button", {name: "Potvrđujem, nisu došli"}).click();
  await page.getByRole("alertdialog", {name: "Javi organizatoru"}).getByRole("button", {name: "Zatvori"}).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  const closed = await db.round.findUniqueOrThrow({where: {id: semi2.id}});
  expect([closed.attendance, closed.open, closed.team1_wins, closed.team2_wins]).toEqual(["NO_SHOW", false, 1, 0]);
  const out = await db.tournamentTeam.findUniqueOrThrow({where: {tournament_id_team_id: {tournament_id: t.id, team_id: absent.id}}});
  expect([out.excluded_reason, out.excluded_kolo]).toEqual(["NO_SHOW", 3]);

  // the winner's tournament page while table 1 still plays: Pobjeda bez igre, the final next, 1/2 finala uživo
  await page.goto(`/turniri/${t.id}`);
  await expect(page.getByRole("region", {name: "Pobjeda bez igre"})).toContainText("Čekate Finale.");
  await expect(page.getByRole("link", {name: /^Poredak i rezultati/})).toContainText("1/2 finala uživo");
  await healthy(page);
  // the team that didn't come: Isključeni of the 1/2 finala on Početna and on the tournament page
  const absentPage = await as(absent.phone!);
  await absentPage.goto("/");
  await expect(absentPage.getByRole("main")).toContainText(/1\/2 FINALA\s*Isključeni ste iz turnira/);
  await absentPage.goto(`/turniri/${t.id}`);
  const excluded = absentPage.getByRole("region", {name: "Isključeni ste iz turnira"});
  await expect(excluded).toContainText(new RegExp(`${escape(here.name)} su u \\d{1,2}:\\d\\d prijavili da niste došli za Stol ${semi2.table_number} u 1/2 finala\\.`));
  await expect(excluded).toContainText("Zabrane prijava nema.");
  await expect(excluded).toContainText("Kola 1 i 2 ostaju u poretku.");
  await healthy(absentPage);

  // table 1 played: the last round goes out by itself. The final: table 1's winner and the team that answered; the
  // match for 3rd place: table 1's loser alone, a free pass won at once; the team that didn't come nowhere
  await play(semi1);
  const [winner1, loser1] = byStrength(semi1.team1_id, semi1.team2_id);
  const last = await koloTables(db, t.id, 4);
  const final = last.find((r) => r.bracket_slot === 1)!;
  const third = last.find((r) => r.bracket_slot === 2)!;
  expect([final.status, final.team1_id, final.team2_id, final.open]).toEqual(["PUBLISHED", winner1, here.id, true]);
  expect([third.status, third.team1_id, third.team2_id, third.open, third.team1_wins]).toEqual(["PUBLISHED", loser1, 0, false, 1]);
  expect(last.flatMap((r) => [r.team1_id, r.team2_id])).not.toContain(absent.id);

  // the 3rd team: Kraj turnira, 3. mjesto, on Početna; on the tournament page the same, without Odlazimo
  const thirdPage = await as(team(loser1).phone!);
  await thirdPage.goto("/");
  await expect(thirdPage.getByRole("region", {name: "Kraj turnira"})).toContainText("3. mjesto");
  await thirdPage.goto(`/turniri/${t.id}`);
  await expect(thirdPage.getByRole("region", {name: "Tvoja ekipa"})).toContainText("3. mjesto. Turnir završava kad svi stolovi završe.");
  await expect(thirdPage.getByRole("button", {name: "Odlazimo"})).toHaveCount(0);
  await healthy(thirdPage);
  // the team that answered: its final table
  await page.goto("/");
  await expect(page.getByRole("button", {name: /^STOL 1\s*Finale · do 2 pobjede.*Započni igru$/})).toBeVisible();

  // the final played to 2 wins: the end. Places: the final, the free pass 3rd, the team that didn't come 4th, then the
  // Swiss standings
  await play(final, 2);
  const places = [...byStrength(winner1, here.id), loser1, absent.id, ...swiss.slice(4)];
  const results = (await (await a.get(`/api/tournaments/${t.id}/results`)).json()) as {phase: string; standings: {team_id?: number}[]};
  expect(results.phase).toBe("finished");
  expect(results.standings.map((s) => s.team_id)).toEqual(places);
  await placeShown(thirdPage, t.name, 3);
  await placeShown(absentPage, t.name, 4);
});

test("finalist ne dođe na finale: protivnik je prvi bez igre, a pobjednik meča za 3. mjesto drugi, ispred ekipe koja nije došla", async ({as, admin: a, db, tournaments, healthy}) => {
  test.setTimeout(180_000);
  const {t, play, team, byStrength, swiss, semi1, semi2} = await toSemis(a, db, tournaments.make);
  await play(semi1);
  await play(semi2);
  const [winner1, loser1] = byStrength(semi1.team1_id, semi1.team2_id);
  const [winner2, loser2] = byStrength(semi2.team1_id, semi2.team2_id);
  const last = await koloTables(db, t.id, 4);
  const final = last.find((r) => r.bracket_slot === 1)!;
  const third = last.find((r) => r.bracket_slot === 2)!;
  // the better seed first at both tables
  const bySeed = (x: number, y: number) => (swiss.indexOf(x) < swiss.indexOf(y) ? [x, y] : [y, x]);
  expect([final.team1_id, final.team2_id, third.team1_id, third.team2_id]).toEqual([...bySeed(winner1, winner2), ...bySeed(loser1, loser2)]);
  // the final's first team doesn't come; the other answers on its phone at 6 minutes
  const absent = team(final.team1_id);
  const here = team(final.team2_id);
  const page = await as(here.phone!);
  await koloOutFor(db, t.id, 4, 6);
  expect((await openAndAsk(page, `/turniri/${t.id}`)).prompt).toMatchObject({round_id: final.id, kolo_name: "Finale", next_kolo: null});
  const question = page.getByRole("alertdialog", {name: `Jesu li ${absent.name} za stolom?`});
  await expect(question).toContainText(`Finale · Stol ${final.table_number}`);
  await question.getByRole("button", {name: "Ne, nisu došli"}).click();
  const confirm = page.getByRole("alertdialog", {name: `${absent.name} nisu došli?`});
  await expect(confirm).toContainText("Zadnje kolo");
  await expect(confirm).toContainText("Turnir završava kad svi stolovi završe.");
  await confirm.getByRole("button", {name: "Potvrđujem, nisu došli"}).click();
  await page.getByRole("alertdialog", {name: "Javi organizatoru"}).getByRole("button", {name: "Zatvori"}).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  const closed = await db.round.findUniqueOrThrow({where: {id: final.id}});
  expect([closed.attendance, closed.open, closed.team1_wins, closed.team2_wins]).toEqual(["NO_SHOW", false, 0, 2]);
  await healthy(page);

  // the finalist that didn't come: Isključeni in the final, its Swiss Kolos stay (not "Kola 1–3")
  const absentPage = await as(absent.phone!);
  await absentPage.goto(`/turniri/${t.id}`);
  const excluded = absentPage.getByRole("region", {name: "Isključeni ste iz turnira"});
  await expect(excluded).toContainText(new RegExp(`prijavili da niste došli za Stol ${final.table_number} u finalu\\.`));
  await expect(excluded).toContainText("Kola 1 i 2 ostaju u poretku.");
  await healthy(absentPage);

  // the match for 3rd place played: the end. 1st the team that answered, then the match for 3rd place, then the
  // finalist that didn't come, then the Swiss standings
  await play(third);
  const [thirdWinner, thirdLoser] = byStrength(loser1, loser2);
  const places = [here.id, thirdWinner, thirdLoser, absent.id, ...swiss.slice(4)];
  const results = (await (await a.get(`/api/tournaments/${t.id}/results`)).json()) as {phase: string; standings: {team_id?: number}[]};
  expect(results.phase).toBe("finished");
  expect(results.standings.map((s) => s.team_id)).toEqual(places);
  await placeShown(await as(team(thirdWinner).phone!), t.name, 2);
  await placeShown(absentPage, t.name, 4);
});
