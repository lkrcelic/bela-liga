// Bela blok with the app's teams (REDESIGN_PLAN.md package 5; canvas BlokEkipe, BlokEkipe2, BlokEkipe3,
// BlokEkipePostavke, BlokPoziv, BlokSpEkipe, BlokSpEkipeKraj, BlokKraj, BlokPovijest; answers 23, 34, 35, 39): a
// player picks their team and the opponents, the target, who plays, and the partija is played from both teams' phones
// (a hand saved from the other phone meanwhile makes the entry ask first), Završi partiju, the win screen, the next
// partija of the serija and Povijest.
// A player of a team adds a teammate on the team's page. The teams are the test's own, taken away after it.
import {expect, test} from "../../helpers/fixtures";
import {blokPlayers, blokTeam, dropTeams, enterHand, handRow} from "../../helpers/blok";

const PREFIX = "Blok e2e ";

test("ekipe iz aplikacije: Tko igra, igre s oba mobitela, pitanje za igru s druge naprave, Završi partiju, pobjeda, nova partija serije i Povijest", async ({as, db, world, healthy}) => {
  await dropTeams(db, PREFIX);
  const [a1, a2, b1, b2] = blokPlayers(world, 4, 4);
  const ours = await blokTeam(db, `${PREFIX}Asovi`, [a1.id, a2.id]);
  const theirs = await blokTeam(db, `${PREFIX}Baje`, [b1.id, b2.id]);
  try {
    const page = await as(a1.username);
    await page.goto("/blok/nova");
    await page.getByRole("link", {name: /Ekipe iz aplikacije/}).click();
    // one team of their own: it starts at the opponent (note c3)
    await expect(page).toHaveURL(/korak=protivnik/);
    await expect(page.getByRole("button", {name: `Tvoja ekipa: ${ours.name}, promijeni`})).toBeVisible();
    await page.getByRole("button", {name: new RegExp(`^${theirs.name}`)}).click();
    await page.getByRole("button", {name: "Kreni"}).click();
    await page.getByRole("radiogroup", {name: "Igra se do"}).getByRole("radio", {name: "501"}).click();
    await page.getByRole("button", {name: "Dalje"}).click();
    // Tko igra ovu partiju?: the two players a team, then Započni igru
    await expect(page.getByRole("heading", {name: "Tko igra ovu partiju?"})).toBeVisible();
    await page.getByRole("button", {name: "Započni igru"}).click();
    await expect(page).toHaveURL(/\/blok\/partija\/\d+$/);
    const gameId = Number(page.url().split("/").pop());
    await healthy(page);

    // hand 1 from our phone: we called and took 162 with 100 in zvanja
    await page.getByRole("button", {name: "Upiši igru", exact: true}).click();
    await enterHand(page, {caller: ours.name, side: ours.name, points: "162", zvanja: [100]});
    await expect(handRow(page, 1)).toHaveAccessibleName(/^Igra 1: 262 prema 0,/);

    // our phone opens the next hand; meanwhile the opponents enter one from theirs (their team on their left)
    await page.getByRole("button", {name: "Upiši igru", exact: true}).click();
    const them = await as(b1.username);
    await them.goto(`/blok/partija/${gameId}`);
    await expect(handRow(them, 1)).toHaveAccessibleName(/^Igra 1: 0 prema 262,/);
    await them.getByRole("button", {name: "Upiši igru", exact: true}).click();
    await enterHand(them, {caller: theirs.name, side: theirs.name, points: "162", zvanja: [100]});
    await expect(handRow(them, 2)).toHaveAccessibleName(/^Igra 2: 262 prema 0, ukupno 262 prema 262/);

    // ours, saved from the board without their hand, asks first; Upiši i ovu counts it as a new hand
    await enterHand(page, {caller: ours.name, side: ours.name, points: "162", zvanja: [100]});
    await expect(page.getByRole("heading", {name: "Je li ovo nova igra?"})).toBeVisible();
    await page.getByRole("button", {name: "Upiši i ovu"}).click();
    await expect(handRow(page, 3)).toHaveAccessibleName(/^Igra 3: 262 prema 0, ukupno 524 prema 262/);
    expect(await db.blokHand.count({where: {game_id: gameId}})).toBe(3);

    // 524 reached 501: Završi partiju, the win screen in our colour, the serija 1 : 0
    await page.getByRole("button", {name: "Završi partiju"}).click();
    await expect(page.getByRole("heading", {name: `Pobjeda, ${ours.name}!`})).toBeAttached();
    await page.getByRole("tab", {name: "Ukupno"}).click();
    await expect(page.getByRole("tabpanel")).toHaveText(new RegExp(`${ours.name}.*524 boda.*1.*${theirs.name}.*262 boda.*0`));
    const game = await db.blokGame.findUniqueOrThrow({where: {id: gameId}});
    expect([game.winner, game.score1, game.score2]).toEqual([1, 524, 262]);
    await healthy(page);

    // Nova partija of the same serija: Tko igra with this partija's players, Započni igru, the serija at 1 : 0
    await page.getByRole("button", {name: "Nova partija"}).click();
    await expect(page.getByRole("heading", {name: "Tko igra ovu partiju?"})).toBeVisible();
    await expect(page.getByText("Predloženi su igrači iz zadnje partije ove serije.")).toBeVisible();
    await page.getByRole("button", {name: "Započni igru"}).click();
    await expect(page).toHaveURL(new RegExp(`/blok/partija/(?!${gameId}$)\\d+$`));
    await expect(page.getByRole("img", {name: "Pobjede u seriji: 1"})).toBeVisible();
    const games = await db.blokGame.findMany({where: {series_id: game.series_id}, orderBy: {id: "asc"}, include: {players: true}});
    expect(games.map((g) => [g.winner, g.players.length])).toEqual([
      [1, 4],
      [null, 4],
    ]);

    // Povijest: the partija with the serija after it, for both teams
    await page.goto("/blok");
    await page.getByRole("link", {name: "Povijest"}).click();
    await expect(page.getByRole("link", {name: `${ours.name} · ${theirs.name}, 524 : 262, serija 1 : 0`})).toBeVisible();
    await them.goto("/blok/povijest");
    await expect(them.getByRole("link", {name: `${theirs.name} · ${ours.name}, 262 : 524, serija 0 : 1`})).toBeVisible();

    // its public result opens without an account
    const guest = await as("guest");
    const publicId = game.public_id;
    await guest.goto(`/blok/r/${publicId}`);
    await expect(guest.getByRole("heading", {name: `${ours.name} · ${theirs.name}: 524 : 262`})).toBeAttached();
    await healthy(guest);
  } finally {
    await dropTeams(db, PREFIX);
  }
});

