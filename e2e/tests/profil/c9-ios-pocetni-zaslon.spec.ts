// C9 · The app opened from an iPhone's home screen (DECISIONS 220): there, after a screen changed, WebKit now and then
// left the whole screen blank, the tab bar too, until it was scrolled; in Safari it never did. So in the home-screen app
// every new screen (a new path or a new query) is painted again once it is there, as the user's scroll did: a pixel
// down and back; a screen that slides in, once its slide has ended (DECISIONS 221). Chromium can't show the blank screen; it stands in for the iPhone by Apple's vendor and
// navigator.standalone, and the test checks that the repaint comes after each screen, and only in the home-screen app.
// Reads only.
import type {Page} from "@playwright/test";
import {escape} from "../../helpers/c3";
import {expect, test} from "../../helpers/fixtures";

// an iPhone (Apple's vendor), from its home screen or in Safari; the page's scrollTo calls are kept
async function asIphone(page: Page, homeScreen: boolean) {
  await page.addInitScript((standalone) => {
    Object.defineProperty(Navigator.prototype, "vendor", {get: () => "Apple Computer, Inc."});
    Object.defineProperty(Navigator.prototype, "standalone", {get: () => standalone});
    const w = window as unknown as {scrolls: number[]; sliding: number; vtStarted: number};
    w.scrolls = [];
    // each scroll also notes whether a transition was still on screen then
    w.sliding = 0;
    const scrollTo = window.scrollTo.bind(window);
    window.scrollTo = ((x: number, y: number) => {
      w.scrolls.push(y);
      if (document.documentElement.dataset.nav) w.sliding++;
      return scrollTo(x, y);
    }) as typeof window.scrollTo;
    w.vtStarted = 0;
    const d = document as Document & {startViewTransition?: (update: () => Promise<void>) => unknown};
    const start = d.startViewTransition?.bind(d);
    if (start) d.startViewTransition = (update) => (w.vtStarted++, start(update));
  }, homeScreen);
}
// the repaints so far: a scroll one pixel down, then straight back
const repaints = (page: Page) =>
  page.evaluate(() => {
    const s = (window as unknown as {scrolls: number[]}).scrolls;
    return s.filter((y, i) => i > 0 && s[i - 1] === y + 1).length;
  });

test("Aplikacija s početnog zaslona iPhonea klizi i iscrta svaki novi ekran kad klizanje završi (Natjecanja → turnir → Natrag → kartica), a u Safariju toga nema", async ({as, world, healthy}) => {
  const t = world.tournaments.finished;
  const page = await as("player");
  await asIphone(page, true);
  await page.goto("/natjecanja?prikaz=zavrseno");
  await expect.poll(() => repaints(page)).toBe(1);
  await page.getByRole("tabpanel").getByRole("link", {name: new RegExp(`^${escape(t.name)}, `)}).click();
  await expect(page).toHaveURL(new RegExp(`/turniri/${t.id}$`));
  await expect.poll(() => repaints(page)).toBe(2);
  await page.getByRole("button", {name: "Natrag"}).click();
  await expect(page).toHaveURL(/\/natjecanja/);
  await expect.poll(() => repaints(page)).toBe(3);
  await expect(page.getByRole("tabpanel").getByRole("link", {name: new RegExp(`^${escape(t.name)}, `)})).toBeVisible();
  // a new tab changes only the query (?prikaz=): that screen is painted again too
  await page.getByRole("tab", {name: "Tvoje"}).click();
  await expect(page).toHaveURL(/\/natjecanja\?prikaz=tvoje$/);
  await expect.poll(() => repaints(page)).toBe(4);
  // the root keeps no opacity of its own once the frame has passed (the place on the page: appleTouch.test.ts)
  await expect(page.locator("html")).not.toHaveAttribute("style", /opacity/);
  // the screens slid in, as everywhere (DECISIONS 221), and each repaint came once its slide had ended
  // the tournament and Natrag slide; the first page and a new tab don't
  expect(await page.evaluate(() => (window as unknown as {vtStarted: number}).vtStarted)).toBe(2);
  expect(await page.evaluate(() => (window as unknown as {sliding: number}).sliding)).toBe(0);
  await healthy(page);

  // Safari on the iPhone never froze: no repaint there
  const safari = await as("player");
  await asIphone(safari, false);
  await safari.goto("/natjecanja?prikaz=zavrseno");
  await safari.getByRole("tabpanel").getByRole("link", {name: new RegExp(`^${escape(t.name)}, `)}).click();
  await expect(safari).toHaveURL(new RegExp(`/turniri/${t.id}$`));
  await expect(safari.getByRole("button", {name: "Natrag"})).toBeVisible();
  expect(await repaints(safari)).toBe(0);
  await healthy(safari);
});
