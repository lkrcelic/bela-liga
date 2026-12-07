// C1 · the admin's phone scorepad keeps the hand that matters in view of its list (#102): on opening a table the
// newest hand, after a new hand (Ručno or Upiši igru) that hand, after a correction the corrected hand. The list
// shows about seven hands at 390 px, so a match of 8+ hands used to open at hand 1 with the newest hand hidden.
// Since 7.12. the list shows the newest hand at the top (the user: the hand played last comes first).
// The test publishes its own one-table Kolo in "E2E · Novo kolo"; the `night` fixture removes it afterwards.
import type {Page} from "@playwright/test";
import {expect, pickTeams, test} from "../../helpers/c1";
import {addHands, correctHand, enterHand, expectNewestFirst, expectTotal, handRow, handRows, publishTable, startMatch} from "../../helpers/scorepad";

// Hand n lies wholly inside the visible part of the scrolling list "Upisane igre"
async function expectInView(page: Page, n: number) {
  await expect
    .poll(
      () =>
        handRow(page, n).evaluate((row) => {
          const list = row.closest('[aria-label="Upisane igre"]');
          if (!list) return false;
          const r = row.getBoundingClientRect();
          const l = list.getBoundingClientRect();
          return r.top >= l.top - 1 && r.bottom <= l.bottom + 1;
        }),
      {message: `Igra ${n} se vidi u popisu igara`},
    )
    .toBe(true);
}

test("admin na semaforu vidi najnoviju igru na vrhu popisa kad otvori stol i kad upiše igru, a ispravljenu nakon ispravka (#102)", async ({as, db, night, healthy}) => {
  const {home, away} = await pickTeams(db, night.league.id);
  const table = await publishTable(night.admin, db, night.league.id, night.night, [home.id, away.id]);
  const matchId = await startMatch(night.admin, table.roundId);
  // eight hands where team1 called and took 100 of 162: 800 : 496, still under 1001
  await addHands(night.admin, matchId, Array.from({length: 8}, () => ({caller: 1 as const, game1: 100})));

  // the admin's scorepad (team1 on the left): Tko igra first, then the board, opened at the newest hand
  const page = await as("admin");
  await page.goto(`/league/${night.league.id}/daily-standings/table/${table.roundId}`);
  await expect(page.getByRole("heading", {name: /^Tko (igra|je igrao) ovu rundu\?$/})).toBeVisible();
  await page.getByRole("button", {name: /^Potvrdi/}).click();
  await expect(handRows(page)).toHaveCount(8);
  await expectInView(page, 8);
  await expectNewestFirst(page, 8);

  // Ručno 50 : 40 → Igra 9 is in view
  await page.getByRole("button", {name: "Ručni unos"}).click();
  await page.getByLabel(`Bodovi ${table.team1.name}`).fill("50");
  await page.getByLabel(`Bodovi ${table.team2.name}`).fill("40");
  await page.getByRole("button", {name: "Spremi igru"}).click();
  await expect(handRows(page)).toHaveCount(9);
  await expectTotal(page, table.team1.name, 850);
  await expectInView(page, 9);

  // Upiši igru: team2 calls and takes 100 → 62 : 100, Igra 10 is in view back on the board
  await enterHand(page, {caller: table.team2.name, points: {team: table.team2.name, game: 100}});
  await expectTotal(page, table.team1.name, 912);
  await expectTotal(page, table.team2.name, 636);
  await expectInView(page, 10);
  await expectNewestFirst(page, 10);

  // a correction of Igra 2 step by step (team1 took 90, not 100 → 90 : 72) comes back with Igra 2 in view, not the newest
  await correctHand(page, 2, {points: {team: table.team1.name, game: 90}});
  await expect(handRow(page, 2)).toHaveAccessibleName(/^Igra 2: 90 prema 72, /);
  await expectInView(page, 2);
  await healthy(page);
});