test("igrač ekipe dodaje suigrača s računom na stranici ekipe: plavi gumb Dodaj igrača otvara pretragu, Odustani i dodani igrač je zatvaraju", async ({as, db, world}) => {
  await dropTeams(db, `${PREFIX}Dodaj`);
  const [p1, p2, p3] = blokPlayers(world, 8, 3);
  const team = await blokTeam(db, `${PREFIX}Dodaj`, [p1.id, p2.id]);
  try {
    const page = await as(p1.username);
    // Dodaj suigrača is on the team's Igrači (since the redesign, STATISTIKA_PLAN.md package 0)
    await page.goto(`/teams/${team.id}/igraci`);
    // a blue "Dodaj igrača" button first; it opens the search, focused (DECISIONS 207)
    const search = page.getByRole("searchbox", {name: "Dodaj igrača u ekipu"});
    await expect(search).toHaveCount(0);
    await page.getByRole("button", {name: "Dodaj igrača", exact: true}).click();
    await expect(search).toBeFocused();
    // Odustani closes it again
    await page.getByRole("button", {name: "Odustani"}).click();
    await expect(search).toHaveCount(0);
    await page.getByRole("button", {name: "Dodaj igrača", exact: true}).click();
    await search.fill(p3.username);
    await page.getByRole("button", {name: `Dodaj ${p3.name} u ekipu`}).click();
    await expect(page.getByRole("link", {name: new RegExp(p3.name)})).toBeVisible();
    expect(await db.teamPlayer.count({where: {team_id: team.id}})).toBe(3);
    // the player added, the search closes and the button is back
    await expect(search).toHaveCount(0);
    await expect(page.getByRole("button", {name: "Dodaj igrača", exact: true})).toBeVisible();
  } finally {
    await dropTeams(db, `${PREFIX}Dodaj`);
  }
});

