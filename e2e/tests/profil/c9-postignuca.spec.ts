// C9 · a team's achievements on Bedževi (STATISTIKA_PLAN.md package 6, DECISIONS 195): under the trophies, each
// achievement the team earned in the order the server gives (the rarest first: achievements.test.ts), with ×N for one
// earned more than once and the date of the first time; a team that never played says it has none. Reads only.
import {expect, test} from "../../helpers/fixtures";

test("Postignuća na Bedževima: svako postignuće ekipe redom, ×N i prvi put; zbroj u naslovu", async ({as, api, world, healthy}) => {
  // the team with the most achievements among the finished tournament's teams
  const results = await (await (await api("player")).get(`/api/tournaments/${world.tournaments.finished.id}/results`)).json();
  const lists = await Promise.all(
    (results.standings as {team_id: number}[]).map(async (s) => ({team: s.team_id, list: (await (await (await api("player")).get(`/api/teams/${s.team_id}/achievements`)).json()) as {title: string; count: number; first: {date: string}}[]}))
  );
  const {team, list} = lists.sort((a, b) => b.list.length - a.list.length)[0];
  expect(list.length).toBeGreaterThan(0);

  const page = await as("player");
  await page.goto(`/teams/${team}/bedzevi`);
  const section = page.getByRole("region", {name: "Postignuća"});
  const total = list.reduce((n, a) => n + a.count, 0);
  await expect(section.getByRole("heading", {name: new RegExp(`^Postignuća · ${total} postignuć\\w* · ${list.length} vrst\\w*$`)})).toBeVisible();
  const items = section.getByRole("listitem");
  await expect(items).toHaveCount(list.length);
  for (const [i, a] of list.entries()) {
    await expect(items.nth(i)).toHaveAccessibleName(a.count > 1 ? `${a.title}, ${a.count} puta` : a.title);
    const [y, m, d] = a.first.date.split("-").map(Number);
    await expect(items.nth(i)).toContainText(`Prvi put ${d}.${m}.${y}.`);
    if (a.count > 1) await expect(items.nth(i)).toContainText(`×${a.count}`);
  }
  await healthy(page);
});

test("ekipa koja nije odigrala nijednu partiju: Postignuća kažu da ih još nema", async ({as, db, healthy}) => {
  const team = await db.team.findFirstOrThrow({where: {roundsAsTeam1: {none: {}}, roundsAsTeam2: {none: {}}, team_id: {gt: 1}}, select: {team_id: true}});
  const page = await as("player");
  await page.goto(`/teams/${team.team_id}/bedzevi`);
  const section = page.getByRole("region", {name: "Postignuća"});
  await expect(section.getByRole("heading", {name: "Postignuća · Još nema postignuća"})).toBeVisible();
  await expect(section.getByText(/^Ekipa još nema postignuća/)).toBeVisible();
  await healthy(page);
});
