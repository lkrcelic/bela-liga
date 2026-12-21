// Guards the redesigned team page's rules (STATISTIKA_PLAN.md package 0): trophies are the top three of finished
// competitions (O55, O92), the card's badges: trophies, then achievements, four and +N (DECISIONS 212), % pobjeda counts partije (O69), Moja natjecanja filters and
// searches by year, Moje partije groups by month and competition with two tables and "Još N" (O71), Vi protiv njih (O68).
import assert from "node:assert/strict";
import {test} from "node:test";
import type {TeamCompetition, TeamGame} from "@/app/_interfaces/teamPage";
import {
  cardBadges,
  medalCounts,
  medalWord,
  competitionLine,
  competitionYears,
  headToHeadLine,
  headToHeadOf,
  monthLabel,
  moreLabel,
  partijeTotals,
  sinceLabel,
  teamGameGroups,
  trophiesOf,
  winPct,
} from "../ui/teamPage";

const comp = (c: Partial<TeamCompetition> & Pick<TeamCompetition, "kind" | "id" | "date">): TeamCompetition => ({
  name: `${c.kind} ${c.id}`,
  sub: "",
  live: false,
  place: null,
  of: null,
  ...c,
});

const TEAM = 7;
let nextId = 1;
const game = (g: {kind: "league" | "tournament"; cid: number; date: string; kolo: number; vs?: number; won: number; lost: number; diff?: number; mineA?: boolean}): TeamGame => {
  const mineA = g.mineA ?? true;
  const vs = g.vs ?? 9;
  const diff = g.diff ?? (g.won - g.lost) * 100;
  return {
    id: nextId++,
    table: 1,
    teamA: mineA ? "Mi" : `Ekipa ${vs}`,
    teamB: mineA ? `Ekipa ${vs}` : "Mi",
    teamAId: mineA ? TEAM : vs,
    teamBId: mineA ? vs : TEAM,
    winsA: mineA ? g.won : g.lost,
    winsB: mineA ? g.lost : g.won,
    live: false,
    done: true,
    pointsA: null,
    pointsB: null,
    diffA: mineA ? diff : -diff,
    diffB: mineA ? -diff : diff,
    mine: false,
    started: true,
    bye: false,
    smoking: false,
    kolo: g.kolo,
    outcome: g.won > g.lost ? "pobjeda" : g.won < g.lost ? "poraz" : "nerijeseno",
    date: g.date,
    competition: {kind: g.kind, id: g.cid, name: g.kind === "league" ? "Jesen" : "Petak u centru"},
  };
};

test("a trophy is a top three place of a finished competition, newest first; a league's first place is Prvaci lige", () => {
  const trophies = trophiesOf([
    comp({kind: "league", id: 1, date: "2025-10-01", place: 1, of: 40}),
    comp({kind: "tournament", id: 2, date: "2026-11-20", place: 3, of: 51}),
    comp({kind: "tournament", id: 3, date: "2026-11-27", place: 4, of: 30}),
    comp({kind: "league", id: 4, date: "2026-10-14", live: true, place: null}),
    comp({kind: "league", id: 5, date: "2026-02-01", place: 2, of: 42}),
  ]);
  assert.deepEqual(
    trophies.map((t) => [t.kind, t.competition_id, t.title]),
    [
      ["tournament", 2, "3. mjesto"],
      ["league", 5, "2. mjesto"],
      ["league", 1, "Prvaci lige"],
    ]
  );
});

test("the card's row: trophies first, then achievements, four shown and +N; achievements alone without trophies", () => {
  const trophies = trophiesOf([1, 2, 3].map((place, i) => comp({kind: "tournament", id: i + 1, date: `2026-0${i + 1}-01`, place, of: 20})));
  const ach = ["kontra", "zid", "dvjesto"];
  const row = cardBadges(trophies, ach);
  assert.deepEqual(
    row.shown.map((b) => (b.kind === "trophy" ? `t${b.trophy.place}` : b.achievement)),
    ["t3", "t2", "t1", "kontra"]
  );
  assert.equal(row.more, 2);
  const alone = cardBadges([], ach);
  assert.deepEqual(alone.shown.map((b) => (b.kind === "achievement" ? b.achievement : "")), ach);
  assert.equal(alone.more, 0);
  assert.deepEqual(cardBadges(trophies.slice(0, 2), []).shown.length, 2);
  assert.equal(cardBadges([], []).shown.length, 0);
});