test("igrač bez ekipe kreira ekipu u Bloku: suigrač s računom, zauzeto ime se odbija, a nova ekipa odmah bira protivnika", async ({as, db, world}) => {
  await dropTeams(db, `${PREFIX}Nova`);
  const [me, partner] = blokPlayers(world, 1, 2);
  try {
    const page = await as(me.username);
    await page.goto("/blok/ekipe");
    await expect(page.getByRole("heading", {name: "Još nemaš ekipu"})).toBeVisible();
    await page.getByRole("button", {name: "Kreiraj ekipu"}).click();
    const sheet = page.getByRole("dialog", {name: "Nova ekipa"});
    await sheet.getByRole("searchbox", {name: "Traži suigrača"}).fill(partner.username);
    await sheet.getByRole("listitem").filter({hasText: partner.name}).getByRole("button", {name: "Odaberi"}).click();
    // a name another team has is refused
    await sheet.getByRole("textbox", {name: "Ime ekipe"}).fill(world.teams.player.name);
    await sheet.getByRole("button", {name: "Kreiraj ekipu"}).click();
    await expect(sheet.getByText("Ekipa s tim imenom već postoji.")).toBeVisible();
    await sheet.getByRole("textbox", {name: "Ime ekipe"}).fill(`${PREFIX}Nova`);
    await sheet.getByRole("button", {name: "Kreiraj ekipu"}).click();
    // the new team is the player's side, and the page goes on to the opponent
    await expect(page).toHaveURL(/korak=protivnik&ekipa1=\d+/);
    await expect(page.getByRole("button", {name: `Tvoja ekipa: ${PREFIX}Nova, promijeni`})).toBeVisible();
    const team = await db.team.findFirstOrThrow({where: {team_name: `${PREFIX}Nova`}, include: {teamPlayers: true, leagueTeams: true}});
    expect(team.teamPlayers.map((t) => t.player_id).sort()).toEqual([me.id, partner.id].sort());
    expect(team.leagueTeams).toHaveLength(0);
  } finally {
    await dropTeams(db, `${PREFIX}Nova`);
  }
});

