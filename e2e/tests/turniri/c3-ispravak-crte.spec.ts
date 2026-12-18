// C3 · A wrong hand corrected after Kolo 2 moves the drop line (DECISIONS 160, 168, 170): who drops is counted from
// the standings until Kolo 3 is published, so a correction still changes it. 8 teams, 3 Kolos, playoff 4 with a
// repasaž; after Kolo 2 the 5th team (first under the line) sees Ispali iz Glavne. Its players go to the organizer:
// the last hand of the table they won was typed short. The organizer corrects it in the scorepad, the team climbs to
// the top of the teams with one win, and its phone now says Kolo 3/3 · Glavna; the team that falls under the line in
// its place gets Ispali iz Glavne with its new place, and Kolo 3's draft (made by itself when Kolo 2 ended) is made
// again with the new four. Results by strength (no ties), expected teams from the test's own count before and after
// the correction.
import {expect, koloTables, pickTeams, test} from "../../helpers/c3";
import {publishKolo, stageOf, standingsAfter} from "../../helpers/repasaz";
import {correctHand, playByStrength, slozi, stagedCup} from "../../helpers/turnir";

test("ispravak prije Kola 3 pomakne crtu: ekipa ispod crte prelazi u Glavnu, a ona koja padne vidi Ispali iz Glavne", async ({as, admin: a, db, tournaments, healthy}) => {
  test.setTimeout(180_000);
  const teams = await pickTeams(db, 8, {phones: 8});
  const play = playByStrength(a, teams.map((x) => x.id));
  const team = (id: number) => teams.find((x) => x.id === id)!;
  const t = await stagedCup(tournaments.make, a, teams, "Kup s ispravkom");
  for (const kolo of [1, 2]) {
    expect(await slozi(a, t.id)).toBe(kolo);
    await publishKolo(a, t.id, kolo);
    for (const r of await koloTables(db, t.id, kolo)) await play(r);
  }

  // after Kolo 2: two teams with 2 wins, four with 1, two with none; the line under the 4th
  const before = await standingsAfter(db, t.id, 2);
  expect(before.map((r) => r.points)).toEqual([2, 2, 1, 1, 1, 1, 0, 0]);
  const lifted = before[4];
  const glavnaBefore = before.slice(0, 4).map((r) => r.teamId);
  const sorted = (ids: number[]) => [...ids].sort((x, y) => x - y);
  const seated = async () => sorted((await koloTables(db, t.id, 3)).flatMap((r) => [r.team1_id, r.team2_id]).filter((x) => x !== 0));
  // Kolo 2's last table made Kolo 3's draft by itself, Glavna's four as they stood
  expect(await seated()).toEqual(sorted(glavnaBefore));
  const liftedPhone = await as(team(lifted.teamId).phone!);
  await liftedPhone.goto("/");
  await expect(liftedPhone.getByRole("region", {name: "Ispali iz Glavne"})).toContainText("5. mjesto nakon Kola 2");
  await healthy(liftedPhone);

  // the hand typed short: the last hand of the table the team won, its points raised so the team is the best of the
  // teams with one win
  const won = await db.round.findFirstOrThrow({
    where: {tournamentRounds: {some: {tournament_id: t.id}}, round_number: {lte: 2}, OR: [{team1_id: lifted.teamId, team1_wins: 1}, {team2_id: lifted.teamId, team2_wins: 1}]},
    include: {matches: true},
  });
  const [match] = won.matches;
  const last = await db.belaResult.findFirstOrThrow({where: {match_id: match.id}, orderBy: {result_id: "desc"}});
  const raise = Math.max(...before.filter((r) => r.points === 1).map((r) => r.diff)) - lifted.diff + 10;
  const asTeam1 = won.team1_id === lifted.teamId;
  await correctHand(a, last.result_id, last.player_pair1_total_points + (asTeam1 ? raise : 0), last.player_pair2_total_points + (asTeam1 ? 0 : raise));

  const after = await standingsAfter(db, t.id, 2);
  const glavnaAfter = after.slice(0, 4).map((r) => r.teamId);
  expect(glavnaAfter, "the corrected team is in Glavna now").toContain(lifted.teamId);
  const fallen = glavnaBefore.filter((id) => !glavnaAfter.includes(id));
  expect(fallen, "one team falls under the line in its place").toHaveLength(1);
  const stage = await stageOf(a, t.id);
  expect(stage.teams.find((x) => x.team_id === lifted.teamId)?.stage).toBe("glavna");
  expect(stage.teams.find((x) => x.team_id === fallen[0])?.stage).toBe("dropped");

  // the phones: the lifted team plays Kolo 3 in Glavna, the fallen team is out at its new place (5th, or lower when the
  // correction also took the difference off it as the lifted team's opponent)
  await liftedPhone.reload();
  await expect(liftedPhone.getByRole("link", {name: `${t.name}: Kolo 3 uskoro`})).toContainText("Kolo 3/3 · Glavna");
  await expect(liftedPhone.getByRole("region", {name: "Ispali iz Glavne"})).toHaveCount(0);
  await healthy(liftedPhone);
  const fallenPhone = await as(team(fallen[0]).phone!);
  await fallenPhone.goto("/");
  const place = after.findIndex((r) => r.teamId === fallen[0]) + 1;
  expect(place).toBeGreaterThanOrEqual(5);
  await expect(fallenPhone.getByRole("region", {name: "Ispali iz Glavne"})).toContainText(`${place}. mjesto nakon Kola 2`);
  await healthy(fallenPhone);

  // the waiting Kolo 3 draft was made again by the correction: it seats the new four, before the organizer touches it
  expect(await seated()).toEqual(sorted(glavnaAfter));
  expect(await slozi(a, t.id)).toBe(3);
  expect(await seated()).toEqual(sorted(glavnaAfter));
});
