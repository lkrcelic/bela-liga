// C3 · Playoff (the format without the Swiss) on the players' phones (DECISIONS 179, 181; canvas Format turnira PO5–PO7),
// on the seeded tournaments (e2e/seed/scenarios/knockout.ts):
// - "Playoff u tijeku", its 1/4 finala: the free pass of place 1 waits for the winner of table 2, still played; the one
//   of place 4 knows its opponent, table 3's winner (PO5).
// - the same 1/4 finala, table 2: Odlazimo gives the match up, and asks first saying so (PO6). The table closes as
//   Predaja, the other team goes on, the team that left reads Predali ste meč. Vrati stol brings both back.
// - the free pass of place 4 leaves from the tournament's page while it waits for the 1/2 finala: asked first (the
//   other team goes on alone), then out with no Tu smo · Želimo uskočiti, which the server would refuse.
// - "Playoff završen": Poredak shares 5th between the 1/4 finala's losers (PO7), and Natjecanja · Završeno says 5th.
// - Kostur (PO3, PO5; DECISIONS 182): Početna's pill shows the whole bracket and opens it; there it is moved, zoomed,
//   and Moja ekipa brings the team's match back to the middle.
import {escape, expect, test} from "../../helpers/c3";
import {phoneOf} from "../../helpers/repasaz";
import type {Db} from "../../helpers/db";

const quarterOf = (db: Db, id: number) =>
  db.round.findMany({where: {tournamentRounds: {some: {tournament_id: id}}, round_number: 1}, orderBy: {bracket_slot: "asc"}, include: {team1: true, team2: true}});

test("slobodan prolaz: ekipa čeka 1/2 finala i zna protiv koga igra, pobjednika stola koji se igra ili ekipu koja je već prošla (PO5)", async ({as, db, world, healthy}) => {
  const id = world.tournaments.knockoutLive.id;
  const [pass1, t2, t3, pass4] = await quarterOf(db, id);
  expect([pass1.bracket_slot, t2.open, t3.open, pass4.bracket_slot]).toEqual([1, true, false, 4]);

  const page = await as(await phoneOf(db, pass1.team1_id));
  await page.goto("/");
  const card = page.getByRole("region", {name: "Slobodan prolaz"});
  await expect(card).toContainText("Slobodan prolaz u 1/4 finala");
  await expect(card).toContainText(
    `Ždrijeb vam je dao prolaz bez igre. Igrate 1/2 finala kad završe svi stolovi 1/4 finala, protiv pobjednika stola ${t2.table_number} (${t2.team1.team_name} – ${t2.team2.team_name}).`
  );
  await expect(card).toContainText("Čekate 1/2 finala");
  // the 1/4 finala's tables, a free pass among them as Slobodan prolaz, never Slobodna runda (a Swiss Kolo's)
  await expect(page.getByRole("tablist", {name: "Poredak i kola"}).getByRole("tab")).toHaveText(["Kostur", /^1\/4 finala/]);
  const panel = page.getByRole("tabpanel");
  await expect(panel).toContainText("Slobodan prolaz");
  await expect(panel).not.toContainText("Slobodna runda");
  await healthy(page);

  // place 4's table beside it is over: its winner
  const winner3 = t3.team1_wins > t3.team2_wins ? t3.team1 : t3.team2;
  const other = await as(await phoneOf(db, pass4.team1_id));
  await other.goto("/");
  await expect(other.getByRole("region", {name: "Slobodan prolaz"})).toContainText(new RegExp(`stolovi 1/4 finala, protiv ekipe ${escape(winner3.team_name)}\\.`));
  await healthy(other);
});

