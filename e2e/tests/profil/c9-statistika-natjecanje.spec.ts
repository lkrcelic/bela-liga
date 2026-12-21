// C9 · a team's statistics on one competition (STATISTIKA_PLAN.md packages 2, 3, O14, O27, O44, O77; canvas S3, S4): on a
// finished tournament or a played league night the player whose team played opens Statistika, where Moja ekipa is
// chosen and covers that competition only; a tournament's is reduced, with the Bela blok table and the tournament's
// average. Reads only.
import {BYE_TEAM_ID} from "@/app/_lib/bye";
import {leagueNightString} from "@/app/_lib/dates";
import type {Db} from "../../helpers/db";
import {expect, test} from "../../helpers/fixtures";

// a team's counted partije on one competition (closed, published, no bye, no Nedolazak or Preskočen; a league night
// before tonight, the league night that lasts until 08:00)
async function partijeOn(db: Db, teamId: number, where: {league?: number; tournament?: number}, withHands = false) {
  const [{n}] = await db.$queryRaw<{n: number}[]>`
    SELECT count(*)::int n FROM "Match" m JOIN "Round" r ON r.id = m.round_id
    WHERE r.open = false AND r.status = 'PUBLISHED' AND (r.attendance IS NULL OR r.attendance = 'PRESENT')
      AND (r.team1_id = ${teamId} OR r.team2_id = ${teamId}) AND r.team1_id <> ${BYE_TEAM_ID} AND r.team2_id <> ${BYE_TEAM_ID}
      AND (${where.league ?? null}::int IS NULL OR (r.round_date < ${leagueNightString(new Date())}::date AND EXISTS (SELECT 1 FROM "LeagueRound" lr WHERE lr.round_id = r.id AND lr.league_id = ${where.league ?? 0})))
      AND (${where.tournament ?? null}::int IS NULL OR EXISTS (SELECT 1 FROM "TournamentRound" tr WHERE tr.round_id = r.id AND tr.tournament_id = ${where.tournament ?? 0}))
      AND (NOT ${withHands} OR EXISTS (SELECT 1 FROM "BelaResult" b WHERE b.match_id = m.id))`;
  return n;
}

test("Turnir: igrač čija je ekipa igrala otvara Statistiku turnira, s plavim brojačem i Rezultatima iz baze i tablicom Igra", async ({as, world, db, healthy}) => {
  const t = world.tournaments.finished;
  // a player of a team that played the finished tournament
  const [who] = await db.$queryRaw<{username: string; team_id: number}[]>`
    SELECT p.username, tp.team_id FROM "TeamPlayer" tp JOIN "Player" p ON p.id = tp.player_id
    WHERE p.active AND tp.team_id IN (SELECT r.team1_id FROM "Round" r JOIN "TournamentRound" tr ON tr.round_id = r.id WHERE tr.tournament_id = ${t.id} AND r.open = false)
    ORDER BY tp.team_id, p.id LIMIT 1`;
  const partije = await partijeOn(db, who.team_id, {tournament: t.id});
  const withHands = await partijeOn(db, who.team_id, {tournament: t.id}, true);
  const page = await as(who.username);
  await page.goto(`/turniri/${t.id}`);
  // the team's final place as the finished tournament's page says it ("vi ste 4.")
  const poredak = page.getByRole("link", {name: /^Poredak turnira/});
  const place = Number((await poredak.textContent())!.match(/vi ste (\d+)\./)![1]);
  await page.getByRole("link", {name: /^Statistika Moja ekipa i svi/}).click();
  await expect(page).toHaveURL(new RegExp(`/turniri/${t.id}/statistika$`));
  await expect(page.getByText(t.name, {exact: true})).toBeVisible();
  await expect(page.getByRole("tab", {name: "Moja ekipa"})).toHaveAttribute("aria-selected", "true");
  // the blue counter on top, as on a league (DECISIONS 218): the team's partije on the tournament from the database as
  // the big number, five tiles, no line with competitions (the page names the tournament)
  const counter = page.getByRole("region", {name: "Brojač ekipe"});
  await expect(counter.getByRole("group", {name: new RegExp(`^${partije} partij[ae]$`)})).toBeVisible();
  await expect(counter.getByRole("listitem")).toHaveCount(5);
  await expect(counter.getByText(/^u \d+/)).toHaveCount(0);
  const rez = page.getByRole("region", {name: "Rezultati"});
  // closed on entry, as every section (DECISIONS 208)
  await rez.getByRole("button", {expanded: false}).click();
  await expect(rez.getByRole("group", {name: "Pobjede – porazi"})).toContainText(`${place}. mjesto`);
  // Rezultati no longer repeats the counter's partije and points (DECISIONS 218, as on a league, DECISIONS 206)
  await expect(rez.getByRole("group", {name: "Partije", exact: true})).toHaveCount(0);
  await expect(rez.getByRole("group", {name: "Ukupno bodova"})).toHaveCount(0);
  await expect(rez.getByRole("group", {name: "Gol razlika"})).toBeVisible();
  // the Bela blok table: ours and the tournament's average, five rows
  const igra = page.getByRole("region", {name: "Igra"});
  await igra.getByRole("button", {expanded: false}).click();
  const table = igra.getByRole("table", {name: "Igra: mi i prosjek turnira"});
  await expect(table.getByRole("rowheader")).toHaveText(["Zvanja", "Padovi", "Rušenja", "Zvao adut", "Štiglje"]);
  // the table is there because the team has partije with hands on this tournament; the line under it names no number
  // of partije any more (DECISIONS 206)
  expect(withHands).toBeGreaterThan(0);
  await expect(igra.getByText("Prosjek turnira preračunat na vaše partije.", {exact: true})).toBeVisible();
  // no streak or form on a tournament (O25, O45)
  await expect(page.getByRole("list", {name: "Forma: zadnjih 10 partija"})).toHaveCount(0);
  await healthy(page);
});

test("Liga: s večeri lige igrač otvara Statistiku svoje ekipe u toj ligi, samo s njezinim partijama", async ({as, world, db, healthy}) => {
  const team = world.teams.player;
  const league = world.leagues.current;
  // a past night of the league the team played
  const [night] = await db.$queryRaw<{d: string}[]>`
    SELECT to_char(r.round_date, 'YYYY-MM-DD') d FROM "Round" r JOIN "LeagueRound" lr ON lr.round_id = r.id
    WHERE lr.league_id = ${league.id} AND r.open = false AND r.round_date < ${leagueNightString(new Date())}::date AND (r.team1_id = ${team.id} OR r.team2_id = ${team.id})
    ORDER BY r.round_date DESC LIMIT 1`;
  const partije = await partijeOn(db, team.id, {league: league.id});
  const page = await as("player");
  await page.goto(`/league/${league.id}/okupljanje/${night.d}`);
  await page.getByRole("link", {name: /^Statistika Moja ekipa i svi/}).click();
  await expect(page).toHaveURL(new RegExp(`/league/${league.id}/statistika$`));
  await expect(page.getByText(league.name, {exact: true})).toBeVisible();
  await expect(page.getByRole("tab", {name: "Moja ekipa"})).toHaveAttribute("aria-selected", "true");
  // the league's partije in the team's blue counter, which on one league has no line with the competitions
  // (DECISIONS 206, 208)
  const counter = page.getByRole("region", {name: "Brojač ekipe"});
  await expect(counter.getByRole("group", {name: new RegExp(`^${partije} partij[ae]$`)})).toBeVisible();
  await expect(counter.getByText(/^u \d+/)).toHaveCount(0);
  await healthy(page);
});
