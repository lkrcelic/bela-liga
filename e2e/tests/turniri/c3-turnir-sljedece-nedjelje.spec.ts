// C3 · A tournament for next Sunday stays a tournament to come (DECISIONS 162, 172), as it went wrong on production on
// 15.12.: "Adventski turnir" was first saved with a date already past, the start time's switch ran at the first read
// (Potvrda dolaska zatvorena, sign-ups closed, the teams not here made inactive), and putting the date right in Podaci
// didn't undo it. Here the organizer makes a Švicarac + playoff tournament the same way, with yesterday's date, three
// teams already signed up; the organizer's screen opens it (the switch runs), then Podaci put it on next Sunday.
// From then on everybody sees a tournament to come: the player's Početna its date and Prijavljeni with no Potvrda
// dolaska nor Tu smo, its page has its sign-ups open (a guest sees Prijavi se), and the organizer's screen says nothing
// of a closed arrival. Its teams are signed up and active again.
// The organizer may try Složi Kolo 1 on it to see how it goes, but it stays a sketch until the tournament's day
// (DECISIONS 175): made of every team signed up (nobody can confirm arrival yet), Objavi kolo locked with the day said,
// the route refusing it too, the players seeing no table. On its day the teams that come confirm, the sketch is stale,
// Složi ponovo makes it of them, and Objavi kolo starts the tournament.
import {addTeams, day, editTournament, escape, expect, markArrived, pickTeams, runClock, test, type Spec} from "../../helpers/c3";
import type {Db} from "../../helpers/db";

// teams in no league: a league team's Početna leads with its league night, not with this tournament
async function teamsInNoLeague(db: Db, n: number, phones: number) {
  const leagueTeams = new Set((await db.leagueTeam.findMany({select: {team_id: true}})).map((t) => t.team_id));
  const among = (await db.team.findMany({select: {team_id: true}})).map((t) => t.team_id).filter((id) => !leagueTeams.has(id));
  return pickTeams(db, n, {phones, among});
}

// days from today to next Sunday (a Sunday today: the one after it)
const toSunday = () => {
  const weekday = new Date(`${day()}T12:00:00Z`).getUTCDay();
  return (7 - weekday) % 7 || 7;
};

test("turnir s krivim datumom ispravljen na sljedeću nedjelju: igrač ga vidi kao turnir koji dolazi, s prijavom i bez Potvrde dolaska, organizator bez zatvorenog dolaska", async ({as, admin, db, tournaments, healthy}) => {
  const teams = await teamsInNoLeague(db, 3, 1);
  const [mine] = teams;
  const spec: Spec = {
    name: "Adventski kup",
    date: day(-1),
    gathering_time: "17:30",
    start_time: "18:00",
    rounds: 3,
    max_teams: 8,
    format: "SWISS_PLAYOFF",
    playoff_size: 4,
    repechage: true,
    repechage_fee: 10,
    playoff_best_of: [1, 3],
    third_place_best_of: 1,
  };
  const t = await tournaments.make(spec);
  await addTeams(admin, t.id, teams);
  // the organizer's screen reads it: yesterday's Početak has passed, so the start time's switch runs
  await runClock(admin, t.id);
  const wrong = await db.tournament.findUniqueOrThrow({where: {tournament_id: t.id}});
  expect(wrong.arrival_closed_at, "the switch ran, as on production").not.toBeNull();
  expect(wrong.registrations_open).toBe(false);

  // Podaci: next Sunday, same times
  const sunday = day(toSunday());
  await editTournament(admin, t.id, {...spec, date: sunday});
  await runClock(admin, t.id);
  const right = await db.tournament.findUniqueOrThrow({where: {tournament_id: t.id}, include: {tournamentTeams: true}});
  expect([right.arrival_closed_at, right.registrations_open, right.started_at]).toEqual([null, true, null]);
  expect(right.tournamentTeams.map((e) => [e.status, e.active])).toEqual(teams.map(() => ["REGISTERED", true]));

  // the player's Početna: the tournament to come, its date, the team signed up, nothing of the day
  const page = await as(mine.phone!);
  await page.goto("/");
  const card = page.getByRole("link", {name: `Sljedeći turnir: ${t.name}`});
  await expect(card).toBeVisible();
  const [, m, d] = sunday.split("-").map(Number);
  await expect(page.getByRole("main")).toContainText(new RegExp(`ned ${d}\\. ${m}\\.`));
  await expect(page.getByRole("main")).toContainText(new RegExp(`${escape(mine.name)}\\s*Prijavljeni`));
  await expect(page.getByText(/Potvrda dolaska/)).toHaveCount(0);
  await expect(page.getByRole("button", {name: /Tu smo/})).toHaveCount(0);
  await expect(page.getByRole("button", {name: /^STOL /})).toHaveCount(0);
  await healthy(page);

  // its page: the team signed up, sign-ups open for the others (a guest: Prijave otvorene, Prijavi se)
  await page.goto(`/turniri/${t.id}`);
  await expect(page.getByRole("region", {name: "Prijavljeni ste"})).toContainText(mine.name);
  await expect(page.getByRole("region", {name: "Prijavljene ekipe"}).getByRole("heading")).toHaveText("Prijavljene ekipe · 3");
  await healthy(page);
  const guest = await as("guest");
  await guest.goto(`/turniri/${t.id}`);
  const signUps = guest.getByRole("region", {name: "Prijave otvorene"});
  await expect(signUps).toContainText("otvoreno");
  await expect(signUps.getByRole("button", {name: "Prijavi se"})).toBeVisible();
  await healthy(guest);

  // the organizer's phone: a tournament to come, no closed arrival
  const organizer = await as("admin");
  await organizer.goto(`/turniri/${t.id}/upravljanje`);
  await expect(organizer.getByRole("main")).toContainText(t.name);
  await expect(organizer.getByText(/Potvrda dolaska zatvorena/)).toHaveCount(0);
  await healthy(organizer);
});