test("the trophies by colour: how many golds, silvers and bronzes", () => {
  const trophies = trophiesOf([1, 2, 3, 3].map((place, i) => comp({kind: "tournament", id: i + 1, date: `2026-0${i + 1}-01`, place, of: 20})));
  assert.deepEqual(medalCounts(trophies), {gold: 1, silver: 1, bronze: 2});
  assert.deepEqual(medalCounts([]), {gold: 0, silver: 0, bronze: 0});
});

test("% pobjeda counts partije: each table's wins are partije won, a Nedolazak table and the bye's count none", () => {
  const noShow = {...game({kind: "tournament", cid: 2, date: "2026-11-20", kolo: 1, won: 2, lost: 0}), mark: "Nedolazak"};
  const bye = {...game({kind: "tournament", cid: 2, date: "2026-11-20", kolo: 2, won: 2, lost: 0}), bye: true, diffA: null, diffB: null};
  const games = [game({kind: "league", cid: 1, date: "2026-10-14", kolo: 1, won: 2, lost: 0}), game({kind: "league", cid: 1, date: "2026-10-14", kolo: 2, won: 1, lost: 1, mineA: false}), noShow, bye];
  const t = partijeTotals(games, TEAM);
  assert.deepEqual([t.partije, t.won, t.lost], [4, 3, 1]);
  assert.equal(winPct(t.won, t.partije), 75);
  assert.equal(winPct(0, 0), null);
});

test("Moja natjecanja: by year, newest first; Lige / Turniri and the search narrow it, without regard to č/ć", () => {
  const list = [
    comp({kind: "league", id: 1, date: "2026-10-14", name: "Piatnik Bela Liga Jesen 2026"}),
    comp({kind: "tournament", id: 2, date: "2026-11-20", name: "Petak u centru"}),
    comp({kind: "tournament", id: 3, date: "2025-12-20", name: "Božićni turnir"}),
  ];
  assert.deepEqual(
    competitionYears(list).map((y) => [y.year, y.items.map((c) => c.id)]),
    [
      ["2026", [2, 1]],
      ["2025", [3]],
    ]
  );
  assert.deepEqual(competitionYears(list, "league").map((y) => y.items.map((c) => c.id)), [[1]]);
  assert.deepEqual(competitionYears(list, "all", "bozic").map((y) => y.items.map((c) => c.id)), [[3]]);
});

test("a Moja natjecanja row: a finished competition has its place and od N, one still on says U tijeku and has no place", () => {
  assert.deepEqual(competitionLine(comp({kind: "tournament", id: 1, date: "2026-12-16", sub: "Turnir · 7 kola", place: 5, of: 52})), {sub: "Turnir · 7 kola · od 52", place: 5});
  assert.deepEqual(competitionLine(comp({kind: "league", id: 2, date: "2026-10-14", sub: "Liga · 6 od 10 večeri", live: true})), {sub: "Liga · 6 od 10 večeri · U tijeku", place: null});
  // a finished league the team played no round of the standings in: no place, no chip
  assert.deepEqual(competitionLine(comp({kind: "league", id: 3, date: "2025-10-14", sub: "Liga · 7 večeri", of: 40})), {sub: "Liga · 7 večeri · od 40", place: null});
});

