// C3 · A Glavna team goes home in the middle of Švicarac + playoff (DECISIONS 168, 170, 172; FORMAT_TURNIRA_PLAN.md
// §11 A): 8 teams, 3 Kolos, playoff 4 with a repasaž, 4 to drop after Kolo 2. While Kolo 2 is played the best team
// says "Odlazimo nakon ovog kola" on its phone (a player has to catch a train). After Kolo 2 it is one of the 4 out,
// so only the last 3 drop by the standings: the team 5th of the standings, under the line by the plan, plays Kolo 3 in
// Glavna and its phone says so; the team that left gets no repasaž to buy and no table. Results by strength as in
// c3-turnir-do-finala, so no drop hangs on a tie; expected teams from the test's own count.
import {escape, expect, koloTables, pickTeams, test} from "../../helpers/c3";
import {publishKolo, stageOf, standingsAfter} from "../../helpers/repasaz";
import {playByStrength, slozi as sloziKolo, stagedCup} from "../../helpers/turnir";

test("ekipa iz Glavne ode nakon Kola 2: ona je jedna od 4 ispale, pa ekipa peta po poretku ostaje u Glavnoj i igra Kolo 3", async ({as, admin: a, db, tournaments, healthy}) => {
  test.setTimeout(180_000);
  const teams = await pickTeams(db, 8, {phones: 8});
  const play = playByStrength(a, teams.map((x) => x.id));
  const team = (id: number) => teams.find((x) => x.id === id)!;
  const t = await stagedCup(tournaments.make, a, teams, "Kup s odlaskom");
  const slozi = () => sloziKolo(a, t.id);
  await slozi();
  await publishKolo(a, t.id, 1);
  for (const r of await koloTables(db, t.id, 1)) await play(r);
  await slozi();
  await publishKolo(a, t.id, 2);

  // during Kolo 2 the best team says it leaves after this Kolo
  const leaver = teams[0];
  const page = await as(leaver.phone!);
  await page.goto("/");
  await page.getByRole("button", {name: "Odlazimo nakon ovog kola"}).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("button", {name: /Odlazimo/}).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByRole("button", {name: /Odlazimo/})).toHaveCount(0);
  const left = await db.tournamentTeam.findUniqueOrThrow({where: {tournament_id_team_id: {tournament_id: t.id, team_id: leaver.id}}});
  expect(left.left_at, "the team's leaving is stored").not.toBeNull();
  await healthy(page);
  for (const r of await koloTables(db, t.id, 2)) await play(r);

  // after Kolo 2: the team that left and the last 3 of the others are the 4 out; the 5th of the standings, the 4th of
  // the others, would be out by the plan and stays
  const standings = await standingsAfter(db, t.id, 2);
  const others = standings.filter((r) => r.teamId !== leaver.id);
  const saved = others[3];
  // the best team won both its tables, so it leaves from the top two (2 wins) and the team saved is 5th of all: under
  // the plan's line
  expect(standings.slice(0, 2).map((r) => r.teamId)).toContain(leaver.id);
  expect(standings[4].teamId).toBe(saved.teamId);
  const out = others.slice(4).map((r) => r.teamId);
  expect(out).toHaveLength(3);
  const stage = await stageOf(a, t.id);
  expect(stage.kolos[1].drops).toBe(4);
  expect(stage.teams.find((x) => x.team_id === leaver.id)?.stage).toBe("gone");
  expect(stage.teams.filter((x) => x.stage === "dropped").map((x) => x.team_id).sort((x, y) => x - y)).toEqual([...out].sort((x, y) => x - y));
  expect(stage.teams.find((x) => x.team_id === saved.teamId)?.stage).toBe("glavna");

  // the team saved plays Kolo 3 in Glavna
  const savedPhone = await as(team(saved.teamId).phone!);
  await savedPhone.goto("/");
  await expect(savedPhone.getByRole("link", {name: `${t.name}: Kolo 3 uskoro`})).toContainText("Kolo 3/3 · Glavna");
  await expect(savedPhone.getByRole("region", {name: "Ispali iz Glavne"})).toHaveCount(0);
  await healthy(savedPhone);
  // the team that left: it may come back (Tu smo · Želimo uskočiti), nothing to buy, nothing to play
  await page.reload();
  const away = page.getByRole("region", {name: "Potvrda dolaska"});
  await expect(away.getByRole("heading", {name: "Ekipa ne igra"})).toBeVisible();
  await expect(away.getByRole("button", {name: "Tu smo · Želimo uskočiti"})).toBeVisible();
  await expect(page.getByRole("region", {name: "Ispali iz Glavne"})).toHaveCount(0);
  await expect(page.getByRole("link", {name: new RegExp(`^${escape(t.name)}: Kolo 3`)})).toHaveCount(0);
  await healthy(page);

  // Kolo 3 seats Glavna's 4: the other three above it and the team saved by the leaving; not the team that left
  await slozi();
  const k3 = await koloTables(db, t.id, 3);
  const seated = k3.flatMap((r) => [r.team1_id, r.team2_id]).filter((x) => x !== 0).sort((x, y) => x - y);
  expect(seated).toEqual(others.slice(0, 4).map((r) => r.teamId).sort((x, y) => x - y));
});
