// #156 · The admin's team page on the phone: the extra admin cards (Slika ekipe, Lige, Zabrana prijava, Obriši ekipu)
// make the page taller than the screen, and the EKIPA card (Statistika, Igrači, Natjecanja, Partije) was squeezed to
// 0 px in the scrolling column, so the admin couldn't reach the roster. The card keeps its height and Igrači opens the
// roster with Dodaj igrača. Reads only.
import {expect, test} from "../../helpers/fixtures";

test("Ekipa (admin, mobitel): kartica EKIPA ima sva četiri retka, a Igrači otvara popis s Dodaj igrača (#156)", async ({as, db, healthy}) => {
  const team = await db.team.findFirstOrThrow({where: {teamPlayers: {some: {}}}, orderBy: {team_id: "asc"}, select: {team_id: true}});
  const page = await as("admin");
  await page.goto(`/teams/${team.team_id}`);
  const boxes = page.getByRole("navigation", {name: "Ekipa"});
  for (const name of [/^Statistika/, /^Igrači/, /^Natjecanja/, /^Partije/]) await expect(boxes.getByRole("link", {name})).toBeVisible();
  // the admin's cards under it are there, so the page is the tall one
  await expect(page.getByRole("button", {name: /Obriši ekipu/}).first()).toBeAttached();
  // all of the card, not a sliver of it
  const box = await boxes.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(await boxes.evaluate((n) => n.scrollHeight));

  await boxes.getByRole("link", {name: /^Igrači/}).click();
  await expect(page).toHaveURL(new RegExp(`/teams/${team.team_id}/igraci$`));
  await expect(page.getByLabel("Dodaj igrača · ime ili korisničko ime", {exact: true})).toBeVisible();
  await healthy(page);
});