test("kostur na mobitelu: Početna ga pokazuje cijelog i otvara; povlači se, zumira, a Moja ekipa vraća na vaš meč (PO3, PO5)", async ({as, db, world, healthy}) => {
  const id = world.tournaments.knockoutLive.id;
  const [, t2] = await quarterOf(db, id);
  const page = await as(await phoneOf(db, t2.team1_id));
  await page.goto("/");
  // Početna: the Kostur pill, the whole bracket small; a tap opens it on its own page
  await page.getByRole("tablist", {name: "Poredak i kola"}).getByRole("tab", {name: "Kostur"}).click();
  await page.getByRole("link", {name: "Kostur: otvori"}).click();
  await expect(page).toHaveURL(new RegExp(`/turniri/${id}/poredak\\?kostur=1$`));
  await expect(page.getByRole("heading", {name: "Kostur", level: 1})).toBeVisible();

  const map = page.getByRole("region", {name: "Kostur"});
  await expect(map.getByRole("list", {name: "1/4 finala"}).getByRole("group")).toHaveCount(4);
  await expect(map.getByRole("list", {name: "1/2 finala"}).getByRole("group")).toHaveCount(2);
  await expect(map.getByRole("list", {name: "Za 3. mjesto"})).toHaveCount(1);
  // the team's match is marked, and the map opens on it
  const mine = map.locator('[role="group"][aria-current="true"]');
  await expect(mine).toHaveAttribute("aria-label", new RegExp(`^1/4 finala · stol ${t2.bracket_slot}: `));
  const centred = async () => {
    const [m, b] = [await mine.boundingBox(), await map.boundingBox()];
    return Math.abs(m!.x + m!.width / 2 - (b!.x + b!.width / 2)) < 24 && Math.abs(m!.y + m!.height / 2 - (b!.y + b!.height / 2)) < 24;
  };
  await expect.poll(centred).toBe(true);
  // the whole bracket: every match inside the map; + zooms in by a step and − back; a drag moves the board by as much
  // as the finger (up to its edge); Moja ekipa brings the team's match back to the middle
  const view = map.locator("[data-view]");
  const now = async () => (await view.getAttribute("data-view"))!.split(",").map(Number);
  await map.getByRole("button", {name: "Cijeli kostur"}).click();
  const frame = (await map.boundingBox())!;
  await expect
    .poll(async () => {
      const boxes = await Promise.all((await map.getByRole("group").all()).map((g) => g.boundingBox()));
      return boxes.every((b) => b && b.x >= frame.x && b.y >= frame.y && b.x + b.width <= frame.x + frame.width && b.y + b.height <= frame.y + frame.height);
    })
    .toBe(true);
  const [, , fit] = await now();
  expect(fit).toBeLessThan(1);
  await map.getByRole("button", {name: "Povećaj kostur"}).click();
  await expect.poll(async () => (await now())[2]).toBeCloseTo(fit * 1.35, 1);
  await map.getByRole("button", {name: "Smanji kostur"}).click();
  await expect.poll(async () => (await now())[2]).toBeCloseTo(fit, 1);
  await map.getByRole("button", {name: "Povećaj kostur"}).click();
  await expect.poll(async () => (await now())[2]).toBeCloseTo(fit * 1.35, 1);
  const [x0, y0] = await now();
  const box = (await map.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  // within the room the board has (it stops when its edge reaches the middle of the map)
  await page.mouse.move(box.x + box.width / 2 - 100, box.y + box.height / 2 - 50, {steps: 6});
  await page.mouse.up();
  const [x1, y1] = await now();
  expect(Math.abs(x1 - x0 + 100)).toBeLessThanOrEqual(2);
  expect(Math.abs(y1 - y0 + 50)).toBeLessThanOrEqual(2);
  expect(await centred()).toBe(false);
  await map.getByRole("button", {name: "Moja ekipa"}).click();
  await expect.poll(centred).toBe(true);
  await healthy(page);
});

test("organizatorov Poredak na mobitelu: dok Playoff traje kostur, a na kraju konačni poredak s dijeljenim 5. mjestom", async ({as, world, healthy}) => {
  const page = await as("admin");
  await page.goto(`/turniri/${world.tournaments.knockoutLive.id}/upravljanje?view=poredak`);
  const map = page.getByRole("region", {name: "Kostur"});
  await expect(map.getByRole("list", {name: "1/4 finala"}).getByRole("group")).toHaveCount(4);
  await expect(map.getByRole("button", {name: "Cijeli kostur"})).toBeVisible();
  await expect(page.getByRole("region", {name: "U igri"})).toHaveCount(0);
  await healthy(page);
  await page.goto(`/turniri/${world.tournaments.knockoutDone.id}/upravljanje?view=poredak`);
  await expect(page.getByRole("region", {name: "Finale i za 3. mjesto"}).getByRole("listitem")).toHaveCount(4);
  const fifth = page.getByRole("region", {name: "Poraženi u 1/4 finala"}).getByRole("listitem");
  await expect(fifth).toHaveCount(2);
  for (const i of [0, 1]) await expect(fifth.nth(i)).toHaveAttribute("data-place", "5");
  await expect(page.getByRole("region", {name: "Kostur"})).toHaveCount(0);
  await healthy(page);
});

test.describe("Odlazimo za stolom 1/4 finala", () => {
  let tableId = 0;
  test.afterEach(async ({admin, db, world}) => {
    // a run that stopped half-way: Vrati stol puts the seed back (the test itself does it and checks it)
    if (tableId && !(await db.round.findUniqueOrThrow({where: {id: tableId}})).open) {
      await admin.post(`/api/admin/tournaments/${world.tournaments.knockoutLive.id}/tables/${tableId}/restore`);
    }
  });

  test("predaja meča: potvrda kaže što znači, stol se zatvori kao Predaja, protivnik ide dalje, a ekipa vidi Predali ste meč (PO6)", async ({as, admin, db, world, healthy}) => {
    const id = world.tournaments.knockoutLive.id;
    const [, t2] = await quarterOf(db, id);
    expect(t2.open).toBe(true);
    tableId = t2.id;
    const [leaver, stays] = [t2.team1, t2.team2];

    const page = await as(await phoneOf(db, leaver.team_id));
    await page.goto("/");
    await page.getByRole("button", {name: "Odlazimo"}).click();
    const sheet = page.getByRole("dialog", {name: "Odlazite?"});
    await expect(sheet).toContainText(
      `Predajete meč 1/4 finala ekipi ${stays.team_name}. ${stays.team_name} idu u 1/2 finala, a vi završavate turnir iza ostalih poraženih u 1/4 finala. Odigrane partije ostaju.`
    );
    await sheet.getByRole("button", {name: "Odlazimo"}).click();
    await expect(page.getByRole("region", {name: "Predali ste meč"})).toBeVisible();

    // the table: closed, won by the team that stayed (1 game), a no-show it reported by the leaving team's player
    const given = await db.round.findUniqueOrThrow({where: {id: t2.id}});
    expect([given.open, given.attendance, given.attendance_team_id, given.team1_wins, given.team2_wins]).toEqual([false, "NO_SHOW", stays.team_id, 0, 1]);
    const out = await db.tournamentTeam.findUniqueOrThrow({where: {tournament_id_team_id: {tournament_id: id, team_id: leaver.team_id}}});
    expect([out.excluded_reason, out.excluded_kolo]).toEqual(["LEFT", 1]);
    // the tournament's page: Predali ste, not Isključio vas je organizator
    await page.goto(`/turniri/${id}`);
    await expect(page.getByRole("region", {name: "Isključeni ste iz turnira"})).toContainText(`Predali ste meč 1/4 finala ekipi ${stays.team_name} (Odlazimo).`);
    await healthy(page);

    // the organizer's Kola: Predaja; the round over, the 1/2 finala waits as a draft
    const read = (await (await admin.get(`/api/admin/tournaments/${id}`)).json()) as {results: {kolos: {number: number; tables: {id: number; state?: {label: string}}[]}[]}};
    expect(read.results.kolos.find((k) => k.number === 1)!.tables.find((x) => x.id === t2.id)!.state?.label).toBe("Predaja");
    expect(await db.round.count({where: {tournamentRounds: {some: {tournament_id: id}}, round_number: 2}})).toBe(2);

    // Vrati stol: the match is open again with the team that left back in, and the 1/2 finala's draft made from it goes
    const back = await admin.post(`/api/admin/tournaments/${id}/tables/${t2.id}/restore`);
    expect(back.ok(), await back.text()).toBeTruthy();
    const reopened = await db.round.findUniqueOrThrow({where: {id: t2.id}});
    expect([reopened.open, reopened.attendance, reopened.team1_wins, reopened.team2_wins]).toEqual([true, "PRESENT", 0, 0]);
    const returned = await db.tournamentTeam.findUniqueOrThrow({where: {tournament_id_team_id: {tournament_id: id, team_id: leaver.team_id}}});
    expect([returned.excluded_at, returned.excluded_reason, returned.active]).toEqual([null, null, true]);
    expect(await db.round.count({where: {tournamentRounds: {some: {tournament_id: id}}, round_number: 2}})).toBe(0);
    await page.goto("/");
    await expect(page.getByRole("button", {name: /^STOL \d+\s*1\/4 finala · 1 partija/})).toBeVisible();
  });
});

test.describe("Odlazimo između rundi playoffa", () => {
  let left = 0;
  test.afterEach(async ({db, world}) => {
    // nobody comes back into a bracket by the app (DECISIONS 179), so the seed's team is put back in the database
    if (left) await db.tournamentTeam.update({where: {tournament_id_team_id: {tournament_id: world.tournaments.knockoutLive.id, team_id: left}}, data: {active: true, left_at: null}});
    left = 0;
  });

  test("ekipa koja čeka 1/2 finala odlazi sa stranice turnira: potvrda kaže da protivnik prolazi bez igre, a nakon toga nema Tu smo · Želimo uskočiti", async ({as, db, world, healthy}) => {
    const id = world.tournaments.knockoutLive.id;
    const [, , , pass4] = await quarterOf(db, id);
    const team = pass4.team1_id;
    const page = await as(await phoneOf(db, team));
    await page.goto(`/turniri/${id}`);
    const card = page.getByRole("region", {name: "Tvoja ekipa"});
    await expect(card).toContainText("1/2 finala uskoro: kreće kad svi stolovi završe.");
    await card.getByRole("button", {name: "Odlazimo"}).click();
    const sheet = page.getByRole("dialog", {name: "Odlazite s turnira?"});
    await expect(sheet).toContainText("Ne ulazite u iduću rundu: vaš protivnik u njoj prolazi bez igre. Odigrani mečevi ostaju.");
    left = team;
    await sheet.getByRole("button", {name: "Odlazimo"}).click();
    await expect(sheet).toHaveCount(0);

    // out: inactive, not excluded (it played its round); the tournament's page and Početna offer no way back in
    const entry = await db.tournamentTeam.findUniqueOrThrow({where: {tournament_id_team_id: {tournament_id: id, team_id: team}}});
    expect([entry.active, entry.left_at != null, entry.excluded_at]).toEqual([false, true, null]);
    await page.reload();
    await expect(page.getByRole("region", {name: "Niste potvrdili dolazak"})).toContainText("Otišli ste s turnira. U playoff se više ne ulazi.");
    await expect(page.getByRole("button", {name: "Tu smo · Želimo uskočiti"})).toHaveCount(0);
    await page.goto("/");
    await expect(page.getByRole("main")).toContainText("Otišli ste s turnira. U playoff se više ne ulazi. Vidimo se sljedeći put!");
    await expect(page.getByRole("button", {name: "Tu smo · Želimo uskočiti"})).toHaveCount(0);
    await healthy(page);
  });
});

test("konačni poredak Playoffa: poraženi u 1/4 finala dijele 5. mjesto, i Natjecanja to kažu (PO7)", async ({as, db, world, healthy}) => {
  const id = world.tournaments.knockoutDone.id;
  const quarter = (await quarterOf(db, id)).filter((r) => r.team1_id !== 0 && r.team2_id !== 0);
  expect(quarter).toHaveLength(2);
  const losers = quarter.map((r) => (r.team1_wins > r.team2_wins ? r.team2 : r.team1));

  const page = await as(await phoneOf(db, losers[0].team_id));
  await page.goto(`/turniri/${id}/poredak`);
  await expect(page.getByText("Konačni poredak")).toBeVisible();
  const top = page.getByRole("region", {name: "Finale i za 3. mjesto"}).getByRole("listitem");
  await expect(top).toHaveCount(4);
  const fifth = page.getByRole("region", {name: "Poraženi u 1/4 finala"}).getByRole("listitem");
  await expect(fifth).toHaveCount(2);
  for (const l of losers) await expect(fifth.filter({hasText: l.team_name})).toHaveAttribute("data-place", "5");
  await expect(page.getByText("Bez nositelja: ekipe ispale u istoj rundi dijele mjesto.", {exact: false})).toBeVisible();
  await healthy(page);

  // both losers of the 1/4 finala are 5th in Natjecanja · Završeno (by row the second would be 6th)
  for (const l of losers) {
    const phone = await as(await phoneOf(db, l.team_id));
    await phone.goto("/natjecanja?prikaz=zavrseno");
    const row = phone.getByRole("tabpanel").getByRole("link", {name: new RegExp(`^${escape(world.tournaments.knockoutDone.name)}, `)});
    await expect(row).toHaveAccessibleName(/, Vaše mjesto: 5\.$/);
    await healthy(phone);
  }
});
