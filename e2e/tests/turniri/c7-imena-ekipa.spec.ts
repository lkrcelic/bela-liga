// C7 · on the phone, the admin lists of teams whose rows have their own buttons (a tournament's Prijave, a league's
// Ekipe): the team's name opens its page, as every list of teams does, and the row's buttons are still there. The
// tournament, the league and its team are the test's own.
import {addTeams, escape, expect, pickTeams, test, day} from "../../helpers/c3";
import type {Page} from "@playwright/test";

async function opensTeam(page: Page, link: ReturnType<Page["getByRole"]>, team: {id: number; name: string}) {
  await link.click();
  await expect(page).toHaveURL(new RegExp(`/teams/${team.id}$`));
  await expect(page.getByRole("heading", {name: team.name, level: 1})).toBeVisible();
}

test("na mobitelu ime ekipe u Prijavama turnira (i u Obrisanim prijavama) i u Ekipama lige otvara stranicu te ekipe, a gumbi retka ostaju", async ({as, db, admin, tournaments, healthy}) => {
  const [kept, removed] = await pickTeams(db, 2);
  const t = await tournaments.make({name: "Imena ekipa kup", date: day(6), gathering_time: "17:30", start_time: "18:00", max_teams: 16});
  await addTeams(admin, t.id, [kept, removed]);
  const gone = await admin.delete(`/api/admin/tournaments/${t.id}/teams/${removed.id}`);
  expect(gone.ok(), await gone.text()).toBeTruthy();
  const page = await as("admin");

  // Prijave: the team in, with its bin beside the name
  await page.goto(`/turniri/${t.id}/upravljanje?view=prijave`);
  const row = page.getByRole("listitem", {name: kept.name, exact: true});
  await expect(row.getByRole("button", {name: `Obriši prijavu: ${kept.name}`, exact: true})).toBeVisible();
  await opensTeam(page, row.getByRole("link", {name: kept.name, exact: true}), kept);
  await healthy(page);

  // the deleted sign-up, with Vrati prijavu
  await page.goto(`/turniri/${t.id}/upravljanje?view=prijave`);
  const out = page.getByRole("listitem", {name: removed.name, exact: true});
  await expect(out.getByRole("button", {name: `Vrati prijavu: ${removed.name}`, exact: true})).toBeVisible();
  await opensTeam(page, out.getByRole("link", {name: removed.name, exact: true}), removed);

  // a league's Ekipe: the team's name, with its switch beside it
  const tag = `${Date.now()}`;
  const league = await db.league.create({data: {league_name: `E2E · Imena ekipa phone ${tag}`, rounds_per_night: 2}});
  const team = await db.team.create({data: {team_name: `E2E IME phone ${tag}`}});
  try {
    await db.leagueTeam.create({data: {league_id: league.league_id, team_id: team.team_id, active: true}});
    await page.goto(`/league/${league.league_id}/manage?view=teams`);
    await expect(page.getByRole("switch", {name: new RegExp(`^${escape(team.team_name)}: aktivna`)})).toBeVisible();
    await opensTeam(page, page.getByRole("main").getByRole("link", {name: team.team_name, exact: true}), {id: team.team_id, name: team.team_name});
    await healthy(page);
  } finally {
    await db.league.deleteMany({where: {league_id: league.league_id}});
    await db.team.deleteMany({where: {team_id: team.team_id}});
  }
});
