// C6 · Prijava and Odjava on the phone: logging in with the username or the email in any case (phone keyboards
// capitalize the first letter), a wrong password, a deactivated account (DECISIONS #40), the Google button that is
// only looked at, and Odjava, after which the old session is refused and a page that needs a login opens Prijava,
// which brings the player back to it.
// The logins use bez.ekipe (accounts.noTeam): onboarded and in no team, so Početna opens without a sheet or a table.
// Every wrong password is followed by the right one, which clears the account's failed-login counts again.
import {PASSWORD} from "../../helpers/fixtures";
import {
  capitalised,
  DEACTIVATED_NOTE,
  dismissInstallSheet,
  expect,
  logIn,
  note,
  openLogin,
  test,
  uniqueUsername,
  whoIsLoggedIn,
  WRONG_API,
  WRONG_NOTE,
  WRONG_PASSWORD,
} from "../../helpers/c6";

// what the player types, made from the account as stored
for (const {how, field, typed} of [
  {how: "korisničkim imenom", field: "username", typed: (stored: string) => stored},
  {how: "korisničkim imenom s velikim slovima i razmacima oko njega", field: "username", typed: (stored: string) => `  ${capitalised(stored)} `},
  {how: "e-poštom u bilo kojim slovima", field: "email", typed: (stored: string) => capitalised(stored)},
] as const) {
  test(`prijava ${how} otvara Početnu kao taj igrač`, async ({as, db, world, healthy}) => {
    const account = await db.player.findUniqueOrThrow({where: {id: world.accounts.noTeam.id}});
    const login = typed(account[field]);
    expect(login.trim().toLowerCase()).toBe(account[field]);
    const page = await as("guest");
    await openLogin(page);
    const answer = await logIn(page, login, PASSWORD);
    expect(answer.status()).toBe(200);

    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("button", {name: "Moj profil"})).toBeVisible();
    expect(await whoIsLoggedIn(page)).toBe(account.username);
    await healthy(page);
  });
}

test("kriva lozinka i nepoznato korisničko ime odbijaju se istim riječima, a točna lozinka zatim prijavljuje", async ({as, world, loginCounts, healthy}) => {
  const {username} = world.accounts.noTeam;
  const page = await as("guest");
  await openLogin(page);

  const wrong = await logIn(page, username, WRONG_PASSWORD);
  expect(wrong.status()).toBe(404);
  expect(await wrong.json()).toEqual({error: WRONG_API});
  await expect(note(page, WRONG_NOTE)).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
  expect(await whoIsLoggedIn(page)).toBeNull();

  // a username nobody has reads the same, so Prijava doesn't tell which usernames exist
  // (its failure is counted under the name, and no right password ever clears it)
  const nobody = uniqueUsername();
  loginCounts.forget(`login:${nobody}`);
  const unknown = await logIn(page, nobody, WRONG_PASSWORD);
  expect(unknown.status()).toBe(404);
  expect(await unknown.json()).toEqual({error: WRONG_API});
  await expect(note(page, WRONG_NOTE)).toBeVisible();

  const right = await logIn(page, username, PASSWORD);
  expect(right.status()).toBe(200);
  await expect(page.getByRole("button", {name: "Moj profil"})).toBeVisible();
  expect(await whoIsLoggedIn(page)).toBe(username);
  await healthy(page);
});

test("Prijava i Registracija nude Google prvi, iznad obrasca (gumb se samo gleda, nikad ne dodiruje)", async ({as, healthy}) => {
  const page = await as("guest");
  await openLogin(page);
  const google = page.getByRole("button", {name: "Prijava s Googleom"});
  await expect(google).toBeEnabled();
  const username = page.getByLabel("Korisničko ime ili Email");
  expect((await google.boundingBox())!.y).toBeLessThan((await username.boundingBox())!.y);
  await healthy(page);

  // Registracija on the phone opens with the two ways, Google first (DECISIONS #76)
  await page.goto("/signup");
  const googleSignup = page.getByRole("button", {name: "Registriraj se s Googleom"});
  await expect(googleSignup).toBeEnabled();
  const withEmail = page.getByRole("button", {name: "Registriraj se emailom"});
  expect((await googleSignup.boundingBox())!.y).toBeLessThan((await withEmail.boundingBox())!.y);
  await healthy(page);
});

