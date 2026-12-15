// C3 · A tournament for next Sunday stays a tournament to come (DECISIONS 162, 172), as it went wrong on production on
// 15.12.: "Adventski turnir" was first saved with a date already past, the start time's switch ran at the first read
// (Potvrda dolaska zatvorena, sign-ups closed, the teams not here made inactive), and putting the date right in Podaci
// didn't undo it. Here the organizer makes a Švicarac + playoff tournament the same way, with yesterday's date, three
// teams already signed up; the organizer's screen opens it (the switch runs), then Podaci put it on next Sunday.
// From then on everybody sees a tournament to come: the player's Početna its date and Prijavljeni with no Potvrda
// dolaska nor Tu smo, its page has its sign-ups open (a guest sees Prijavi se), and the organizer's screen says nothing
// of a closed arrival. Its teams are signed up and active again.
import {addTeams, day, editTournament, escape, expect, pickTeams, runClock, test, type Spec} from "../../helpers/c3";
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
