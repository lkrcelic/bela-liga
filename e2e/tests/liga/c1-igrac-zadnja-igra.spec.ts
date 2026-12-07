// C1 · the player's board keeps the hand just saved in view of its list (#107). The list shows about seven hands at
// 390 px, so after Spremi on a match of 10 hands the new hand used to stay hidden below the list: the save answered
// without the new hand's id, and the board scrolls to a hand only when it knows which one was added.
// Since 7.12. the list shows the newest hand at the top (the user: the hand played last comes first).
// The test publishes its own one-table Kolo in "E2E · Novo kolo"; the `night` fixture removes it afterwards.
import type {Page} from "@playwright/test";
import {expect, pickTeams, test} from "../../helpers/c1";
import {addHands, enterHand, expectNewestFirst, expectTotal, handRow, handRows, publishTable, startMatch} from "../../helpers/scorepad";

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

test("igrač nakon Spremi vidi upravo upisanu igru na vrhu popisa i kad meč ima više igara nego stane u popis (#107)", async ({as, api, db, night, healthy}) => {
  const {home, away, phone} = await pickTeams(db, night.league.id);
  const table = await publishTable(night.admin, db, night.league.id, night.night, [home.id, away.id]);
  const matchId = await startMatch(night.admin, table.roundId);
  // nine hands from a teammate's phone, where team1 called and took 100 of 162: 900 : 558, still under 1001
  await addHands(await api(phone), matchId, Array.from({length: 9}, () => ({caller: 1 as const, game1: 100})));

  const page = await as(phone);
  await page.goto(`/ongoing-match/${matchId}`);
  await expect(handRows(page)).toHaveCount(9);
  await expectNewestFirst(page, 9);

  // Upiši igru: team2 calls and takes 100 → 62 : 100, so 962 : 658; Igra 10 is in view back on the board
  await enterHand(page, {caller: table.team2.name, points: {team: table.team2.name, game: 100}});
  await expectTotal(page, table.team1.name, 962);
  await expectTotal(page, table.team2.name, 658);
  await expectInView(page, 10);
  await expectNewestFirst(page, 10);
  await healthy(page);
});