test("Moje partije: months newest first, a league night is its own group with its ordinal, two tables and Još N", () => {
  const games = [
    game({kind: "tournament", cid: 20, date: "2026-12-16", kolo: 1, won: 1, lost: 0}),
    game({kind: "tournament", cid: 20, date: "2026-12-16", kolo: 2, won: 0, lost: 1}),
    game({kind: "tournament", cid: 20, date: "2026-12-16", kolo: 3, won: 1, lost: 0}),
    game({kind: "league", cid: 10, date: "2026-12-09", kolo: 1, won: 2, lost: 0}),
    game({kind: "league", cid: 10, date: "2026-11-25", kolo: 1, won: 0, lost: 2}),
  ];
  const competitions = [comp({kind: "tournament", id: 20, date: "2026-12-16", place: 5, of: 52}), comp({kind: "league", id: 10, date: "2026-10-14", live: true})];
  const months = teamGameGroups({games, competitions, teamId: TEAM, nights: {10: ["2026-10-14", "2026-11-25", "2026-12-09"]}});
  assert.deepEqual(
    months.map((m) => [m.label, m.groups.map((g) => g.title)]),
    [
      ["Prosinac 2026", ["Petak u centru", "3. okupljanje"]],
      ["Studeni 2026", ["2. okupljanje"]],
    ]
  );
  const t = months[0].groups[0];
  assert.deepEqual(t.shown.map((g) => g.kolo), [3, 2]);
  assert.equal(t.more, 1);
  assert.equal(t.place, 5);
  assert.equal(t.line, "2-0-1 · +100");
  assert.equal(months[0].groups[1].live, true);
  const opened = teamGameGroups({games, competitions, teamId: TEAM, nights: {}, open: new Set([t.key])});
  assert.equal(opened[0].groups[0].shown.length, 3);
  assert.equal(opened[0].groups[0].more, 0);
  assert.deepEqual(teamGameGroups({games, competitions, teamId: TEAM, nights: {}, filter: "league"}).flatMap((m) => m.groups.map((g) => g.kind)), ["league", "league"]);
});

test("Vi protiv njih keeps only the tables against that team", () => {
  const games = [game({kind: "league", cid: 1, date: "2026-12-09", kolo: 1, vs: 3, won: 1, lost: 1}), game({kind: "league", cid: 1, date: "2026-12-09", kolo: 2, vs: 4, won: 2, lost: 0})];
  const groups = teamGameGroups({games, competitions: [], teamId: TEAM, nights: {}, against: 3});
  assert.deepEqual(groups.flatMap((m) => m.groups.flatMap((g) => g.tables.map((x) => x.kolo))), [1]);
});

test("Vi protiv njih: partije won and lost by each of the viewer's teams that played them, and the last meeting; Nedolazak counts none", () => {
  const tables = [
    {teamAId: TEAM, teamBId: 1, winsA: 2, winsB: 0, date: "2026-12-12", mark: "Nedolazak"},
    {teamAId: 1, teamBId: TEAM, winsA: 2, winsB: 0, date: "2026-11-01"},
    {teamAId: TEAM, teamBId: 1, winsA: 1, winsB: 1, date: "2026-12-09"},
    {teamAId: 2, teamBId: 5, winsA: 2, winsB: 0, date: "2026-12-10"},
  ];
  const h = headToHeadOf(
    tables,
    [
      {team_id: 1, team_name: "Ivan & Marko"},
      {team_id: 2, team_name: "Dupla bela"},
    ],
    TEAM
  );
  assert.deepEqual(h, [{team_id: 1, team_name: "Ivan & Marko", won: 3, lost: 1, tables: 2, last: "2026-12-09"}]);
  assert.equal(headToHeadLine(h[0]), "4 partije · zadnji susret 9.12.2026.");
});

test("the card says Od <month in the genitive> <year>.; a month heading is Prosinac 2026; Još N agrees with N (1 partija, 3 partije, 5 partija)", () => {
  assert.equal(sinceLabel("2025-10-14"), "Od listopada 2025.");
  assert.equal(sinceLabel(null), null);
  assert.equal(monthLabel("2026-12-16"), "Prosinac 2026");
  assert.equal(moreLabel(5, "tournament"), "Još 5 partija ovog turnira");
  assert.equal(moreLabel(1, "league"), "Još 1 partija ove večeri");
  assert.equal(moreLabel(3, "league"), "Još 3 partije ove večeri");
});

test("Bedževi's medal counts take the word that follows the number: 1 zlato, 2 srebra, 5 bronci (it read \"1 zlata\", DECISIONS 210)", () => {
  assert.deepEqual([medalWord(1, 0), medalWord(2, 0), medalWord(5, 0), medalWord(21, 0)], ["zlato", "zlata", "zlata", "zlato"]);
  assert.deepEqual([medalWord(1, 1), medalWord(3, 1), medalWord(0, 1)], ["srebro", "srebra", "srebara"]);
  assert.deepEqual([medalWord(1, 2), medalWord(4, 2), medalWord(0, 2), medalWord(11, 2)], ["bronca", "bronce", "bronci", "bronci"]);
});
