// C9 · A league's Najviše zvanja po partiji (DECISIONS 215, canvas Ekipa · redizajn N4, option D): the teams of a league
// don't play the same number of partije, so the list ranks the points of zvanja per partija with hands. A place only
// for a team with at least half the league's partije (half of the most any team played with hands, rounded up); the
// others come after "Manje od pola partija lige", grey and without a place. Each row names the partije and the total.
// Reads only.
import {BYE_TEAM_ID} from "@/app/_lib/bye";
import {expect, test} from "../../helpers/fixtures";

test("Najviše zvanja po partiji u ligi: poredak po partiji iz baze, ispod imena partije i ukupno, ekipe s manje od pola partija lige ispod natpisa bez mjesta", async ({as, world, db, healthy}) => {
  const league = world.leagues.past1;
  // each team's partije with hands in the finished league and the points of zvanja it showed there
  const teams = await db.$queryRaw<{name: string; partije: number; points: number}[]>`
    WITH m AS (SELECT m.id, r.team1_id, r.team2_id FROM "Match" m JOIN "Round" r ON r.id = m.round_id JOIN "LeagueRound" lr ON lr.round_id = r.id
               WHERE lr.league_id = ${league.id} AND r.open = false AND r.status = 'PUBLISHED' AND (r.attendance IS NULL OR r.attendance = 'PRESENT')
                 AND r.team1_id <> ${BYE_TEAM_ID} AND r.team2_id <> ${BYE_TEAM_ID}
                 AND EXISTS (SELECT 1 FROM "BelaResult" b WHERE b.match_id = m.id)),
         side AS (SELECT m.id, m.team1_id team, (SELECT sum(b.player_pair1_announcement_points) FROM "BelaResult" b WHERE b.match_id = m.id) points FROM m
                  UNION ALL
                  SELECT m.id, m.team2_id, (SELECT sum(b.player_pair2_announcement_points) FROM "BelaResult" b WHERE b.match_id = m.id) FROM m)
    SELECT t.team_name name, count(*)::int partije, sum(side.points)::int points FROM side JOIN "Team" t ON t.team_id = side.team GROUP BY t.team_name`;
  const min = Math.ceil(Math.max(...teams.map((t) => t.partije)) / 2);
  const shown = teams.filter((t) => t.points > 0).sort((a, b) => b.points / b.partije - a.points / a.partije || a.name.localeCompare(b.name, "hr"));
  const ranked = shown.filter((t) => t.partije >= min);
  const below = shown.filter((t) => t.partije < min);
  expect(below.length, "the generated league has teams under half its partije").toBeGreaterThan(0);
  const perPartija = (t: {partije: number; points: number}) => (Math.round((t.points / t.partije) * 10) / 10).toFixed(1).replace(".", ",");
  const partijeText = (n: number) => `${n} ${n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "partije" : "partija"}`;

  const page = await as("player");
  await page.goto(`/league/${league.id}/statistika`);
  const tabs = page.getByRole("tablist", {name: "Čija statistika"});
  if (await tabs.count()) await tabs.getByRole("tab", {name: "Svi"}).click();
  const list = page.getByRole("region", {name: "Najviše zvanja po partiji"});
  // the first three: the best per partija among the teams with enough partije, the partije and the total under the name
  const rows = list.getByRole("listitem");
  await expect(rows).toHaveCount(3);
  for (const [i, t] of ranked.slice(0, 3).entries()) {
    await expect(rows.nth(i).getByRole("link", {name: t.name, exact: true})).toBeVisible();
    await expect(rows.nth(i)).toContainText(`${partijeText(t.partije)} · ${t.points} ukupno`);
    await expect(rows.nth(i)).toContainText(perPartija(t));
  }
  // Cijeli poredak: every team that showed a zvanje, the ranked ones with a place, then the rest without one
  await list.getByRole("button", {name: `Cijeli poredak (${shown.length})`}).click();
  await expect(rows).toHaveCount(shown.length);
  await expect(list.getByText("Manje od pola partija lige · bez mjesta")).toBeVisible();
  await expect(list.getByLabel("bez mjesta")).toHaveCount(below.length);
  const first = rows.nth(ranked.length);
  await expect(first.getByLabel("bez mjesta")).toBeVisible();
  await expect(first.getByRole("link", {name: below[0].name, exact: true})).toBeVisible();
  await expect(first).toContainText(`${partijeText(below[0].partije)} · ${below[0].points} ukupno`);
  await expect(rows.nth(ranked.length - 1).getByLabel(`${ranked.length}.`)).toBeVisible();
  await healthy(page);
});
