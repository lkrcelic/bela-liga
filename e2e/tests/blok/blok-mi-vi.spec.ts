// Bela blok's Mi · Vi (REDESIGN_PLAN.md package 5; canvas BlokPrazno, BlokMiVi, BlokSpMiVi, BlokUpisIgre,
// BlokSpMiViKraj): a guest plays on the phone (answer 8), hands are scored by the league's rules, a side reaching the
// target ends the partija with Završi partiju, the win screen counts the serija, Restart starts only the partija
// again (note d1); Upis igre keeps the zvanja and the keypad off until the caller is picked, which a side's box also
// picks (DECISIONS 123, 126) and fits every phone without scrolling (130); a guest's Mi · Vi goes to the account after logging in (answer 42), where it is kept on
// the server and played on through the API (a correction, Završi partiju, Nova partija, Restart, and a new Mi · Vi replacing it). Blok's Mi · Vi row with no
// hand in its partija opens the last finished partija's win screen, on the phone and on the server (DECISIONS 125).
import {expect, PASSWORD, test} from "../../helpers/fixtures";
import {blokPlayers, enterHand, handRow} from "../../helpers/blok";
import {expectNewestFirst} from "../../helpers/scorepad";
import {drawFinger, tapWithTwoFingers} from "../../helpers/touch";

test("gost igra Mi · Vi do 501: igre, Kraj partije i Završi partiju, pobjeda, nova partija, Restart briše samo partiju, a red na Bloku otvara ekran pobjede", async ({as, healthy}) => {
  const page = await as("guest");
  await page.goto("/blok");
  await expect(page.getByRole("heading", {name: "Tvoj bela blok"})).toBeVisible();
  await page.getByRole("link", {name: /Mi protiv Vi/}).click();
  await expect(page).toHaveURL(/\/blok\/mi-vi\/nova$/);
  await page.getByRole("radiogroup", {name: "Igra se do"}).getByRole("radio", {name: "501"}).click();
  await page.getByRole("button", {name: "Kreni"}).click();
  await expect(page).toHaveURL(/\/blok\/mi-vi$/);
  await healthy(page);

  // the bar: Restart is a round icon (no word) next to Home, and "501 · sa zvanjima" sits in the middle of the row
  const restart = page.getByRole("button", {name: "Restart: partija ispočetka"});
  await expect(restart).toHaveText("");
  const header = page.locator("header").filter({has: page.getByRole("button", {name: "Natrag"})});
  const bar = (await header.boundingBox())!;
  const title = (await header.getByText(/501 · sa zvanjima/i).boundingBox())!;
  expect(Math.abs(title.x + title.width / 2 - (bar.x + bar.width / 2))).toBeLessThan(2);

  // 162 and a zvanje of 100 for Mi, who called: 262 : 0, twice
  for (const n of [1, 2]) {
    await page.getByRole("button", {name: "Upiši igru", exact: true}).click();
    await enterHand(page, {caller: "Mi", side: "Mi", points: "162", zvanja: [100]});
    await expect(handRow(page, n)).toHaveAccessibleName(new RegExp(`^Igra ${n}: 262 prema 0, ukupno ${262 * n} prema 0`));
  }
  // the hand played last at the top of the list
  await expectNewestFirst(page, 2);
  // 524 reached the target: no more hands, Završi partiju in Mi's colour
  await expect(page.getByText(/Pobjednik partije: Mi\./)).toBeVisible();
  await expect(page.getByRole("button", {name: "Upiši igru", exact: true})).toHaveCount(0);
  await page.getByRole("button", {name: "Završi partiju"}).click();

  await expect(page.getByRole("heading", {name: "Pobjeda, Mi!"})).toBeAttached();
  const tabpanel = page.getByRole("tabpanel");
  await expect(tabpanel.getByRole("row", {name: /Zvanja/})).toHaveText(/200\s*Zvanja\s*0/);
  await page.getByRole("tab", {name: "Ukupno"}).click();
  await expect(tabpanel.getByText("524 boda")).toBeVisible();
  await healthy(page);

  // canvas Scorepad P2.2: Gotovo and Podijeli in the top corners, Nova serija and Nova partija at the bottom, all four
  // on screen without scrolling also in a phone browser with its bars (390 × 664)
  await page.setViewportSize({width: 390, height: 664});
  for (const action of [
    page.getByRole("link", {name: "Gotovo"}),
    page.getByRole("button", {name: "Podijeli"}),
    page.getByRole("link", {name: "Nova serija"}),
    page.getByRole("button", {name: "Nova partija"}),
  ]) {
    await expect(action).toBeInViewport({ratio: 1});
  }
  await page.setViewportSize({width: 390, height: 844});

  // the next partija of the same serija: Mi has one win
  await page.getByRole("button", {name: "Nova partija"}).click();
  await expect(page.getByRole("img", {name: "Pobjede u seriji: 1"})).toBeVisible();
  await page.getByRole("button", {name: "Upiši igru, zvala je strana Vi"}).click();
  await enterHand(page, {caller: "Vi", side: "Mi", points: "0"});
  await expect(handRow(page, 1)).toHaveAccessibleName(/^Igra 1: 0 prema 252,/);
  // Restart: the partija from 0 : 0 again, no question; the win stays
  await page.getByRole("button", {name: "Restart: partija ispočetka"}).click();
  await expect(page.getByText("Još nema upisanih igara")).toBeVisible();
  await expect(page.getByRole("img", {name: "Pobjede u seriji: 1"})).toBeVisible();

  // it is on the phone: Blok lists it after a reload
  await page.goto("/blok");
  await expect(page.getByRole("link", {name: /^Mi · Vi, 1 : 0/})).toBeVisible();
  await healthy(page);

  // no hand in the partija: the row opens the finished partija's win screen, where the player picks what comes next
  await page.getByRole("link", {name: /^Mi · Vi, 1 : 0/}).click();
  await expect(page).toHaveURL(/\/blok\/mi-vi\/rezultat$/);
  await expect(page.getByRole("heading", {name: "Pobjeda, Mi!"})).toBeAttached();
  await expect(page.getByRole("tabpanel").getByRole("row", {name: /Zvanja/})).toHaveText(/200\s*Zvanja\s*0/);
  await expect(page.getByRole("link", {name: /Nova serija/})).toHaveAttribute("href", "/blok/mi-vi/nova?do=501&zvanja=1");
  await healthy(page);
  // Nova partija goes on with the empty partija already started, not a third one
  await page.getByRole("button", {name: "Nova partija"}).click();
  await expect(page).toHaveURL(/\/blok\/mi-vi$/);
  await expect(page.getByText("Još nema upisanih igara")).toBeVisible();
  await expect(page.getByRole("img", {name: "Pobjede u seriji: 1"})).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(window.localStorage.getItem("blok-mi-vi") ?? "{}").games?.length)).toBe(2);
});

