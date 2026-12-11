// C1 · a banned team in Novo kolo on the phone (DECISIONS 145, 149, 152): under Ne igra and in Tko igra večeras? with
// its red Zabrana, Nije potvrdila (its Tu smo doesn't count) and a Potvrdi dolazak that can't be pressed;
// the inactive team that came plays, with Neaktivna beside its name. The league, its night, the teams and the ban are
// the test's own, made in the database and removed after.
import {expect, test} from "../../helpers/fixtures";
import {leagueNightNow} from "../../helpers/ekipeVeceri";

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const iso = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
// "Zabrana · 21. 12." as playBanChip writes the last day
const chip = (date: string) => `Zabrana · ${Number(date.slice(8, 10))}. ${Number(date.slice(5, 7))}.`;

test("na mobitelu zabranjena ekipa u Novom kolu ne igra: crvena je u Ne igra, a Potvrdi dolazak se ne može stisnuti", async ({as, db, healthy}) => {
  const now = leagueNightNow();
  test.skip(now.nearEight, "08:00 starts another night while the test runs");
  const tag = `${Date.now()}`;
  const until = iso(10);
  const names = {banned: `E2E OZM ${tag} Zabrana`, inactive: `E2E OZM ${tag} Neaktivna`, plain: `E2E OZM ${tag} Obična`};
  const league = await db.league.create({data: {league_name: `E2E · Oznake mobitel ${tag}`, rounds_per_night: 2}});
  const teams = Object.fromEntries(await Promise.all(Object.entries(names).map(async ([k, n]) => [k, await db.team.create({data: {team_name: n}})] as const)));
  const ids = Object.values(teams).map((t) => t.team_id);
  try {
    await db.leagueTeam.createMany({data: Object.entries(teams).map(([k, t]) => ({league_id: league.league_id, team_id: t.team_id, active: k !== "inactive"}))});
    await db.signupBan.create({data: {team_id: teams.banned.team_id, until: new Date(`${until}T00:00:00.000Z`), reason: "E2E oznake mobitel"}});
    // tonight with Potvrda dolaska, started at 00:01 so it is on at any hour: the banned and the inactive team said Tu smo
    const night = new Date(`${now.night}T00:00:00.000Z`);
    await db.leagueNight.create({data: {league_id: league.league_id, night, gathering_time: "00:00", start_time: "00:01"}});
    await db.leagueArrival.createMany({data: [teams.banned, teams.inactive].map((t) => ({league_id: league.league_id, night, team_id: t.team_id}))});

    const page = await as("admin");
    await page.goto(`/league/${league.league_id}/manage?view=create`);
    await expect(page.getByRole("heading", {name: "Novo kolo"})).toBeVisible();
    // only the inactive team that came plays
    const who = page.getByRole("region", {name: "Tko igra večeras"});
    await expect(who.getByRole("status")).toHaveText(/^1 \/ 3\s*ekipa igra večeras$/);
    // Ne igra: the banned team with its Zabrana in red and a Potvrdi dolazak that can't be pressed, the one that didn't
    // come with its Dolazak and Potvrdi dolazak (DECISIONS 152)
    const outList = who.getByRole("list", {name: "Ekipe koje ne igraju"});
    const out = outList.getByRole("listitem");
    const sitsOut = (name: string) => out.filter({hasText: new RegExp(`^${escape(name)}`)});
    await expect(out).toHaveCount(2);
    await expect(sitsOut(names.banned)).toHaveText(new RegExp(`^${escape(names.banned)}\\s*${escape(chip(until))}\\s*Nije potvrdila\\s*Potvrdi dolazak$`));
    await expect(sitsOut(names.banned).getByText(chip(until))).toHaveCSS("color", "rgb(188, 71, 73)");
    await expect(outList.getByRole("button", {name: `Potvrdi dolazak: ${names.banned}`})).toBeDisabled();
    // the test's teams have no players: the plain one says so (Bez igrača), as in the sheet; a ban outweighs it
    await expect(sitsOut(names.plain)).toHaveText(new RegExp(`^${escape(names.plain)}\\s*Bez igrača\\s*Nije potvrdila\\s*Potvrdi dolazak$`));
    await expect(outList.getByRole("button", {name: `Potvrdi dolazak: ${names.plain}`})).toBeEnabled();

    // Tko igra večeras?: the banned team's Tu smo doesn't count and its Potvrdi dolazak is disabled
    await who.getByRole("button", {name: "Sve ekipe"}).click();
    const sheet = page.getByRole("dialog", {name: "Tko igra večeras?"});
    const row = (name: string) => sheet.getByRole("listitem", {name, exact: true});
    await expect(row(names.banned)).toContainText(chip(until));
    await expect(row(names.banned)).toContainText("Nije potvrdila");
    await expect(row(names.banned)).not.toContainText("Tu ·");
    await expect(sheet.getByRole("button", {name: `Potvrdi dolazak: ${names.banned}`})).toBeDisabled();
    await expect(row(names.inactive)).toContainText("Neaktivna");
    await expect(row(names.inactive)).toContainText(/Tu · \d{1,2}:\d{2}/);
    await expect(sheet.getByRole("button", {name: `Otišli: ${names.inactive}`})).toBeEnabled();
    await expect(row(names.plain)).not.toContainText(/Zabrana|Neaktivna/);
    await expect(sheet.getByRole("button", {name: `Potvrdi dolazak: ${names.plain}`})).toBeEnabled();
    await healthy(page);
  } finally {
    await db.signupBan.deleteMany({where: {team_id: {in: ids}}});
    await db.league.deleteMany({where: {league_id: league.league_id}});
    await db.team.deleteMany({where: {team_id: {in: ids}}});
  }
});
