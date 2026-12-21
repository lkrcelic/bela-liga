// C9 · "Svi" on a competition (STATISTIKA_PLAN.md package 3, O21, O46–O51, O77, O85; canvas S5, S6): anyone signed in
// sees a tournament's counter (no Postoci: on Zajednica, DECISIONS 211), the Top 3 lists with "Cijeli poredak" and the records; a player whose team
// played gets the pills Moja ekipa · Svi, anyone else Svi alone. Reads only.
import {BYE_TEAM_ID} from "@/app/_lib/bye";
import {expect, test} from "../../helpers/fixtures";

test("Svi na turniru: brojač partija iz baze, bez Postotaka, Cijeli poredak otvara sve ekipe koje su zvale, bez niza, rekordi otvaraju stol; bez pilula za igrača koji nije igrao", async ({as, world, db, healthy}) => {
  const t = world.tournaments.finished;
  // the tournament's counted partije, and the teams that called the trump at least once there (Najbolji prolaz aduta)
  const [{partije, callers}] = await db.$queryRaw<{partije: number; callers: number}[]>`
    WITH m AS (SELECT m.id, r.team1_id, r.team2_id FROM "Match" m JOIN "Round" r ON r.id = m.round_id JOIN "TournamentRound" tr ON tr.round_id = r.id
               WHERE tr.tournament_id = ${t.id} AND r.open = false AND r.status = 'PUBLISHED' AND (r.attendance IS NULL OR r.attendance = 'PRESENT')
                 AND r.team1_id <> ${BYE_TEAM_ID} AND r.team2_id <> ${BYE_TEAM_ID})
    SELECT (SELECT count(*)::int FROM m) partije,
           (SELECT count(DISTINCT CASE WHEN b.trump_caller_team = 1 THEN m.team1_id ELSE m.team2_id END)::int FROM m JOIN "BelaResult" b ON b.match_id = m.id WHERE b.trump_caller_team IN (1, 2)) callers`;
  const page = await as("bez.ekipe");
  await page.goto(`/turniri/${t.id}`);
  await page.getByRole("link", {name: /^Statistika Brojke i najbolji turnira/}).click();
  await expect(page).toHaveURL(new RegExp(`/turniri/${t.id}/statistika$`));
  // no team of the viewer played: no pills
  await expect(page.getByRole("tablist", {name: "Čija statistika"})).toHaveCount(0);
  // the blue counter (DECISIONS 209): the tournament's partije from the database as the big number, five tiles, no
  // line with competitions (the page names it)
  const counter = page.getByRole("region", {name: "Brojač natjecanja"});
  await expect(counter.getByRole("group", {name: new RegExp(`^${partije} partij[ae]$`)})).toBeVisible();
  await expect(counter.getByRole("listitem")).toHaveCount(5);
  await expect(counter).not.toContainText("bodova zvanja");
  await expect(counter.getByText(/^u \d+/)).toHaveCount(0);
  // no Postoci: they moved to Zajednica, over every competition (DECISIONS 211)
  const prolaz = page.getByRole("region", {name: "Najbolji prolaz aduta"});
  // the finished tournament has more than three teams that called: the list shows three until Cijeli poredak
  expect(callers).toBeGreaterThan(3);
  await expect(prolaz.getByRole("listitem")).toHaveCount(3);
  await prolaz.getByRole("button", {name: `Cijeli poredak (${callers})`}).click();
  await expect(prolaz.getByRole("listitem")).toHaveCount(callers);
  // a tournament has no streak list (O45)
  await expect(page.getByRole("region", {name: "Najdulji niz pobjeda"})).toHaveCount(0);
  await expect(page.getByRole("region", {name: "Postoci"})).toHaveCount(0);
  await expect(page.getByText("Dijeljenja s barem jednim zvanjem")).toHaveCount(0);
  await expect(page.getByRole("region", {name: "Rekordi natjecanja"}).getByRole("link").first()).toHaveAttribute("href", new RegExp(`/turniri/${t.id}/stol/\\d+$`));
  await healthy(page);
});

test("Pilule u ligi: igrač čija je ekipa igrala ima Moja ekipa i Svi; Svi pokazuje i najdulji niz pobjeda; natjecanje koje ne postoji nema statistiku", async ({as, world, healthy}) => {
  const league = world.leagues.current;
  const page = await as("player");
  await page.goto(`/league/${league.id}/statistika`);
  const tabs = page.getByRole("tablist", {name: "Čija statistika"});
  await expect(tabs.getByRole("tab", {name: "Moja ekipa"})).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("region", {name: "Rezultati"})).toBeVisible();
  await tabs.getByRole("tab", {name: "Svi"}).click();
  await expect(page.getByRole("region", {name: "Brojač natjecanja"})).toBeVisible();
  await expect(page.getByRole("region", {name: "Najdulji niz pobjeda"})).toBeVisible();
  // a league or tournament that doesn't exist has no statistics
  expect((await page.request.get("/api/leagues/2000000000/stats")).status()).toBe(404);
  expect((await page.request.get("/api/tournaments/2000000000/stats")).status()).toBe(404);
  await healthy(page);
});

test("Naslov Top 3 kartice otvara i zatvara cijeli poredak, kao Cijeli poredak (DECISIONS 222)", async ({as, world, healthy}) => {
  const league = world.leagues.past1;
  const page = await as("player");
  await page.goto(`/league/${league.id}/statistika`);
  const tabs = page.getByRole("tablist", {name: "Čija statistika"});
  if (await tabs.count()) await tabs.getByRole("tab", {name: "Svi"}).click();
  const list = page.getByRole("region", {name: "Najbolji prolaz aduta"});
  const all = list.getByRole("button", {name: /^Cijeli poredak \(\d+\)$/});
  const every = Number((await all.textContent())!.match(/\((\d+)\)/)![1]);
  expect(every).toBeGreaterThan(3);
  const header = list.getByRole("heading", {name: "Najbolji prolaz aduta"}).getByRole("button");
  await expect(header).toHaveAttribute("aria-expanded", "false");
  await expect(list.getByRole("listitem")).toHaveCount(3);
  // the header opens every team, and the button under the list follows
  await header.click();
  await expect(list.getByRole("listitem")).toHaveCount(every);
  await expect(header).toHaveAttribute("aria-expanded", "true");
  await expect(list.getByRole("button", {name: "Samo prva tri"})).toHaveAttribute("aria-expanded", "true");
  // and closes it again
  await header.click();
  await expect(list.getByRole("listitem")).toHaveCount(3);
  await expect(all).toHaveAttribute("aria-expanded", "false");
  // the button under the list opens it as before, and the header follows
  await all.click();
  await expect(list.getByRole("listitem")).toHaveCount(every);
  await expect(header).toHaveAttribute("aria-expanded", "true");
  await healthy(page);
});