// the user, 24.12.: the league's animation of the numbers after a hand, on Blok too (unit blokBoardChange)
test("nakon upisa i ispravka igre bodovi se odbroje od starih do novih, a red igre se animira kao u ligi", async ({as, healthy}) => {
  const page = await as("guest");
  await page.goto("/blok/mi-vi/nova");
  await page.getByRole("radiogroup", {name: "Igra se do"}).getByRole("radio", {name: "501"}).click();
  await page.getByRole("button", {name: "Kreni"}).click();
  await expect(page).toHaveURL(/\/blok\/mi-vi$/);

  // every number Mi's board shows from now on, the animations the hands' rows start, and the total a pulse starts on
  await page.evaluate(() => {
    const seen = {totals: [] as number[], rows: [] as string[], pulses: [] as number[]};
    (window as unknown as {seen: typeof seen}).seen = seen;
    const look = () => {
      const card = document.querySelector('button[aria-label="Upiši igru, zvala je strana Mi"]')?.parentElement;
      const big = [...(card?.querySelectorAll("[aria-hidden]") ?? [])].map((e) => e.textContent ?? "").find((t) => /^\d+$/.test(t));
      if (big != null && seen.totals[seen.totals.length - 1] !== Number(big)) seen.totals.push(Number(big));
      requestAnimationFrame(look);
    };
    look();
    document.addEventListener("animationstart", (e) => {
      if ((e.target as Element).closest("[data-hand]")) seen.rows.push(e.animationName);
      if (e.animationName === "spPulse") seen.pulses.push(Number((e.target as Element).textContent));
    });
  });
  const seen = () => page.evaluate(() => (window as unknown as {seen: {totals: number[]; rows: string[]; pulses: number[]}}).seen);
  const forget = () => page.evaluate(() => Object.assign((window as unknown as {seen: object}).seen, {totals: [], rows: [], pulses: []}));

  // the first hand: 0 → 162 through the numbers between, and its row slides in
  await page.getByRole("button", {name: "Upiši igru", exact: true}).click();
  await forget();
  await enterHand(page, {caller: "Mi", side: "Mi", points: "162"});
  await expect.poll(async () => (await seen()).totals.at(-1)).toBe(162);
  const up = await seen();
  expect(up.totals[0]).toBe(0);
  expect(up.totals.filter((n) => n > 0 && n < 162).length).toBeGreaterThan(2);
  expect(up.totals).toEqual([...up.totals].sort((a, b) => a - b));
  expect(up.rows).toEqual(["spRowIn"]);

  // corrected to 100 : 62: 162 → 100, and the row flashes
  await handRow(page, 1).click();
  await expect(page.getByRole("heading", {name: /Upis igre|Ispravak/})).toBeAttached();
  await forget();
  await page.getByRole("radio", {name: /^Mi: igra \d+$/}).click();
  const keypad = page.getByRole("group", {name: "Bodovi igre"});
  await keypad.getByRole("button", {name: "Obriši bodove"}).click();
  for (const d of "100") await keypad.getByRole("button", {name: d, exact: true}).click();
  await page.getByRole("button", {name: "Spremi", exact: true}).click();
  await expect(handRow(page, 1)).toHaveAccessibleName(/^Igra 1: 100 prema 62,/);
  await expect.poll(async () => (await seen()).totals.at(-1)).toBe(100);
  const down = await seen();
  expect(down.totals[0]).toBe(162);
  expect(down.totals.filter((n) => n > 100 && n < 162).length).toBeGreaterThan(2);
  expect(down.rows).toEqual(["spRowFlash"]);

  // opening the board again with nothing new: the total stands
  await page.getByRole("button", {name: "Upiši igru", exact: true}).click();
  await forget();
  await page.getByRole("button", {name: "Nazad", exact: true}).click();
  await expect(handRow(page, 1)).toBeVisible();
  await expect.poll(async () => (await seen()).totals.length).toBeGreaterThan(0);
  expect(await seen()).toEqual({totals: [100], rows: [], pulses: []});

  // the winning hand, 100 + 412 = 512: Mi's number pulses, only once the count has (nearly) arrived
  await page.getByRole("button", {name: "Upiši igru", exact: true}).click();
  await forget();
  await enterHand(page, {caller: "Mi", side: "Mi", points: "162", zvanja: [200, 50]});
  await expect(page.getByText(/Pobjednik partije: Mi\./)).toBeVisible();
  await expect.poll(async () => (await seen()).pulses.length).toBe(1);
  expect((await seen()).pulses[0]).toBeGreaterThan(490);
  await healthy(page);
});