test("organizator složi Kolo 1 turnira sljedeće nedjelje da vidi kako ide: samo skica od prijavljenih ekipa, Objavi kolo zaključan do dana turnira, a na dan turnira skicu složi ponovo od ekipa koje su došle i objavi", async ({as, admin, db, tournaments, healthy}) => {
  // four teams in, a fifth on the waiting list (Najviše ekipa 4)
  const teams = await teamsInNoLeague(db, 5, 2);
  const [mine, other, third, fourth, waiting] = teams;
  const sunday = day(toSunday());
  const spec: Spec = {name: "Nedjeljni kup", date: sunday, gathering_time: "17:30", start_time: "18:00", rounds: 3, max_teams: 4};
  const t = await tournaments.make(spec);
  await addTeams(admin, t.id, teams);

  // the organizer's phone: Kola says what Složi makes before the day, and makes it of the four signed up
  const organizer = await as("admin");
  await organizer.goto(`/turniri/${t.id}/upravljanje?view=kola`);
  await expect(organizer.getByText("Do dana turnira Kolo 1 je samo skica, od svih prijavljenih ekipa. Objavljuje se na dan turnira.")).toBeVisible();
  await organizer.getByRole("button", {name: "Složi Kolo 1"}).click();
  await expect(organizer.getByRole("heading", {name: "Skica kola"})).toBeVisible();
  const skica = organizer.getByRole("list", {name: "Skica Kola 1, stolovi"});
  await expect(skica.getByRole("listitem")).toHaveCount(2);
  for (const x of [mine, other, third, fourth]) await expect(skica).toContainText(x.name);
  await expect(skica).not.toContainText(waiting.name);
  const [, m, d] = sunday.split("-").map(Number);
  await expect(organizer.getByText(`Samo skica, od svih prijavljenih ekipa. Kolo se objavljuje na dan turnira (ned ${d}. ${m}.): tada ga složi ponovo, od ekipa koje potvrde dolazak.`)).toBeVisible();
  await expect(organizer.getByRole("button", {name: "Objavi kolo"})).toBeDisabled();
  await healthy(organizer);

  // the route refuses it too, and nothing has started
  const refused = await admin.post(`/api/admin/tournaments/${t.id}/kola/1/publish`);
  expect(refused.ok()).toBe(false);
  expect(await refused.text()).toContain("Kolo se objavljuje na dan turnira. Do tada je samo skica.");
  const before = await db.tournament.findUniqueOrThrow({where: {tournament_id: t.id}});
  expect([before.started_at, before.arrival_closed_at, before.registrations_open]).toEqual([null, null, true]);

  // the player: the tournament to come, no table, nothing of the day
  const page = await as(mine.phone!);
  await page.goto("/");
  await expect(page.getByRole("link", {name: `Sljedeći turnir: ${t.name}`})).toBeVisible();
  await expect(page.getByRole("button", {name: /^STOL /})).toHaveCount(0);
  await expect(page.getByText(/Potvrda dolaska/)).toHaveCount(0);
  await healthy(page);

  // Sunday comes (the date moves to today, Okupljanje 00:00 and Početak 23:59): three of the four come, and the
  // waiting team too; the fourth doesn't. The sketch still seats the fourth, so it is stale
  await db.tournament.update({where: {tournament_id: t.id}, data: {date: new Date(`${day()}T00:00:00.000Z`), gathering_time: "00:00", start_time: "23:59"}});
  await markArrived(admin, t.id, [mine, other, third, waiting]);
  await organizer.reload();
  await expect(organizer.getByText("Popis ekipa se promijenio nakon što je kolo složeno. Složi ga ponovo pa objavi.")).toBeVisible();
  await expect(organizer.getByRole("button", {name: "Objavi kolo"})).toBeDisabled();
  await organizer.getByRole("button", {name: "Složi ponovo"}).click();
  await expect(organizer.getByText(/Popis ekipa se promijenio/)).toHaveCount(0);
  await expect(skica).not.toContainText(fourth.name);
  for (const x of [mine, other, third, waiting]) await expect(skica).toContainText(x.name);
  await organizer.getByRole("button", {name: "Objavi kolo"}).click();
  await expect(organizer.getByRole("heading", {name: "Kolo 1", level: 1})).toBeVisible();
  const started = await db.tournament.findUniqueOrThrow({where: {tournament_id: t.id}});
  expect(started.started_at).not.toBeNull();
  await healthy(organizer);

  // the player's table is on Početna now
  await page.goto("/");
  await expect(page.getByRole("button", {name: /^STOL /})).toBeVisible();
  await healthy(page);
});
