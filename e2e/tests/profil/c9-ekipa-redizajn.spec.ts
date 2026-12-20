// C9 · the redesigned team page on the phone (STATISTIKA_PLAN.md package 0, canvas Ekipa · redizajn E1–E5, B1–B2):
// the navy card with natjecanja · % pobjeda · trofeji and the trophies as badges (O92), the boxes Igrači · Moja
// natjecanja · Moje partije, Moja natjecanja with its search and Lige / Turniri, Moje partije with the first two tables
// of a night and "Još N partija" (O71), Bedževi, and Vi protiv njih on another team's page (O68). Reads only.
import {BYE_TEAM_ID} from "@/app/_lib/bye";
import type {Db} from "../../helpers/db";
import {expect, test} from "../../helpers/fixtures";

// the team's partije from the database: its closed tables in leagues and tournaments, without the bye, Preskočen and
// Nedolazak (O20)
async function partijeOf(db: Db, teamId: number, against?: number) {
  const rounds = await db.round.findMany({
    where: {
      open: false,
      status: "PUBLISHED",
      OR: against == null ? [{team1_id: teamId}, {team2_id: teamId}] : [{team1_id: teamId, team2_id: against}, {team1_id: against, team2_id: teamId}],
      AND: [{OR: [{leagueRounds: {some: {}}}, {tournamentRounds: {some: {}}}]}, {NOT: [{team1_id: BYE_TEAM_ID}, {team2_id: BYE_TEAM_ID}]}],
    },
    select: {team1_id: true, team1_wins: true, team2_wins: true, attendance: true},
  });
  let won = 0,
    lost = 0;
  for (const r of rounds.filter((x) => x.attendance == null || x.attendance === "PRESENT")) {
    won += r.team1_id === teamId ? r.team1_wins : r.team2_wins;
    lost += r.team1_id === teamId ? r.team2_wins : r.team1_wins;
  }
  return {won, lost, partije: won + lost};
}

test("Moja ekipa: kartica, boksovi, Moja natjecanja s pretragom i Lige / Turniri", async ({as, world, db, healthy}) => {
  const team = world.teams.player;
  const page = await as("player");
  await page.goto(`/teams/${team.id}`);
  const card = page.getByRole("region", {name: team.name});
  await expect(card.getByRole("heading", {name: team.name, level: 1})).toBeVisible();
  await expect(card.getByText("Moja ekipa")).toBeVisible();
  // % pobjeda counts partije (O69), from the database
  const p = await partijeOf(db, team.id);
  const tiles = card.getByRole("list", {name: "Ekipa u brojkama"}).getByRole("listitem");
  await expect(tiles.nth(1)).toHaveText(`${Math.round((p.won / p.partije) * 100)} %pobjeda`);
  const competitions = Number((await tiles.nth(0).textContent())!.match(/^\d+/)![0]);

  const boxes = page.getByRole("navigation", {name: "Ekipa"});
  await expect(boxes.getByRole("link", {name: /^Igrači/})).toBeVisible();
  await expect(boxes.getByRole("link", {name: new RegExp(`^Moje partije ${p.partije} partij`)})).toBeVisible();
  await boxes.getByRole("link", {name: /^Moja natjecanja/}).click();
  await expect(page).toHaveURL(new RegExp(`/teams/${team.id}/natjecanja$`));

  // the card's natjecanja are the rows of Moja natjecanja
  const rows = page.getByRole("list", {name: /^Natjecanja \d{4}\.$/}).getByRole("listitem");
  await expect(rows).toHaveCount(competitions);
  // the leagues the team is in, from the database: every one is listed
  const leagues = await db.leagueTeam.findMany({where: {team_id: team.id}, select: {league: {select: {league_name: true}}}});
  expect(leagues.length).toBeGreaterThan(0);
  const first = leagues[0].league.league_name;
  for (const l of leagues) await expect(page.getByRole("link", {name: new RegExp(l.league.league_name)})).toBeVisible();

  // Turniri leaves no league and keeps the team's tournaments; Sve brings the leagues back
  const tournaments = await db.tournament.findMany({
    where: {tournamentRounds: {some: {round: {open: false, status: "PUBLISHED", OR: [{team1_id: team.id}, {team2_id: team.id}]}}}, cancelled_at: null},
    select: {tournament_name: true},
  });
  await page.getByRole("tab", {name: "Turniri"}).click();
  for (const l of leagues) await expect(page.getByRole("link", {name: new RegExp(l.league.league_name)})).toHaveCount(0);
  await expect(rows).toHaveCount(tournaments.length);
  await page.getByRole("tab", {name: "Sve"}).click();
  await expect(page.getByRole("link", {name: new RegExp(first)})).toBeVisible();

  // the search keeps what matches part of the name, without regard to case; nothing matching says so
  const search = page.getByRole("searchbox", {name: "Traži natjecanje"});
  await search.fill(first.slice(0, 8).toLowerCase());
  await expect(page.getByRole("link", {name: new RegExp(first)})).toBeVisible();
  await search.fill("nema takvog natjecanja");
  await expect(page.getByText("Nijedno natjecanje ne odgovara.")).toBeVisible();
  await healthy(page);
});