test("deaktiviran račun se ne može prijaviti: točna lozinka to kaže, kriva ne otkriva (DECISIONS #40)", async ({as, db, world, healthy}) => {
  const {id, username} = world.accounts.inactive;
  const sessions = () => db.luciaSession.count({where: {userId: id}});
  const before = await sessions();
  const page = await as("guest");
  await openLogin(page);

  const wrong = await logIn(page, username, WRONG_PASSWORD);
  expect(wrong.status()).toBe(404);
  await expect(note(page, WRONG_NOTE)).toBeVisible();

  const right = await logIn(page, username, PASSWORD);
  expect(right.status()).toBe(403);
  await expect(note(page, DEACTIVATED_NOTE)).toBeVisible();
  await expect(note(page, WRONG_NOTE)).toHaveCount(0);
  await expect(page).toHaveURL(/\/login$/);
  expect(await whoIsLoggedIn(page)).toBeNull();
  expect(await sessions()).toBe(before);
  await healthy(page);
});

test("Odjava na Mojem profilu završava sesiju: stari kolačić se odbija, stranica koja traži prijavu otvara Prijavu, a Prijava vraća igrača na nju", async ({
  as,
  api,
  world,
  healthy,
}) => {
  const page = await as("noTeam");
  // the session as this phone holds it, to try it again after Odjava
  const cookie = (await page.context().cookies()).map((c) => `${c.name}=${c.value}`).join("; ");
  const elsewhere = await api("guest");
  expect((await elsewhere.get("/api/auth/me", {headers: {Cookie: cookie}})).status()).toBe(200);

  await page.goto("/profile");
  await page.getByRole("button", {name: "Odjava"}).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", {name: "Prijava", exact: true})).toBeVisible();
  expect(await whoIsLoggedIn(page)).toBeNull();
  // ended on the server too, not only forgotten by this phone
  expect((await elsewhere.get("/api/auth/me", {headers: {Cookie: cookie}})).status()).toBe(401);

  // Rejting needs a login: Prijava opens with the way back, and logging in lands on Rejting
  await openLogin(page, "/ratings");
  await expect(page).toHaveURL(/\/login\?next=%2Fratings$/);
  expect((await logIn(page, world.accounts.noTeam.username, PASSWORD)).status()).toBe(200);
  await expect(page).toHaveURL(/\/ratings$/);
  expect(await whoIsLoggedIn(page)).toBe(world.accounts.noTeam.username);
  await healthy(page);
});

// #79: logging in loads the page it came for in full, past the router's cache (which could replay a redirect to
// Prijava), and that page takes Prijava's place in the page stack, as the client-side replace before it did: Natrag
// still steps back the way the guest came. The browser's history holds the tournament twice (before Prijava, and in
// Prijava's place), so the first Natrag stays on it and the second returns to Nadolazeći turniri.
test("gost koji se prijavi s Prijavi se na turniru vraća se na njega s otvorenom prijavom, a Natrag i dalje ide putem kojim je došao (#79)", async ({
  as,
  world,
  healthy,
}) => {
  const t = world.tournaments.open;
  const page = await as("guest");
  await page.goto("/turniri/nadolazeci");
  await page.getByRole("link", {name: t.name}).click();
  await expect(page).toHaveURL(new RegExp(`/turniri/${t.id}$`));
  await page.getByRole("region", {name: "Prijave otvorene"}).getByRole("button", {name: "Prijavi se", exact: true}).click();
  await page.getByRole("dialog", {name: "Sjedni za stol."}).getByRole("link", {name: "Prijavi se"}).click();
  await expect(page).toHaveURL(new RegExp(`/login\\?next=%2Fturniri%2F${t.id}%3Fprijava%3D1$`));
  await dismissInstallSheet(page);
  expect((await logIn(page, world.accounts.noTeam.username, PASSWORD)).status()).toBe(200);

  await expect(page).toHaveURL(new RegExp(`/turniri/${t.id}\\?prijava=1$`));
  // the sign-up sheet (Bez.ekipe has no team yet: Nova ekipa)
  const sheet = page.getByRole("dialog", {name: "Nova ekipa"});
  await expect(sheet).toBeVisible();
  await sheet.getByRole("button", {name: "Zatvori"}).click();
  await expect(sheet).toHaveCount(0);
  const back = page.getByRole("button", {name: "Natrag"});
  await expect(back).toBeVisible();
  await back.click();
  await expect(page).toHaveURL(new RegExp(`/turniri/${t.id}$`));
  await expect(back).toBeVisible();
  await back.click();
  await expect(page).toHaveURL(/\/turniri\/nadolazeci$/);
  expect(await whoIsLoggedIn(page)).toBe(world.accounts.noTeam.username);
  await healthy(page);
});