test("Upis igre: dok nije odabrano Tko je zvao, zvanja i tipkovnica su ugašeni, a strane i Tko je zvao rade", async ({as, healthy}) => {
  const page = await as("guest");
  await page.goto("/blok/mi-vi/nova");
  await page.getByRole("button", {name: "Kreni"}).click();
  await expect(page).toHaveURL(/\/blok\/mi-vi$/);

  // Upiši igru opens it with no caller: Tko je zvao and the sides' boxes take a tap (A5, DECISIONS 126), the zvanja and
  // the keypad don't, and no side is picked yet
  await page.getByRole("button", {name: "Upiši igru", exact: true}).click();
  await expect(page.getByRole("heading", {name: /^Upis igre, \d+\. igra$/})).toBeAttached();
  const caller = page.getByRole("radiogroup", {name: "Tko je zvao"});
  const sides = page.getByRole("radiogroup", {name: "Igra: upis za ekipu"}).getByRole("radio");
  const zvanja = page.getByRole("group", {name: "Mi", exact: true}).getByRole("button");
  const keys = page.getByRole("group", {name: "Bodovi igre"}).getByRole("button");
  await expect(sides).toHaveCount(2);
  await expect(zvanja).toHaveCount(6);
  await expect(keys).toHaveCount(12);
  const off = [...(await zvanja.all()), ...(await keys.all())];
  for (const b of off) await expect(b).toBeDisabled();
  for (const b of [...(await sides.all()), ...(await caller.getByRole("radio").all())]) {
    await expect(b).toBeEnabled();
    await expect(b).not.toBeChecked();
  }
  await page.getByRole("button", {name: "Spremi", exact: true}).click();
  await expect(page.getByText("Prvo odaberi tko je zvao.")).toBeVisible();
  await healthy(page);

  // picking the caller turns them all on, and the keypad moves to the calling side (it opened on Mi)
  await caller.getByRole("radio", {name: "Vi", exact: true}).click();
  const viZvanja = page.getByRole("group", {name: "Vi", exact: true}).getByRole("button");
  await expect(viZvanja).toHaveCount(6);
  for (const b of [...(await viZvanja.all()), ...(await keys.all())]) await expect(b).toBeEnabled();
  await expect(page.getByRole("radio", {name: /^Vi: igra \d+$/})).toBeChecked();
  for (const d of "92") await page.getByRole("group", {name: "Bodovi igre"}).getByRole("button", {name: d, exact: true}).click();
  await expect(page.getByRole("radio", {name: "Mi: igra 70"})).toBeVisible();
  await page.getByRole("button", {name: "Spremi", exact: true}).click();
  await expect(handRow(page, 1)).toHaveAccessibleName(/^Igra 1: 70 prema 92,/);

  // a tap on a side's board opens it with that side as the caller, so everything is on at once
  await page.getByRole("button", {name: "Upiši igru, zvala je strana Vi"}).click();
  await expect(caller.getByRole("radio", {name: "Vi", exact: true})).toBeChecked();
  for (const b of [...(await sides.all()), ...(await keys.all())]) await expect(b).toBeEnabled();
  await healthy(page);
});

test("Upis igre: dodir na stranu bez Tko je zvao čini je pozivateljem, pali zvanja i tipkovnicu, a poslije samo mijenja stranu", async ({as, healthy}) => {
  const page = await as("guest");
  await page.goto("/blok/mi-vi/nova");
  await page.getByRole("button", {name: "Kreni"}).click();
  await page.getByRole("button", {name: "Upiši igru", exact: true}).click();
  await expect(page.getByRole("heading", {name: /^Upis igre, \d+\. igra$/})).toBeAttached();
  const caller = page.getByRole("radiogroup", {name: "Tko je zvao"});
  const keypad = page.getByRole("group", {name: "Bodovi igre"});
  await expect(keypad.getByRole("button", {name: "1", exact: true})).toBeDisabled();

  // Vi's box: Vi called, the box is picked, Vi's zvanja and the keypad are on
  await page.getByRole("radio", {name: /^Vi: igra \d+$/}).click();
  await expect(caller.getByRole("radio", {name: "Vi", exact: true})).toBeChecked();
  await expect(caller.getByRole("radio", {name: "Mi", exact: true})).not.toBeChecked();
  await expect(page.getByRole("radio", {name: /^Vi: igra \d+$/})).toBeChecked();
  const viZvanja = page.getByRole("group", {name: "Vi", exact: true}).getByRole("button");
  await expect(viZvanja).toHaveCount(6);
  for (const b of await viZvanja.all()) await expect(b).toBeEnabled();
  for (const b of await keypad.getByRole("button").all()) await expect(b).toBeEnabled();
  for (const d of "100") await keypad.getByRole("button", {name: d, exact: true}).click();
  await expect(page.getByRole("radio", {name: "Mi: igra 62"})).toBeVisible();
  // a zvanje goes to Vi, the side the box picked, and Vi's box shows it
  await page.getByRole("group", {name: "Vi", exact: true}).getByRole("button", {name: "Zvanje 20", exact: true}).click();
  await expect(page.getByRole("radio", {name: /^Vi: igra \d+$/})).toContainText("+20");
  await expect(page.getByRole("radio", {name: "Mi: igra 62"})).toContainText("+0");

  // Mi's box now only switches the side typed: Vi stays the caller
  await page.getByRole("radio", {name: "Mi: igra 62"}).click();
  await expect(page.getByRole("radio", {name: "Mi: igra 62"})).toBeChecked();
  await expect(caller.getByRole("radio", {name: "Vi", exact: true})).toBeChecked();
  for (const d of "50") await keypad.getByRole("button", {name: d, exact: true}).click();
  await expect(page.getByRole("radio", {name: "Vi: igra 112"})).toBeVisible();
  await page.getByRole("button", {name: "Spremi", exact: true}).click();
  await expect(handRow(page, 1)).toHaveAccessibleName(/^Igra 1: 50 prema 132,/);
  await healthy(page);
});