// DECISIONS 131: a team's name in Upis igre in three steps (normal, a bit smaller, two tiny lines). In the side's card
// the name and the game points (large, canvas A6.1) fit above the strip, level on both sides; in Tko je zvao the name stays in its row; the name is
// shown whole on every screen, also after a taller screen gives it a bigger font at the same width.
test("Upis igre s dugim imenima ekipa: ime i bodovi igre stanu u karticu iznad trake, a ime se vidi cijelo na svakoj visini ekrana", async ({as, db, world, healthy}) => {
  // the two names, deleted by name before and after (not by a prefix another test could share)
  const named = ["Fit Bele s Kvarnera", "Fit Dvajst do Grge Janke i Pere"];
  const drop = () => db.team.deleteMany({where: {team_name: {in: named}}});
  await drop();
  const [a1, a2, b1, b2] = blokPlayers(world, 16, 4);
  // in Tko je zvao one line at 13 px (the shortest screens) but not at 15 px in the same width, so a taller screen has
  // to fit it again
  const ours = await blokTeam(db, named[0], [a1.id, a2.id]);
  // the user's long name (8.12.): two tiny lines
  const theirs = await blokTeam(db, named[1], [b1.id, b2.id]);
  try {
    const page = await as(a1.username);
    await page.goto("/blok/nova");
    await page.getByRole("link", {name: /Ekipe iz aplikacije/}).click();
    await page.getByRole("button", {name: new RegExp(`^${theirs.name}`)}).click();
    await page.getByRole("button", {name: "Kreni"}).click();
    await page.getByRole("button", {name: "Dalje"}).click();
    await page.getByRole("button", {name: "Započni igru"}).click();
    await expect(page).toHaveURL(/\/blok\/partija\/\d+$/);
    await page.getByRole("button", {name: "Upiši igru", exact: true}).click();
    await expect(page.getByRole("heading", {name: /Upis igre/})).toBeAttached();

    // what is wrong with the names on the screen: cut ("…"), out of the card or the row, the game points under the
    // strip, the two sides' game points not level
    const names = [ours.name, theirs.name];
    const cards = page.getByRole("radiogroup", {name: "Igra: upis za ekipu"}).getByRole("radio");
    const rows = page.getByRole("radiogroup", {name: "Tko je zvao"}).getByRole("radio");
    await expect(cards).toHaveCount(2);
    await expect(rows).toHaveCount(2);
    // found by their text, not by how deep they sit: the name, then the game points (large) and the total (in the strip)
    // as the first two numbers after it; the name is cut when a box around it that clips has more in it than it shows
    const wrong = async () => {
      const inCards = await cards.evaluateAll((all, names) => {
        const out: string[] = [];
        const levels: number[] = [];
        for (const card of all) {
          const leaves = [...card.querySelectorAll("span")].filter((e) => e.children.length === 0 && (e.textContent ?? "").trim() !== "");
          const name = leaves.find((e) => names.includes(e.textContent ?? ""));
          const [large, total] = leaves.filter((e) => /^\d+$/.test(e.textContent ?? ""));
          if (!name || !large || !total) {
            out.push(`no name, game points or total in ${card.getAttribute("aria-label")}`);
            continue;
          }
          const clips: HTMLElement[] = [];
          for (let e = name.parentElement; e && e !== card; e = e.parentElement) if (getComputedStyle(e).overflow !== "visible") clips.push(e);
          let strip: Element = total;
          while (strip.parentElement && strip.parentElement !== card) strip = strip.parentElement;
          const [c, n, t, s] = [card, clips[0] ?? name, large, strip].map((e) => e.getBoundingClientRect());
          if (clips.some((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)) out.push(`${name.textContent}: cut in the card`);
          if (n.top < c.top) out.push(`${name.textContent}: above the card`);
          if (n.bottom > t.top + 0.5) out.push(`${name.textContent}: into the game points`);
          if (t.bottom > s.top + 0.5) out.push(`${name.textContent}: the game points into the strip`);
          levels.push(t.bottom);
        }
        if (levels.length === 2 && Math.abs(levels[0] - levels[1]) > 1) out.push(`the game points are not level: ${levels.join(" / ")}`);
        return out;
      }, names);
      const inRows = await rows.evaluateAll((all, names) => {
        const out: string[] = [];
        for (const row of all) {
          const name = [...row.querySelectorAll("span")].find((e) => e.children.length === 0 && names.includes(e.textContent ?? ""));
          if (!name) {
            out.push(`no name in Tko je zvao ${row.getAttribute("aria-label")}`);
            continue;
          }
          const clips: HTMLElement[] = [];
          for (let e = name.parentElement; e && e !== row; e = e.parentElement) if (getComputedStyle(e).overflow !== "visible") clips.push(e);
          const [r, n] = [row, clips[0] ?? name].map((e) => e.getBoundingClientRect());
          if (clips.some((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)) out.push(`${name.textContent}: cut in Tko je zvao`);
          if (n.top < r.top || n.bottom > r.bottom) out.push(`${name.textContent}: out of its Tko je zvao row`);
        }
        return out;
      }, names);
      return [...inCards, ...inRows];
    };

    // the iPhone 16 in Safari and from the home screen, its shortest browser (13 px in Tko je zvao) and back to 15 px at
    // the same width, then the short screens of #122
    for (const [width, height] of [[393, 659], [393, 759], [393, 553], [393, 659], [390, 664], [375, 667], [360, 660], [375, 553], [393, 759]]) {
      await page.setViewportSize({width, height});
      await expect.poll(wrong, {message: `${width} × ${height}`}).toEqual([]);
    }
    await page.setViewportSize({width: 390, height: 844});
    await healthy(page);
  } finally {
    await drop();
  }
});