test("Moje partije: večer lige pokazuje prva dva stola, Još N partija otvara ostale", async ({as, db, healthy}) => {
  // a team whose latest league night has more than two of its tables
  const [pick] = await db.$queryRaw<{team: number; tables: number}[]>`
    WITH t AS (
      SELECT x.team, r.round_date
      FROM "Round" r
               JOIN "LeagueRound" lr ON lr.round_id = r.id
               CROSS JOIN LATERAL (VALUES (r.team1_id), (r.team2_id)) x(team)
      WHERE r.open = false AND r.status = 'PUBLISHED' AND r.attendance IS NULL AND x.team <> ${BYE_TEAM_ID}
        AND r.team1_id <> ${BYE_TEAM_ID} AND r.team2_id <> ${BYE_TEAM_ID}),
    last AS (SELECT team, max(round_date) d FROM t GROUP BY team)
    SELECT t.team, count(*)::int tables FROM t JOIN last ON last.team = t.team AND last.d = t.round_date
    GROUP BY t.team HAVING count(*) > 2 ORDER BY t.team LIMIT 1`;
  expect(pick, "the generated world has a team with three tables on its last league night").toBeTruthy();
  const more = pick.tables - 2;

  const page = await as("player");
  await page.goto(`/teams/${pick.team}/partije`);
  await page.getByRole("tab", {name: "Lige"}).click();
  const night = page.getByRole("region", {name: /okupljanje/}).first();
  await expect(night.getByText(/^Kolo \d+ · Stol \d+$/)).toHaveCount(2);
  const button = night.getByRole("button", {name: `Još ${more} ${more === 1 ? "partija" : more < 5 ? "partije" : "partija"} ove večeri`});
  await button.click();
  await expect(night.getByText(/^Kolo \d+ · Stol \d+$/)).toHaveCount(pick.tables);
  await expect(button).toHaveCount(0);
  await healthy(page);
});

test("Bedževi: pobjednik završenog turnira ima zlatni bedž na kartici, a dodir otvara Bedževe s tim turnirom", async ({as, api, world, healthy}) => {
  const t = world.tournaments.finished;
  // the winner from the tournament's own results
  const results = await (await (await api("player")).get(`/api/tournaments/${t.id}/results`)).json();
  const winner = {team_id: results.standings[0].team_id as number, team_name: results.standings[0].team.team_name as string};

  const page = await as("player");
  await page.goto(`/teams/${winner.team_id}`);
  const badges = page.getByRole("link", {name: /^Bedževi: /});
  await expect(badges).toBeVisible();
  await expect(badges.getByTitle(`1. mjesto, ${t.name}`)).toBeVisible();
  await badges.click();
  await expect(page).toHaveURL(new RegExp(`/teams/${winner.team_id}/bedzevi$`));
  const trophy = page.getByRole("link", {name: `1. mjesto, ${t.name}`});
  // drawn, not squeezed to nothing when the page grows past the screen (the cards are flex: none, DECISIONS 210)
  // (measured on the card around it: the link keeps its own height while the card that clips it shrinks to 0,
  // and toBeVisible / toBeInViewport both pass on that)
  await expect(trophy).toBeVisible();
  expect((await trophy.locator("xpath=..").boundingBox())!.height).toBeGreaterThan(40);
  await expect(trophy).toHaveAttribute("href", `/turniri/${t.id}`);
  // the medal counts with the word that follows the number, by the Croatian rule: "1 zlato", "2 srebra", "0 bronci"
  // (they read "1 zlata", DECISIONS 210)
  const word = (n: number, [one, few, many]: [string, string, string]) =>
    n % 10 === 1 && n % 100 !== 11 ? one : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? few : many;
  const forms: [string, string, string][] = [
    ["zlato", "zlata", "zlata"],
    ["srebro", "srebra", "srebara"],
    ["bronca", "bronce", "bronci"],
  ];
  const medals = page.getByRole("list", {name: "Trofeji po boji"}).getByRole("listitem");
  await expect(medals).toHaveCount(3);
  for (let i = 0; i < 3; i++) {
    const text = (await medals.nth(i).textContent())!;
    const n = parseInt(text, 10);
    expect(text).toBe(`${n}${word(n, forms[i])}`);
  }
  // under the trophies, the team's achievements (package 6, DECISIONS 195; the note "Ostali bedževi dolaze kasnije." is gone)
  await expect(page.getByRole("region", {name: "Postignuća"}).getByRole("heading", {name: /^Postignuća/})).toBeVisible();
  await expect(page.getByText("Ostali bedževi dolaze kasnije.")).toHaveCount(0);
  await healthy(page);
});