// The user, 26.12. (DECISIONS 232): a swipe left picks the left side and a swipe right the right one, anywhere on the
// screen, as a tap on its box; the finger starting on a key types nothing
test("Upis igre: povlačenje ulijevo bira lijevu stranu, udesno desnu, a tipka ispod prsta ne upisuje ništa", async ({as, healthy}) => {
  const page = await as("guest");
  await page.goto("/blok/mi-vi/nova");
  await page.getByRole("button", {name: "Kreni"}).click();
  await page.getByRole("button", {name: "Upiši igru", exact: true}).click();
  await expect(page.getByRole("heading", {name: /^Upis igre, \d+\. igra$/})).toBeAttached();
  const caller = page.getByRole("radiogroup", {name: "Tko je zvao"});
  const keypad = page.getByRole("group", {name: "Bodovi igre"});
  const five = keypad.getByRole("button", {name: "5", exact: true});
  const box = (name: string) => page.getByRole("radiogroup", {name: "Igra: upis za ekipu"}).getByRole("radio", {name: new RegExp(`^${name}: igra \\d+$`)});

  // the finger is raw touch input, so first the screen must have come in and take taps
  await box("Vi").click({trial: true});

  // no caller yet: a swipe right over the greyed keypad makes Vi, on the right, the caller and the side typed
  await drawFinger(page, five, 120);
  await expect(box("Vi")).toBeChecked();
  await expect(caller.getByRole("radio", {name: "Vi", exact: true})).toBeChecked();
  for (const d of "100") await keypad.getByRole("button", {name: d, exact: true}).click();
  await expect(box("Vi")).toHaveAccessibleName("Vi: igra 100");

  // a swipe left: Mi is typed, Vi stays the caller, and the 5 under the finger isn't typed
  await drawFinger(page, five, -120);
  await expect(box("Mi")).toBeChecked();
  await expect(caller.getByRole("radio", {name: "Vi", exact: true})).toBeChecked();
  await expect(box("Mi")).toHaveAccessibleName("Mi: igra 62");
  // the left side stays picked on another swipe left (it goes to a side, it doesn't switch)
  await drawFinger(page, box("Vi"), -120);
  await expect(box("Mi")).toBeChecked();
  // a finger that slips a little picks nothing: over the zvanja, then the right side by a full swipe
  await drawFinger(page, page.getByRole("heading", {name: "Zvanja"}), 40);
  await expect(box("Mi")).toBeChecked();
  await drawFinger(page, page.getByRole("heading", {name: "Zvanja"}), 120);
  await expect(box("Vi")).toBeChecked();

  // two thumbs at once, far apart, are no swipe
  await tapWithTwoFingers(keypad.getByRole("button", {name: "3", exact: true}), keypad.getByRole("button", {name: "1", exact: true}));
  await expect(box("Vi")).toBeChecked();

  await drawFinger(page, five, -120);
  for (const d of "50") await keypad.getByRole("button", {name: d, exact: true}).click();
  await page.getByRole("button", {name: "Spremi", exact: true}).click();
  await expect(handRow(page, 1)).toHaveAccessibleName(/^Igra 1: 50 prema 112,/);
  await healthy(page);
});

// The user, 26.12. (DECISIONS 232): the side that didn't call took no points, so the caller made štiglja
test("Upis igre: 0 upisana strani koja nije zvala je štiglja zvatelja, a 0 zvatelju je pad", async ({as, healthy}) => {
  const page = await as("guest");
  await page.goto("/blok/mi-vi/nova");
  await page.getByRole("button", {name: "Kreni"}).click();
  await page.getByRole("button", {name: "Upiši igru, zvala je strana Mi"}).click();
  const keypad = page.getByRole("group", {name: "Bodovi igre"});
  const key = (name: string) => keypad.getByRole("button", {name, exact: true});
  const box = (name: string) => page.getByRole("radiogroup", {name: "Igra: upis za ekipu"}).getByRole("radio", {name: new RegExp(`^${name}: igra \\d+$`)});

  // 0 for Mi, who called: Mi falls, no štiglja
  await key("0").click();
  await expect(box("Mi")).toHaveText(/^Mi\s*0\s*\+0\s*Pad\s*0$/);
  await expect(box("Vi")).toHaveText(/^Vi\s*162\s*\+0\s*Ukupno\s*162$/);
  await expect(key("Štiglja")).toHaveAttribute("aria-pressed", "false");

  // 0 for Vi: Mi's štiglja; X takes it back
  await box("Vi").click();
  await key("0").click();
  await expect(box("Mi")).toHaveText(/^Mi\s*252\s*\+0\s*Štiglja\s*252$/);
  await expect(box("Vi")).toHaveText(/^Vi\s*0\s*\+0\s*Ukupno\s*0$/);
  await expect(key("Štiglja")).toHaveAttribute("aria-pressed", "true");
  await key("Obriši bodove").click();
  await expect(key("Štiglja")).toHaveAttribute("aria-pressed", "false");
  await key("0").click();
  await page.getByRole("button", {name: "Spremi", exact: true}).click();
  await expect(handRow(page, 1)).toHaveAccessibleName(/^Igra 1: 252 prema 0,/);
  await healthy(page);
});

