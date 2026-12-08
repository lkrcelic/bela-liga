// Bela blok's helpers (REDESIGN_PLAN.md package 5): players of the blok specs' own, teams they make for a test and take
// away after it, and Upis igre as a player taps it.
import {expect, type Browser, type Page} from "@playwright/test";
import type {Db} from "./db";
import {DESKTOP} from "./devices";
import {PASSWORD} from "./fixtures";
import type {App, World} from "./world";

// The blok specs' own players (scenarios/blok.ts: onboarded, in no team), so a Blok serija, a team or a saying of
// theirs never shows on another spec's screen; `from` keeps the specs that run at the same time on different players
export function blokPlayers(world: World["catalog"], from: number, n: number): {id: number; username: string; name: string}[] {
  const players = world.blok.slice(from, from + n);
  if (players.length < n) throw new Error(`the world has ${world.blok.length} blok players, not ${from + n}: start the app again (app.sh start) for a world with scenarios/blok.ts`);
  return players;
}

// a team of the given players for one test (Ekipe iz aplikacije needs two players a team); `drop` takes it away with
// its serije, partije and hands (onDelete: Cascade)
export async function blokTeam(db: Db, name: string, playerIds: number[]) {
  const team = await db.team.create({data: {team_name: name, founder_id1: playerIds[0], founder_id2: playerIds[1], teamPlayers: {create: playerIds.map((player_id) => ({player_id}))}}});
  return {id: team.team_id, name};
}

export async function dropTeams(db: Db, prefix: string) {
  await db.team.deleteMany({where: {team_name: {startsWith: prefix}}});
}

// Upis igre: who called, the points typed for a side (the other gets the rest of 162), the zvanja of a side; Spremi
export async function enterHand(page: Page, h: {caller: string; side: string; points: string; zvanja?: number[]}) {
  await expect(page.getByRole("heading", {name: /Upis igre/})).toBeAttached();
  await page.getByRole("radiogroup", {name: "Tko je zvao"}).getByRole("radio", {name: h.caller, exact: true}).click();
  await page.getByRole("radio", {name: new RegExp(`^${h.side}: igra \\d+$`)}).click();
  const keys = page.getByRole("group", {name: "Bodovi igre"});
  for (const d of h.points) await keys.getByRole("button", {name: d, exact: true}).click();
  for (const v of h.zvanja ?? []) await page.getByRole("button", {name: new RegExp(`^Zvanje ${v}(,|$)`)}).click();
  await page.getByRole("button", {name: "Spremi", exact: true}).click();
}

// a hand's row on the scorepad, by its number ("Igra 2: 162 prema 0, ukupno 262 prema 162, …")
export const handRow = (page: Page, n: number) => page.getByRole("button", {name: new RegExp(`^Igra ${n}: `)});

// a computer's page logged in as `username`, for the admin's screens in a phone spec (Izreke is on the computer only)
export async function desktopPage(browser: Browser, app: App, username: string): Promise<Page> {
  const address = `10.251.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
  const context = await browser.newContext({...DESKTOP, baseURL: app.baseURL});
  await context.route(`${app.baseURL}/api/**`, (route) => route.continue({headers: {...route.request().headers(), "X-Forwarded-For": address}}));
  const res = await context.request.post("/api/login", {data: {username, password: PASSWORD}, headers: {"X-Forwarded-For": address}});
  expect(res.ok(), `login as ${username}: ${res.status()}`).toBeTruthy();
  return context.newPage();
}
