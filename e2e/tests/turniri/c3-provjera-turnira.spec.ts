// C3 · Provjera turnira (DECISIONS 227): the players' check of their table on a tournament day (/api/tournaments/attention)
// asks only while the app is in front, and on a day without the player's tournament only when the app opens or comes
// back to the front, so a forgotten tab or a phone in a pocket doesn't wake the database. The phone's clock is a fake
// one (page.clock) that the test runs on; the page is sent to the background and back by its visibilityState.
import type {Page} from "@playwright/test";
import {expect, makeReady, pickTeams, publishNextKolo, test} from "../../helpers/c3";

const ATTENTION = "/api/tournaments/attention";
const isAttention = (url: string) => new URL(url).pathname === ATTENTION;

// counts the page's checks from here on
function countChecks(page: Page) {
  let n = 0;
  page.on("request", (r) => {
    if (isAttention(r.url())) n++;
  });
  return () => n;
}

// sends the page to the background or back to the front, as a phone does when its screen goes off or comes on
async function setVisible(page: Page, visible: boolean) {
  await page.evaluate((v) => {
    Object.defineProperty(document, "visibilityState", {configurable: true, get: () => (v ? "visible" : "hidden")});
    document.dispatchEvent(new Event("visibilitychange"));
  }, visible);
}

// lets the page finish what the last answer started: React's work and its effects run on MessageChannel tasks (the
// fake clock leaves those alone), so two rounds of a message of our own come after them
async function settled(page: Page) {
  for (let i = 0; i < 2; i++) {
    await page.evaluate(
      () =>
        new Promise<void>((done) => {
          const c = new MessageChannel();
          c.port1.onmessage = () => done();
          c.port2.postMessage(0);
        }),
    );
  }
}

const checked = (page: Page) => page.waitForResponse((r) => isAttention(r.url()) && r.ok());

test("na dan bez turnira aplikacija provjeru turnira pita kad se otvori i kad se vrati na ekran, a ne svakih 10 minuta", async ({as, db}) => {
  const [team] = await pickTeams(db, 1, {phones: 1});
  const page = await as(team.phone!);
  await page.clock.install();
  const checks = countChecks(page);
  const first = checked(page);
  await page.goto("/");
  expect((await (await first).json()).poll_in).toBe(0);

  // 25 minutes with the app open on the screen: no check
  await page.clock.runFor(25 * 60_000);
  // back from the background: one check, and it is the second of all. After 15 minutes the return also reads the
  // profile again (/api/auth/me): that fresh copy of the same player starts no check of its own (DECISIONS 227)
  await setVisible(page, false);
  const back = checked(page);
  const profile = page.waitForResponse((r) => new URL(r.url()).pathname === "/api/auth/me" && r.ok());
  await setVisible(page, true);
  await Promise.all([back, profile]);
  await settled(page);
  expect(checks()).toBe(2);
});

test("na dan turnira u pozadini nema provjere turnira, a čim se aplikacija vrati na ekran provjeri odmah", async ({as, db, admin, tournaments}) => {
  const teams = await pickTeams(db, 6, {phones: 1});
  const t = await makeReady(tournaments.make, admin, teams);
  await publishNextKolo(admin, db, t.id);
  const page = await as(teams[0].phone!);
  await page.clock.install();
  const checks = countChecks(page);
  const first = checked(page);
  await page.goto(`/turniri/${t.id}`);
  expect((await (await first).json()).poll_in).toBeGreaterThan(0);

  // 5 minutes in the background, where a tournament day would ask every 30 s: no check
  await setVisible(page, false);
  await page.clock.runFor(5 * 60_000);
  const back = checked(page);
  await setVisible(page, true);
  await back;
  expect(checks()).toBe(2);
});