// canvas A6.1 (the user, 8.12.): a side's box shows the game points large with the zvanja, and its total in the strip
// under Ukupno, or Pad for the caller who fell, Štiglja for the side that made it (totalLabel; unit blokEntry)
test("Upis igre: kartica strane pokazuje bodove igre i zvanja, a dolje ukupno, Pad kad zvatelj padne i Štiglja", async ({as, healthy}) => {
  const page = await as("guest");
  await page.goto("/blok/mi-vi/nova");
  await page.getByRole("button", {name: "Kreni"}).click();
  await page.getByRole("button", {name: "Upiši igru, zvala je strana Mi"}).click();
  const keypad = page.getByRole("group", {name: "Bodovi igre"});
  const box = (name: string) => page.getByRole("radiogroup", {name: "Igra: upis za ekipu"}).getByRole("radio", {name: new RegExp(`^${name}: igra \\d+$`)});

  // Mi called and took 92, with a bela: 92 and +20 large, 112 under Ukupno; Vi 70 under Ukupno
  for (const d of "92") await keypad.getByRole("button", {name: d, exact: true}).click();
  await page.getByRole("group", {name: "Mi", exact: true}).getByRole("button", {name: "Zvanje 20", exact: true}).click();
  await expect(box("Mi")).toHaveText(/^Mi\s*92\s*\+20\s*Ukupno\s*112$/);
  await expect(box("Vi")).toHaveText(/^Vi\s*70\s*\+0\s*Ukupno\s*70$/);

  // 60 for Mi: Mi falls, so Pad and 0 over Mi's total, and Vi takes 162 and the bela
  await keypad.getByRole("button", {name: "Obriši bodove"}).click();
  for (const d of "60") await keypad.getByRole("button", {name: d, exact: true}).click();
  await expect(box("Mi")).toHaveText(/^Mi\s*60\s*\+20\s*Pad\s*0$/);
  await expect(box("Vi")).toHaveText(/^Vi\s*102\s*\+0\s*Ukupno\s*182$/);

  // Štiglja for Mi: 252 and the bela, Štiglja over Mi's total; Vi nothing
  await keypad.getByRole("button", {name: "Štiglja"}).click();
  await expect(box("Mi")).toHaveText(/^Mi\s*252\s*\+20\s*Štiglja\s*272$/);
  await expect(box("Vi")).toHaveText(/^Vi\s*0\s*\+0\s*Ukupno\s*0$/);
  await page.getByRole("button", {name: "Spremi", exact: true}).click();
  await expect(handRow(page, 1)).toHaveAccessibleName(/^Igra 1: 272 prema 0,/);
  await healthy(page);
});

test("Upis igre stane na ekran bez listanja: iPhone 16 s početnog zaslona i u Safariju, iPhone SE i preglednik s trakama", async ({as, healthy}) => {
  const page = await as("guest");
  await page.goto("/blok/mi-vi/nova");
  await page.getByRole("button", {name: "Kreni"}).click();
  await page.getByRole("button", {name: "Upiši igru, zvala je strana Mi"}).click();
  await expect(page.getByRole("heading", {name: /Upis igre/})).toBeAttached();
  const parts = [
    ...(await page.getByRole("radiogroup", {name: "Igra: upis za ekipu"}).getByRole("radio").all()),
    ...(await page.getByRole("radiogroup", {name: "Tko je zvao"}).getByRole("radio").all()),
    ...(await page.getByRole("group", {name: "Mi", exact: true}).getByRole("button").all()),
    ...(await page.getByRole("group", {name: "Bodovi igre"}).getByRole("button").all()),
    page.getByRole("button", {name: "Nazad", exact: true}),
    page.getByRole("button", {name: "Spremi", exact: true}),
  ];
  expect(parts).toHaveLength(24);
  // an iPhone 16 (393 × 852) as an app from the home screen less its top and bottom safe areas (the user, 8.12., had to
  // scroll there), the same phone in Safari with its bars, then the short screens of #122, and windows of 721–750 px (a
  // phone browser with its bars small), which scrolled at full size until DECISIONS 140, and 751 px, the least height at
  // full size (about 1 px to spare)
  for (const [width, height] of [[393, 759], [393, 659], [390, 664], [375, 667], [360, 660], [375, 553], [390, 745], [393, 730], [412, 722], [390, 751]]) {
    await page.setViewportSize({width, height});
    for (const part of parts) await expect(part, `${width} × ${height}`).toBeInViewport({ratio: 1});
    // nothing on the screen scrolls
    const scrolls = await page.evaluate(() =>
      [...document.querySelectorAll("main, main *")].some((e) => getComputedStyle(e).overflowY === "auto" && e.scrollHeight > e.clientHeight + 1)
    );
    expect(scrolls, `${width} × ${height}`).toBe(false);
  }
  await page.setViewportSize({width: 390, height: 844});
  await healthy(page);
});

