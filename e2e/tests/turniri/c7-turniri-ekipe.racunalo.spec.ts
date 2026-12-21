// C7 · admin Turniri on the computer: the teams listed on the picked tournament's card open their page, as every list
// of teams does: Zadnje prijave (Nadolazeći) and Pobjednici (Završeni, the first three of the standings)
import {expect, test} from "../../helpers/c7";

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

test("u Turnirima na računalu ekipa u Zadnjim prijavama i u Pobjednicima otvara stranicu te ekipe", async ({as, db, world, healthy}) => {
  const page = await as("admin");

  // Nadolazeći: Martinje kup picked, its newest sign-up in Zadnje prijave
  const {open} = world.tournaments;
  await page.goto("/turniri/upravljanje");
  await page.getByRole("region", {name: "Popis turnira"}).getByRole("button", {name: new RegExp(`^${escape(open.name)}`)}).click();
  const latest = page.getByRole("region", {name: "Zadnje prijave"});
  await expect(latest.getByRole("listitem")).toHaveCount(5);
  const newestLink = latest.getByRole("listitem").first().getByRole("link");
  const newest = await db.team.findUniqueOrThrow({where: {team_name: (await newestLink.textContent())!.trim()}});
  expect(await db.tournamentTeam.count({where: {tournament_id: open.id, team_id: newest.team_id}})).toBe(1);
  await newestLink.click();
  await expect(page).toHaveURL(new RegExp(`/teams/${newest.team_id}$`));
  await expect(page.getByRole("heading", {name: newest.team_name, level: 1})).toBeVisible();
  await healthy(page);

  // Završeni: Jesenski kup picked, the winner in Pobjednici
  const {finished} = world.tournaments;
  await page.goto("/turniri/upravljanje");
  await page.getByRole("tab", {name: /^Završeni/}).click();
  await page.getByRole("region", {name: "Popis turnira"}).getByRole("button", {name: new RegExp(`^${escape(finished.name)}`)}).click();
  const top = page.getByRole("region", {name: "Pobjednici"});
  await expect(top.getByRole("listitem")).toHaveCount(3);
  const winnerLink = top.getByRole("listitem").first().getByRole("link");
  const winner = await db.team.findUniqueOrThrow({where: {team_name: (await winnerLink.textContent())!.trim()}});
  expect(await db.tournamentTeam.count({where: {tournament_id: finished.id, team_id: winner.team_id}})).toBe(1);
  await winnerLink.click();
  await expect(page).toHaveURL(new RegExp(`/teams/${winner.team_id}$`));
  await expect(page.getByRole("heading", {name: winner.team_name, level: 1})).toBeVisible();
  await healthy(page);
});
