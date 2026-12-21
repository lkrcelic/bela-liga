// C9 · a team's achievements on Bedževi (STATISTIKA_PLAN.md package 6, DECISIONS 195; canvas B7 option C, DECISIONS
// 210): under the trophies, "Osvojeno N od 11" with a bar, then all 11 achievements, rarest first: the earned ones with
// ×N, opening the table where they were first earned, the rest grey, "još nije osvojeno". Reads only.
import {ACHIEVEMENTS} from "@/app/_lib/stats/achievements";
import {expect, test} from "../../helpers/fixtures";

const TOTAL = 11;

test("Postignuća na Bedževima: Osvojeno N od 11, svih 11 redom, osvojena s ×N vode na stol prvog puta, ostala siva", async ({as, api, world, healthy}) => {
  // the team with the most achievements among the finished tournament's teams
  const results = await (await (await api("player")).get(`/api/tournaments/${world.tournaments.finished.id}/results`)).json();
  type Earned = {key: string; title: string; count: number; first: {date: string; round_id: number; competition: {kind: string; id: number}}};
  const lists = await Promise.all((results.standings as {team_id: number}[]).map(async (s) => ({team: s.team_id, list: (await (await (await api("player")).get(`/api/teams/${s.team_id}/achievements`)).json()) as Earned[]})));
  const {team, list} = lists.sort((a, b) => b.list.length - a.list.length)[0];
  expect(list.length).toBeGreaterThan(0);

  const page = await as("player");
  await page.goto(`/teams/${team}/bedzevi`);
  const section = page.getByRole("region", {name: "Postignuća"});
  await expect(section.getByRole("heading", {name: "Postignuća", exact: true})).toBeVisible();
  await expect(section).toContainText(`Osvojeno${list.length} od ${TOTAL}`);
  await expect(section.getByRole("progressbar", {name: "Osvojena postignuća"})).toHaveAttribute("aria-valuenow", String(list.length));
  await expect(section.getByRole("listitem")).toHaveCount(TOTAL);
  // in the rarest-first order (DECISIONS 195)
  await expect(section.getByRole("listitem")).toContainText(ACHIEVEMENTS.map((a) => a.title));
  // the earned ones: a link each, with ×N and the date of the first time, to that table
  for (const a of list) {
    const [y, m, d] = a.first.date.split("-").map(Number);
    const link = section.getByRole("link", {name: `${a.title}${a.count > 1 ? `, ${a.count} puta` : ""}, prvi put ${d}.${m}.${y}.`});
    await expect(link).toHaveAttribute("href", a.first.competition.kind === "league" ? `/league/${a.first.competition.id}/daily-standings/table/${a.first.round_id}` : `/turniri/${a.first.competition.id}/stol/${a.first.round_id}`);
    if (a.count > 1) await expect(link).toContainText(`×${a.count}`);
  }
  // the others grey, not links
  await expect(section.getByRole("group", {name: /, još nije osvojeno$/})).toHaveCount(TOTAL - list.length);
  await healthy(page);
});

test("ekipa koja nije odigrala nijednu partiju: Osvojeno 0 od 11, svih 11 sivo", async ({as, db, healthy}) => {
  const team = await db.team.findFirstOrThrow({where: {roundsAsTeam1: {none: {}}, roundsAsTeam2: {none: {}}, team_id: {gt: 1}}, select: {team_id: true}});
  const page = await as("player");
  await page.goto(`/teams/${team.team_id}/bedzevi`);
  const section = page.getByRole("region", {name: "Postignuća"});
  await expect(section).toContainText(`Osvojeno0 od ${TOTAL}`);
  await expect(section.getByRole("group", {name: /, još nije osvojeno$/})).toHaveCount(TOTAL);
  await expect(section.getByRole("link")).toHaveCount(0);
  await healthy(page);
});