test("Upis igre ispod statusne trake: kartice se spuste iz iOS-ove maglice do 16 px, koliko ima mjesta, i ništa ne lista", async ({as, healthy}) => {
  const page = await as("guest");
  await page.goto("/blok/mi-vi/nova");
  await page.getByRole("button", {name: "Kreni"}).click();
  await page.getByRole("button", {name: "Upiši igru, zvala je strana Mi"}).click();
  await expect(page.getByRole("heading", {name: /Upis igre/})).toBeAttached();
  const cards = page.getByRole("radiogroup", {name: "Igra: upis za ekipu"});
  const last = [page.getByRole("group", {name: "Bodovi igre"}).getByRole("button").last(), page.getByRole("button", {name: "Spremi", exact: true})];
  // the phone's safe areas as iOS gives them to an app that runs under the status bar (viewport-fit=cover)
  const cdp = await page.context().newCDPSession(page);
  const phone = async (width: number, height: number, top: number, bottom: number) => {
    await cdp.send("Emulation.setSafeAreaInsetsOverride", {insets: {top, bottom, left: 0, right: 0}});
    await page.setViewportSize({width, height});
    for (const part of [cards, ...last]) await expect(part, `${width} × ${height}, ${top}/${bottom}`).toBeInViewport({ratio: 1});
    const scrolls = await page.evaluate(() =>
      [...document.querySelectorAll("main, main *")].some((e) => getComputedStyle(e).overflowY === "auto" && e.scrollHeight > e.clientHeight + 1)
    );
    expect(scrolls, `${width} × ${height}, ${top}/${bottom}`).toBe(false);
    return (await cards.boundingBox())!.y;
  };
  // the user's iPhone 16 from the home screen (8.12.: the haze over the cards' top; Spremi 24 px above the bottom, so
  // no bottom inset): 59 + 18 px, then the whole 16 px
  expect(await phone(393, 852, 59, 0)).toBeCloseTo(93, 0);
  // the same phone with a 34 px bottom inset: the inset is the margin under Spremi (#129), so the whole 16 px too
  expect(await phone(393, 852, 59, 34)).toBeCloseTo(93, 0);
  // a 13 mini from the home screen (50 / 34) has only a little room left: the cards go down by half of it at most
  const tight = await phone(375, 812, 50, 34);
  expect(tight).toBeGreaterThanOrEqual(68);
  expect(tight).toBeLessThan(84);
  // an iPhone SE from the home screen: a 20 px status bar, 16 px lower
  expect(await phone(375, 667, 20, 0)).toBeCloseTo(54, 0);
  // no status bar over the app (a computer, Safari's own top bar): the cards stay where they were
  expect(await phone(393, 659, 0, 0)).toBeCloseTo(18, 0);
  await healthy(page);
});

test("Upis igre stane bez listanja i na 375 × 812 s početnog zaslona (12 / 13 mini, 11 Pro) s donjom sigurnom zonom od 34 px", async ({as}) => {
  // #129 (red before its fix): the window's 812 px keeps the full sizes, and with 24 px added to the 34 px bottom inset
  // the safe areas left 686 px for a layout that needs 708; the inset is now the margin under Spremi on its own
  const page = await as("guest");
  await page.goto("/blok/mi-vi/nova");
  await page.getByRole("button", {name: "Kreni"}).click();
  await page.getByRole("button", {name: "Upiši igru, zvala je strana Mi"}).click();
  await expect(page.getByRole("heading", {name: /Upis igre/})).toBeAttached();
  const cdp = await page.context().newCDPSession(page);
  for (const top of [50, 44]) {
    await cdp.send("Emulation.setSafeAreaInsetsOverride", {insets: {top, bottom: 34, left: 0, right: 0}});
    await page.setViewportSize({width: 375, height: 812});
    // nothing on the screen scrolls, and the keypad's last key and Spremi are fully on it
    await expect
      .poll(() => page.evaluate(() => [...document.querySelectorAll("main, main *")].some((e) => getComputedStyle(e).overflowY === "auto" && e.scrollHeight > e.clientHeight + 1)), `375 × 812, ${top}/34`)
      .toBe(false);
    await expect(page.getByRole("group", {name: "Bodovi igre"}).getByRole("button").last()).toBeInViewport({ratio: 1});
    const spremi = page.getByRole("button", {name: "Spremi", exact: true});
    await expect(spremi).toBeInViewport({ratio: 1});
    // and Spremi stays out of the home indicator's safe area
    const box = (await spremi.boundingBox())!;
    expect(box.y + box.height, `375 × 812, ${top}/34`).toBeLessThanOrEqual(812 - 34 + 0.5);
  }
});

