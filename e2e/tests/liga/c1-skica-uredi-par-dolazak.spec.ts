// C1 · Skica kola on the phone, Uredi stolove → Uredi par (issue 160): the team picker lists every team of the league,
// so it says which aren't here tonight ("Nije potvrdila", "Otišla · 22:10") and lists them after the teams that are;
// picking one warns before Spremi that the Kolo can't go out while it sits at the table, and after Odobri sva the
// Skica holds Objavi naming it as a team that didn't confirm (DECISIONS 121). League "E2E · Novo kolo" (no start time:
// only the admin confirms arrivals), whose night the fixture empties before and after.
import {escape} from "../../helpers/c3";
import {expect, pickTeams, test} from "../../helpers/c1";

test("Uredi par u Skici: ekipe koje nisu tu imaju oznaku i dolaze na kraj, a odabrana ekipa koja nije potvrdila dolazak upozorava prije Spremi i drži Objavi", async ({as, db, night, healthy}) => {
  // the league night now (until 08:00 the night before): the seed's tonight, unless 08:00 came since it was made or
  // comes while the test runs
  const parts = new Intl.DateTimeFormat("en-CA", {timeZone: "Europe/Zagreb", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23"}).formatToParts(new Date());
  const part = (type: string) => parts.find((p) => p.type === type)!.value;
  const minute = Number(part("hour")) * 60 + Number(part("minute"));
  const day = `${part("year")}-${part("month")}-${part("day")}`;
  const current = minute < 8 * 60 ? new Date(Date.parse(`${day}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10) : day;
  test.skip(current !== night.night || (minute >= 8 * 60 - 2 && minute < 8 * 60), "08:00 starts another night, since the seed or while the test runs");
  const leagueId = night.league.id;
  const {home, away} = await pickTeams(db, leagueId);
  const teams = await db.team.findMany({where: {leagueTeams: {some: {league_id: leagueId}}}, orderBy: {team_name: "asc"}});
  const others = teams.filter((t) => t.team_id !== home.id && t.team_id !== away.id);
  // one of the others came and left; the rest never confirmed
  const [never, left] = others;
  const key = {league_id: leagueId, night: new Date(`${night.night}T00:00:00.000Z`)};
  const tables = () => db.round.findMany({where: {leagueRounds: {some: {league_id: leagueId}}, round_date: key.night}, include: {team1: true, team2: true}});
  await db.leagueArrival.createMany({
    data: [
      ...[home.id, away.id].map((team_id) => ({...key, team_id, by_admin: true})),
      {...key, team_id: left.team_id, by_admin: true, left_at: new Date(), left_by_admin: true},
    ],
  });
  const created = await night.admin.post("/api/rounds/generate-multiple", {
    data: {league_id: leagueId, present_teams: [home.id, away.id], numberOfRounds: 1, windowSize: 2, allowRepeats: true},
  });
  expect(created.status(), `Novo kolo: ${await created.text()}`).toBe(201);
  const [draft] = await tables();
  const replaced = draft.team2.team_name;

  const page = await as("admin");
  await page.goto(`/league/${leagueId}/manage?view=draft&date=${night.night}`);
  await expect(page.getByRole("heading", {name: "Skica kola"})).toBeVisible();
  await page.getByRole("button", {name: "Uredi stolove"}).click();
  await page.getByRole("button", {name: "Uredi par za stolom 1"}).click();
  await page.getByRole("button", {name: "Ekipa 2"}).click();

  // Slobodna runda, the two teams that are here (they sit at this table), then the six that aren't, each saying why
  const here = [home.name, away.name].sort((a, b) => a.localeCompare(b, "hr"));
  const absent = others.map((t) => t.team_name).sort((a, b) => a.localeCompare(b, "hr"));
  const options = page.getByRole("dialog", {name: "Ekipa 2"}).getByRole("list", {name: "Ekipe"}).getByRole("listitem");
  await expect(options).toHaveText([
    /^Slobodna runda/,
    ...here.map((name) => new RegExp(`^${escape(name)}$`)),
    ...absent.map((name) => new RegExp(`^${escape(name)}\\s*${name === left.team_name ? "Otišla · \\d{1,2}:\\d{2}" : "Nije potvrdila"}$`)),
  ]);

  // picking a team that never confirmed: the sheet says so before Spremi
  await options.filter({hasText: new RegExp(`^${escape(never.team_name)}`)}).getByRole("button").click();
  const warn = `${never.team_name} nije potvrdila dolazak: dok je za stolom, kolo se ne može objaviti.`;
  await expect(page.getByRole("alert").filter({hasText: new RegExp(`^${escape(warn)}$`)})).toBeVisible();
  await page.getByRole("button", {name: "Spremi", exact: true}).click();
  await expect(page.getByRole("dialog", {name: "Stol 1 · uredi par"})).toBeHidden();
  await expect.poll(async () => (await tables()).map((t) => t.team2.team_name)).toEqual([never.team_name]);
  expect(replaced).not.toBe(never.team_name);

  // Odobri sva: the Skica names it as a team that didn't confirm, and Objavi waits
  await page.getByRole("button", {name: "Završi uređivanje stolova"}).click();
  await page.getByRole("button", {name: "Odobri sva"}).click();
  await expect(page.getByRole("button", {name: "Skica A: odobreno. Poništi odobrenje"})).toBeVisible();
  const note = `${never.team_name} nije potvrdila dolazak. Uredi stolove ili odbaci skicu pa složi kolo ponovo.`;
  await expect(page.getByRole("alert").filter({hasText: new RegExp(`^${escape(note)}$`)})).toBeVisible();
  await expect(page.getByRole("button", {name: "Objavi odobrena kola · 1/1"})).toBeDisabled();
  await expect.poll(async () => (await tables()).map((t) => t.status)).toEqual(["APPROVED"]);
  await healthy(page);
});