test("Vi protiv njih: na tuđoj ekipi redak za moju ekipu otvara samo partije protiv nje", async ({as, world, db, healthy}) => {
  const mine = world.teams.player;
  // a team the player's team has played
  const table = await db.round.findFirstOrThrow({
    where: {open: false, status: "PUBLISHED", attendance: null, OR: [{team1_id: mine.id}, {team2_id: mine.id}], NOT: [{team1_id: BYE_TEAM_ID}, {team2_id: BYE_TEAM_ID}]},
    select: {team1_id: true, team2_id: true, team1: {select: {team_name: true}}, team2: {select: {team_name: true}}},
    orderBy: {id: "asc"},
  });
  const other = table.team1_id === mine.id ? {id: table.team2_id, name: table.team2.team_name} : {id: table.team1_id, name: table.team1.team_name};

  const page = await as("player");
  await page.goto(`/teams/${other.id}`);
  await expect(page.getByRole("region", {name: other.name}).getByText("Ekipa", {exact: true})).toBeVisible();
  const vs = page.getByRole("navigation", {name: "Vi protiv njih"}).getByRole("link", {name: new RegExp(`^${mine.name}`)});
  // the row: partije my team won and lost against them (O68)
  const ours = await partijeOf(db, mine.id, other.id);
  await expect(vs).toContainText(`${ours.won} – ${ours.lost}`);
  await vs.click();
  await expect(page).toHaveURL(new RegExp(`/teams/${other.id}/partije\\?protiv=${mine.id}$`));
  await expect(page.getByText(`Samo partije protiv: ${mine.name}`)).toBeVisible();
  // the partije between the two teams, from the database: the first tile counts them, P · I from the other team's side
  const h = await partijeOf(db, other.id, mine.id);
  const zbroj = page.getByRole("list", {name: "Zbroj"}).getByRole("listitem");
  await expect(zbroj.nth(0)).toHaveText(new RegExp(`^${h.partije}partij`));
  await expect(zbroj.nth(1)).toHaveText(`${h.won}-${h.lost}P · I`);
  await page.getByRole("link", {name: "Sve partije"}).click();
  await expect(page).toHaveURL(new RegExp(`/teams/${other.id}/partije$`));
  await healthy(page);
});

// DECISIONS 212 (canvas B1): the card's row is the trophies first, then the achievements, four shown and "+N"; a team
// with no trophy shows its achievements there. Teams picked from the finished tournament's, by the API.
test("Red bedževa na kartici: prvo trofeji pa postignuća, četiri i +N; bez trofeja samo postignuća", async ({as, api, world, healthy}) => {
  const player = await api("player");
  const results = await (await player.get(`/api/tournaments/${world.tournaments.finished.id}/results`)).json();
  type Trophy = {title: string; competition: string};
  const teams = await Promise.all(
    (results.standings as {team_id: number}[]).map(async (s) => ({
      id: s.team_id,
      trophies: ((await (await player.get(`/api/teams/${s.team_id}/overview`)).json()).card.trophies as Trophy[]).map((t) => `${t.title}, ${t.competition}`),
      achievements: ((await (await player.get(`/api/teams/${s.team_id}/achievements`)).json()) as {title: string}[]).map((a) => a.title),
    }))
  );
  // more than four badges, so the row ends in +N, with an achievement among the four shown
  const both = teams.find((t) => t.trophies.length > 0 && t.trophies.length < 4 && t.trophies.length + t.achievements.length > 4);
  const alone = teams.find((t) => t.trophies.length === 0 && t.achievements.length > 0);
  expect(both, "a team with trophies and achievements, more than four in all").toBeTruthy();
  expect(alone, "a team with achievements and no trophy").toBeTruthy();

  const page = await as("player");
  for (const team of [both!, alone!]) {
    await page.goto(`/teams/${team.id}`);
    const row = page.getByRole("link", {name: /^Bedževi: /});
    const all = [...team.trophies, ...team.achievements];
    const shown = all.slice(0, 4);
    // the achievements come with their own request: wait for the last one shown
    await expect(row.getByRole("img", {name: shown[shown.length - 1], exact: true})).toBeVisible();
    const badges = row.getByRole("img");
    await expect(badges).toHaveCount(shown.length);
    for (let i = 0; i < shown.length; i++) await expect(badges.nth(i)).toHaveAccessibleName(shown[i]);
    // both has more than four (picked so), alone may have either
    if (all.length > 4) await expect(row).toContainText(`+${all.length - 4}`);
    else await expect(row).not.toContainText("+");
    await expect(row).toHaveAttribute("href", `/teams/${team.id}/bedzevi`);
  }
  await healthy(page);
});