test("Upis igre koristi cijeli ekran: kartice strana, razmaci i tipke rastu s mjestom, a razmak iznad Nazad · Spremi jednak je razmacima između dijelova", async ({as, healthy}) => {
  // the user, 8.12. (DECISIONS 140): no room left over between the keypad and Nazad · Spremi; the sides' boxes, the gaps
  // between the parts and the keys a little bigger where the screen has room, in the phone's browser too, and the gap
  // above Nazad · Spremi the same as the gaps between the parts
  const page = await as("guest");
  await page.goto("/blok/mi-vi/nova");
  await page.getByRole("button", {name: "Kreni"}).click();
  await page.getByRole("button", {name: "Upiši igru, zvala je strana Mi"}).click();
  await expect(page.getByRole("heading", {name: /Upis igre/})).toBeAttached();
  const box = async (l: ReturnType<typeof page.getByRole>) => (await l.boundingBox())!;
  const layout = async () => {
    const cards = await box(page.getByRole("radiogroup", {name: "Igra: upis za ekipu"}));
    const caller = await box(page.getByRole("radiogroup", {name: "Tko je zvao"}));
    const zvanja = await box(page.getByRole("group", {name: "Mi", exact: true}));
    const keys = page.getByRole("group", {name: "Bodovi igre"});
    const keypad = await box(keys);
    const top = async (name: string) => (await box(page.getByRole("heading", {name, exact: true}))).y;
    const gaps = [
      (await top("Tko je zvao")) - (cards.y + cards.height),
      (await top("Zvanja")) - (caller.y + caller.height),
      (await top("Igra")) - (zvanja.y + zvanja.height),
      (await box(page.getByRole("button", {name: "Nazad", exact: true}))).y - (keypad.y + keypad.height),
    ];
    const scrolls = await page.evaluate(() =>
      [...document.querySelectorAll("main, main *")].some((e) => getComputedStyle(e).overflowY === "auto" && e.scrollHeight > e.clientHeight + 1)
    );
    return {gaps, cards: cards.height, key: (await box(keys.getByRole("button", {name: "1", exact: true}))).height, scrolls};
  };
  const cdp = await page.context().newCDPSession(page);
  // [screen, width, height, safe area top / bottom, the least gap, sides' box and key there (16 · 106 · 52; 10 · 88 · 40
  // on a short screen, 8 · 76 · 35 on the shortest)]
  const screens = [
    ["iPhone 16 s početnog zaslona", 393, 852, 59, 0, 16, 106, 52],
    ["iPhone 16 Pro Max s početnog zaslona", 440, 956, 62, 34, 16, 106, 52],
    ["iPhone 16 u Safariju", 393, 659, 0, 0, 10, 88, 40],
    ["iPhone u Safariju sa smanjenim trakama", 390, 745, 0, 0, 10, 88, 40],
    ["iPhone SE u Safariju", 375, 553, 0, 0, 8, 76, 35],
  ] as const;
  for (const [name, width, height, top, bottom, gap, cards, key] of screens) {
    await cdp.send("Emulation.setSafeAreaInsetsOverride", {insets: {top, bottom, left: 0, right: 0}});
    await page.setViewportSize({width, height});
    await expect.poll(async () => (await layout()).scrolls, `${name}: nothing scrolls`).toBe(false);
    const l = await layout();
    // the four gaps alike (to a pixel), the one above Nazad · Spremi among them, and all of them more than the least
    expect(Math.max(...l.gaps) - Math.min(...l.gaps), `${name}: gaps ${l.gaps.map(Math.round)}`).toBeLessThanOrEqual(1);
    expect(Math.min(...l.gaps), `${name}: gap`).toBeGreaterThan(gap + 1);
    expect(l.cards, `${name}: sides' boxes`).toBeGreaterThan(cards + 2);
    expect(l.key, `${name}: key`).toBeGreaterThan(key + 1);
    await expect(page.getByRole("button", {name: "Spremi", exact: true}), name).toBeInViewport({ratio: 1});
  }
  await healthy(page);
});

