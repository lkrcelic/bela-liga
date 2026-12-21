// C9 · A quick Natrag while the screen is still sliding in (DECISIONS 217). Natjecanja → a finished tournament →
// Statistika and at once Natrag: on the user's iPhone two view transitions on top of each other left the screen blank
// until it was scrolled. A navigation while a transition is running skips that one and goes through without its own,
// so two never overlap. Reads only.
import {escape} from "../../helpers/c3";
import {expect, test} from "../../helpers/fixtures";

test("Brzo Natrag dok se Statistika još uvlači: prijelaz se preskoči, drugi ne počinje, stranica turnira je odmah tu", async ({as, world, healthy}) => {
  const t = world.tournaments.finished;
  const page = await as("player");
  // count the transitions, and let each slide for 3 s, so Natrag surely comes while Statistika's still runs
  await page.addInitScript(() => {
    const w = window as unknown as {vtStarted: number};
    w.vtStarted = 0;
    const d = document as Document & {startViewTransition?: (update: () => Promise<void>) => unknown};
    const start = d.startViewTransition?.bind(d);
    if (start) d.startViewTransition = (update) => (w.vtStarted++, start(update));
    document.addEventListener("DOMContentLoaded", () => {
      const s = document.createElement("style");
      s.textContent = "::view-transition-old(root),::view-transition-new(root),::view-transition-group(root){animation-duration:3s !important}";
      document.head.append(s);
    });
  });
  await page.goto(`/turniri/${t.id}`);
  await page.getByRole("link", {name: /^Statistika Brojke i najbolji turnira/}).click();
  // Statistika is on screen and still sliding in
  await page.waitForFunction(() => location.pathname.endsWith("/statistika") && document.documentElement.dataset.nav === "forward", null, {polling: "raf"});
  // Natrag at once. Not a Playwright tap: Chromium sends every tap during a view transition to <html> (it "intercepts
  // pointer events", also while the next page loads), so a tap there never reaches Natrag before the transition ends.
  // On the user's iPhone (Safari) it does, which is the freeze; so the button is clicked as Safari's tap would, found by
  // its role and name.
  await page.getByRole("button", {name: "Natrag"}).evaluate((b: HTMLElement) => b.click());
  await expect(page).toHaveURL(new RegExp(`/turniri/${t.id}$`));
  // the running transition was skipped and Natrag started none of its own: one transition in all, none left on screen
  await expect(page.locator("html")).not.toHaveAttribute("data-nav");
  expect(await page.evaluate(() => (window as unknown as {vtStarted: number}).vtStarted)).toBe(1);
  expect(await page.evaluate(() => document.getAnimations().filter((a) => String((a.effect as KeyframeEffect | null)?.pseudoElement ?? "").includes("view-transition")).length)).toBe(0);
  await expect(page.getByRole("link", {name: /^Statistika Brojke i najbolji turnira/})).toBeVisible();
  await healthy(page);
});

test("Na iPhoneu ekrani opet klize: Natjecanja → turnir → Statistika → Natrag → Natrag, svaki s prijelazom koji se završi", async ({as, world, healthy}) => {
  // DECISIONS 221: the transitions were off on an iPhone for a while (DECISIONS 219); the blank screen was the
  // home-screen app's (DECISIONS 220), so they are back. Chromium reports Google's vendor; here it says Apple's, as an
  // iPhone's Safari does
  const t = world.tournaments.finished;
  const page = await as("player");
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "vendor", {get: () => "Apple Computer, Inc."});
    const w = window as unknown as {vtStarted: number};
    w.vtStarted = 0;
    const d = document as Document & {startViewTransition?: (update: () => Promise<void>) => unknown};
    const start = d.startViewTransition?.bind(d);
    if (start) d.startViewTransition = (update) => (w.vtStarted++, start(update));
  });
  await page.goto("/natjecanja?prikaz=zavrseno");
  await page.getByRole("tabpanel").getByRole("link", {name: new RegExp(`^${escape(t.name)}, `)}).click();
  await expect(page).toHaveURL(new RegExp(`/turniri/${t.id}$`));
  await page.getByRole("link", {name: /^Statistika Brojke i najbolji turnira/}).click();
  await expect(page).toHaveURL(new RegExp(`/turniri/${t.id}/statistika$`));
  await expect(page.locator("html")).not.toHaveAttribute("data-nav");
  await page.getByRole("button", {name: "Natrag"}).click();
  await expect(page).toHaveURL(new RegExp(`/turniri/${t.id}$`));
  await expect(page.locator("html")).not.toHaveAttribute("data-nav");
  await page.getByRole("button", {name: "Natrag"}).click();
  await expect(page).toHaveURL(/\/natjecanja/);
  await expect(page.getByRole("tab", {name: "Završeno"})).toHaveAttribute("aria-selected", "true");
  // four screens, each with its transition, and none left on screen
  await expect(page.locator("html")).not.toHaveAttribute("data-nav");
  expect(await page.evaluate(() => (window as unknown as {vtStarted: number}).vtStarted)).toBe(4);
  await healthy(page);
});