test("gostov Mi · Vi prelazi na račun nakon prijave, a na poslužitelju se igra dalje: ispravak igre, Završi partiju, nova partija, Restart i ekran pobjede iz reda na Bloku", async ({as, db, world, healthy}) => {
  const [me] = blokPlayers(world, 0, 1);
  await db.blokSeries.deleteMany({where: {owner_id: me.id}});
  try {
    const page = await as("guest");
    await page.goto("/blok/mi-vi/nova");
    await page.getByRole("radiogroup", {name: "Igra se do"}).getByRole("radio", {name: "501"}).click();
    await page.getByRole("button", {name: "Kreni"}).click();
    await page.getByRole("button", {name: "Upiši igru", exact: true}).click();
    await enterHand(page, {caller: "Vi", side: "Vi", points: "100", zvanja: [20]});
    await expect(handRow(page, 1)).toHaveAccessibleName(/^Igra 1: 62 prema 120,/);

    // the same phone logs in (the app's own login), then opens Blok
    const res = await page.request.post("/api/login", {data: {username: me.username, password: PASSWORD}, headers: {"X-Forwarded-For": "10.252.1.1"}});
    expect(res.ok()).toBeTruthy();
    await page.goto("/blok");
    // the unfinished partija is the navy card, and it is the account's now
    await expect(page.getByRole("region", {name: "Nedovršena partija, Mi 62 : Vi 120"})).toBeVisible();
    await expect.poll(() => db.blokHand.count({where: {game: {series: {kind: "MI_VI", owner_id: me.id}}}})).toBe(1);
    expect(await page.evaluate(() => window.localStorage.getItem("blok-mi-vi"))).toBeNull();

    // a correction of the first hand: Mi called and took 162, Vi keeps its bela
    await page.getByRole("link", {name: "Nastavi"}).click();
    await handRow(page, 1).click();
    await expect(page.getByRole("heading", {name: "Upis igre, ispravak 1. igre"})).toBeAttached();
    await enterHand(page, {caller: "Mi", side: "Mi", points: "162"});
    await expect(handRow(page, 1)).toHaveAccessibleName(/^Igra 1: 162 prema 20,/);
    // 162 and 200 in zvanja: 524 reached 501, Završi partiju on the server
    await page.getByRole("button", {name: "Upiši igru", exact: true}).click();
    await enterHand(page, {caller: "Mi", side: "Mi", points: "162", zvanja: [200]});
    await page.getByRole("button", {name: "Završi partiju"}).click();
    await expect(page.getByRole("heading", {name: "Pobjeda, Mi!"})).toBeAttached();
    // Nova partija, a hand of Vi, then Restart: the partija from 0 : 0, the win kept
    await page.getByRole("button", {name: "Nova partija"}).click();
    await expect(page.getByRole("img", {name: "Pobjede u seriji: 1"})).toBeVisible();
    await page.getByRole("button", {name: "Upiši igru, zvala je strana Vi"}).click();
    await enterHand(page, {caller: "Vi", side: "Mi", points: "0"});
    await expect(handRow(page, 1)).toHaveAccessibleName(/^Igra 1: 0 prema 252,/);
    await page.getByRole("button", {name: "Restart: partija ispočetka"}).click();
    await expect(page.getByText("Još nema upisanih igara")).toBeVisible();

    const games = await db.blokGame.findMany({where: {series: {kind: "MI_VI", owner_id: me.id}}, orderBy: {id: "asc"}, include: {_count: {select: {hands: true}}}});
    expect(games.map((g) => [g.winner, g.score1, g.score2, g._count.hands])).toEqual([
      [1, 524, 20, 2],
      [null, 0, 0, 0],
    ]);
    await healthy(page);

    // Blok's row opens the finished partija's win screen from the server: Mi's 200 in zvanja, Vi's bela
    await page.goto("/blok");
    await page.getByRole("link", {name: /^Mi · Vi, 1 : 0/}).click();
    await expect(page).toHaveURL(/\/blok\/mi-vi\/rezultat$/);
    await expect(page.getByRole("heading", {name: "Pobjeda, Mi!"})).toBeAttached();
    await expect(page.getByRole("tabpanel").getByRole("row", {name: /Zvanja/})).toHaveText(/200\s*Zvanja\s*20/);
    await expect(page.getByRole("link", {name: /Nova serija/})).toHaveAttribute("href", "/blok/mi-vi/nova?do=501&zvanja=1");
    await healthy(page);
    // Nova partija there goes on with the empty partija already open on the server, not a third one
    await page.getByRole("button", {name: "Nova partija"}).click();
    await expect(page).toHaveURL(/\/blok\/mi-vi$/);
    await expect(page.getByText("Još nema upisanih igara")).toBeVisible();
    const after = await db.blokGame.findMany({where: {series: {kind: "MI_VI", owner_id: me.id}}, orderBy: {id: "asc"}});
    expect(after.map((g) => g.id)).toEqual(games.map((g) => g.id));

    // a new Mi · Vi from Nova partija replaces this one, as the line over Kreni says (answer 36)
    await page.goto("/blok/mi-vi/nova");
    await expect(page.getByText("Kreni počinje novi Mi · Vi od 0 : 0 umjesto 1 : 0.")).toBeVisible();
    await page.getByRole("button", {name: "Kreni"}).click();
    await expect(page).toHaveURL(/\/blok\/mi-vi$/);
    await expect(page.getByRole("img", {name: "Pobjede u seriji: 0"}).first()).toBeVisible();
    const series = await db.blokSeries.findMany({where: {kind: "MI_VI", owner_id: me.id}, include: {games: true}});
    expect(series.map((x) => [x.target, x.games.length, x.games[0].finished_at])).toEqual([[1001, 1, null]]);
  } finally {
    await db.blokSeries.deleteMany({where: {owner_id: me.id}});
  }
});

test("Nova partija: (i) kod Zvanja otvara Zvanja po jačini, a uz Samo Bela samo Bela vrijedi", async ({as, healthy}) => {
  const page = await as("guest");
  await page.goto("/blok/mi-vi/nova");
  // the explanation is an (i) next to the title, no line of text under the choice
  await expect(page.getByRole("button", {name: "Zvanja po jačini"})).toHaveCount(0);
  await page.getByRole("button", {name: "Koja su zvanja"}).click();
  const sheet = page.getByRole("dialog", {name: "Zvanja po jačini"});
  await expect(sheet.getByText("Četiri dečka")).toBeVisible();
  await expect(sheet.getByText("Igra se bez zvanja · vrijedi samo Bela")).toHaveCount(0);
  await sheet.getByRole("button", {name: "Zatvori"}).click();
  await expect(sheet).toBeHidden();

  await page.getByRole("radiogroup", {name: "Zvanja"}).getByRole("radio", {name: "Samo Bela"}).click();
  await page.getByRole("button", {name: "Koja su zvanja"}).click();
  await expect(page.getByRole("dialog", {name: "Zvanja po jačini"}).getByText("Igra se bez zvanja · vrijedi samo Bela")).toBeVisible();
  await healthy(page);
});
