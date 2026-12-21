import assert from "node:assert/strict";
import {test} from "node:test";
import type {TournamentStage, TournamentStageKolo} from "@/app/_interfaces/tournament";
import {BYE_TEAM_ID} from "@/app/_lib/bye";
import {formatErrors, normalizeFormat, ROUNDS_ERROR, type TournamentFormat} from "@/app/_lib/tournamentFormat";
import {playoffStandings, type PlayoffTable} from "@/app/_lib/tournamentStages";
import {stageView} from "@/app/_lib/tournamentStageView";
import {formatRow, repechageRow} from "@/app/_lib/tournaments";
import {tableState, type StateTable} from "@/app/_lib/tableState";
import {changeFormatDraft, formatDraftOf, formatOfDraft, PLAYOFF_START} from "@/app/_lib/ui/formatDraft";
import {bracketPreview, playoffSimulation, simulationTeams} from "@/app/_lib/ui/playoffSimulation";
import {toStandingsRows} from "@/app/_lib/ui/standings";
import {toTableRows} from "@/app/_lib/ui/tables";
import {
  cardForfeit,
  forfeitSheet,
  GLAVNA_PILL,
  homeOpenPill,
  homePills,
  KOSTUR_PILL,
  knockoutDrawText,
  knockoutGroups,
  knockoutNextText,
  knockoutPlanText,
  knockoutTeamLine,
  koloLine,
  nextKoloText,
  playoffByeCard,
  stageKolaText,
  stagedEndTitle,
  KNOCKOUT_KOLA_TEXT,
} from "@/app/_lib/ui/tournamentStageUi";

// A Playoff on the screens (DECISIONS 181; canvas Format turnira PO1, PO1b, PO2, PO5–PO7): the form's simulation and
// its bracket before the draw, what Kola and Prijave say, the free pass, Odlazimo as giving the match up, and the
// standings that share a place within a round.

const GAMES = {playoff_best_of: [1, 1, 3, 3, 5], third_place_best_of: 3 as number | null};

// ---------- Novi turnir: the format, the simulation, Pogledaj kostur ----------

test("a Playoff is saved without Broj kola and without a bracket size: the draw writes it", () => {
  const sent = normalizeFormat({format: "PLAYOFF", playoff_size: 16, repechage: false, repechage_fee: 0, ...GAMES});
  assert.equal(sent.playoff_size, null);
  assert.deepEqual(formatErrors(sent, {rounds: 0, maxTeams: null}), {});
  // every other format plays 1 to 20 Kolos
  assert.equal(formatErrors({format: "SWISS", playoff_size: null, repechage: false, repechage_fee: 0, playoff_best_of: [], third_place_best_of: null}, {rounds: 0, maxTeams: null}).rounds, ROUNDS_ERROR);
});

test("the form holds a Playoff's 5 rows and Meč za 3. mjesto, sends no match for 3rd place without it, and picking Playoff switches its repasaž off", () => {
  const stored = {format: "PLAYOFF" as const, playoff_size: 8, repechage: false, repechage_fee: 0, playoff_best_of: [1, 3, 3, 3, 7], third_place_best_of: null};
  const d = {...formatDraftOf(stored), openSignups: false, autoPublish: false};
  assert.deepEqual([d.bracketBestOf, d.thirdPlace], [[1, 3, 3, 3, 7], false]);
  // (with a Playoff s repasažom's own settings empty, DECISIONS 196)
  assert.deepEqual(formatOfDraft(d), {...stored, playoff_size: null, repechage_until: null, extra_life: false, repechage_best_of: []});
  assert.equal(formatOfDraft({...d, thirdPlace: true}).third_place_best_of, PLAYOFF_START.thirdPlaceBestOf);
  // from Švicarac + playoff with its repasaž on: a Playoff starts without one (the organizer picks Da, DECISIONS 198)
  const swissPlayoff = {format: "SWISS_PLAYOFF" as TournamentFormat, ...PLAYOFF_START, openSignups: false, autoPublish: false};
  const picked = changeFormatDraft(swissPlayoff, "format", "PLAYOFF");
  assert.equal(picked.repechage, false);
  assert.deepEqual(formatOfDraft(picked).playoff_best_of, [1, 1, 3, 3, 5]);
});

test("Vremenska simulacija starts from the sign-ups (16 without any, 4 at least) and shows the bracket, its Kolos and the estimate (PO1)", () => {
  assert.deepEqual([simulationTeams(0), simulationTeams(2), simulationTeams(13)], [16, 4, 13]);
  const sim = playoffSimulation({...GAMES, game_minutes: 35}, 13, "18:00")!;
  assert.equal(sim.headline, "Kostur 16, 3 slobodna prolaza · 4 kola");
  assert.deepEqual(sim.rows, [
    {kolo: "Kolo 1", name: "1/8 finala", tables: "5 stolova · 3 prolaza", games: "1 partija"},
    {kolo: "Kolo 2", name: "1/4 finala", tables: "4 stola", games: "do 2 pobjede"},
    {kolo: "Kolo 3", name: "1/2 finala", tables: "2 stola", games: "do 2 pobjede"},
    {kolo: "Kolo 4", name: "Finale · Za 3. mjesto", tables: "2 stola", games: "do 3 · do 2"},
  ]);
  assert.equal(sim.total, "≈ 6 h 35 min");
  assert.equal(sim.end, "Početak 18:00, kraj oko 0:35");
  assert.equal(sim.latest, "najkasnije u 8:00");
  // no match for 3rd place: the last Kolo is the final alone; 16 teams: no free pass
  const plain = playoffSimulation({...GAMES, third_place_best_of: null, game_minutes: 35}, 16, null)!;
  assert.equal(plain.headline, "Kostur 16 · 4 kola");
  assert.deepEqual(plain.rows[3], {kolo: "Kolo 4", name: "Finale", tables: "1 stol", games: "do 3 pobjede"});
  assert.equal(plain.end, null);
  assert.equal(playoffSimulation({...GAMES, game_minutes: 35}, 3, null), null);
});

test("Pogledaj kostur draws the bracket before the draw: the first round's tables numbered and its free passes not, later rounds saying where their teams come from (PO1b)", () => {
  const columns = bracketPreview(GAMES, 13)!;
  assert.deepEqual(
    columns.map((c) => [c.kolo, c.name, c.games, c.tables.length]),
    [
      ["Kolo 1", "1/8 finala", "1 partija", 8],
      ["Kolo 2", "1/4 finala", "do 2 pobjede", 4],
      ["Kolo 3", "1/2 finala", "do 2 pobjede", 2],
      ["Kolo 4", "Finale", "do 3 pobjede", 2],
    ]
  );
  assert.deepEqual(
    columns[0].tables.map((t) => t.number),
    ["–", "1", "2", "3", "–", "4", "5", "–"]
  );
  assert.deepEqual(columns[0].tables[0].sides, [{label: "Ždrijeb"}, {label: "slobodan prolaz", bye: true}]);
  assert.deepEqual(columns[1].tables[0].sides, [{label: "Ekipa sa slobodnim prolazom"}, {label: "Pobjednik 1/8 · 1"}]);
  assert.deepEqual(columns[1].tables[1].sides, [{label: "Pobjednik 1/8 · 2"}, {label: "Pobjednik 1/8 · 3"}]);
  assert.deepEqual(columns[3].tables[1], {number: "2", title: "Za 3. mjesto · do 2 pobjede", sides: [{label: "Poraženi 1/2 · 1"}, {label: "Poraženi 1/2 · 2"}]});
  // no match for 3rd place: the final alone
  assert.equal(bracketPreview({...GAMES, third_place_best_of: null}, 13)![3].tables.length, 1);
  assert.equal(bracketPreview(GAMES, 3), null);
});

test("the tournament's page says a Playoff's bracket by the teams that come, planned from the sign-ups before the draw", () => {
  const t = {rounds: 0, matches_per_round: 2, format: "PLAYOFF", playoff_size: null, repechage: false};
  assert.deepEqual(formatRow({...t, teams: 13}), {title: "Playoff · kostur prema broju ekipa", sub: "Za 13 ekipa kostur 16, 3 slobodna prolaza"});
  assert.deepEqual(formatRow({...t, teams: 16}), {title: "Playoff · kostur prema broju ekipa", sub: "Za 16 ekipa kostur 16"});
  assert.deepEqual(formatRow({...t, teams: 0}), {title: "Playoff · kostur prema broju ekipa", sub: "U kosturu su sve ekipe koje dođu, najmanje 4"});
  assert.deepEqual(formatRow({...t, playoff_size: 8, teams: 6}), {title: "Playoff · kostur 8", sub: "Tko izgubi, ispao je"});
  assert.equal(repechageRow({format: "PLAYOFF", repechage: false, repechage_fee: 0}), null);
});

// ---------- the stage: the bracket planned before the draw, the standings ----------

test("before the draw a Playoff's Kolos are the bracket planned from the teams that play, its first round with the free passes; without Meč za 3. mjesto the final is alone", () => {
  const t = {format: "PLAYOFF" as const, playoff_size: 8, repechage: false, rounds: 0, matches_per_round: 2, ...GAMES};
  const entries = [1, 2, 3, 4, 5, 6].map((id) => ({teamId: id, name: `E${id}`, eliminatedKolo: null, repechageFrom: null, outAfter: null}));
  const v = stageView(t, entries, [], 0, 6);
  assert.deepEqual(
    v.kolos.map((k) => [k.name, k.tables, k.byes, k.bestOf, k.thirdBestOf]),
    [
      ["1/4 finala", 4, 2, 3, null],
      ["1/2 finala", 2, 0, 3, null],
      ["Finale", 2, 0, 5, 3],
    ]
  );
  assert.deepEqual(v.places, []);
  const plain = stageView({...t, third_place_best_of: null}, entries, [], 0, 6);
  assert.deepEqual([plain.kolos[2].tables, plain.kolos[2].thirdBestOf], [1, null]);
});

// 6 teams in a bracket of 8: 1/4 finala A–bye, B–C, D–E, F–bye; then 1/2 finala and the last round
const A = 1, B = 2, C = 3, D = 4, E = 5, F = 6;
const T3 = {format: "PLAYOFF" as const, playoff_size: 8, repechage: false, rounds: 0, ...GAMES};
const table = (kolo: number, slot: number, team1: number | null, team2: number | null, winner: number | null, open = false, absent?: number[]): PlayoffTable & {open: boolean} => ({kolo, slot, team1, team2, winner, open, ...(absent && {absent})});
const QUARTERS = [table(1, 1, A, null, A), table(1, 2, B, C, B), table(1, 3, D, E, E), table(1, 4, F, null, F)];

test("while a Playoff is played its standings have the teams still in first, then the teams out by the round they went out in, without a place; a 1/2 finala's loser who plays for 3rd place is still in", () => {
  const semis = [table(2, 1, A, B, null, true), table(2, 2, E, F, F)];
  assert.deepEqual(playoffStandings(T3, [...QUARTERS, ...semis], new Set()), [
    {place: null, teams: [A, B, E, F], kolo: null},
    {place: null, teams: [C, D], kolo: 1},
  ]);
  // without Meč za 3. mjesto the 1/2 finala's loser is out
  assert.deepEqual(playoffStandings({...T3, third_place_best_of: null}, [...QUARTERS, ...semis], new Set()), [
    {place: null, teams: [A, B, F], kolo: null},
    {place: null, teams: [E], kolo: 2},
    {place: null, teams: [C, D], kolo: 1},
  ]);
  // a team that left after winning its table (Odlazimo between the rounds) is out of that round
  assert.deepEqual(playoffStandings(T3, QUARTERS, new Set([B])), [
    {place: null, teams: [A, E, F], kolo: null},
    {place: null, teams: [B, C, D], kolo: 1},
  ]);
});

test("once the final and the match for 3rd place are played the places are shared within a round, a team that didn't play its table after the others (5., 5., then 7.)", () => {
  const semis = [table(2, 1, A, B, A), table(2, 2, E, F, F)];
  const last = [table(3, 1, A, F, A), table(3, 2, B, E, E)];
  assert.deepEqual(playoffStandings(T3, [...QUARTERS, ...semis, ...last], new Set()), [
    {place: 1, teams: [A], kolo: 3},
    {place: 2, teams: [F], kolo: 3},
    {place: 3, teams: [E], kolo: 3},
    {place: 4, teams: [B], kolo: 3},
    {place: 5, teams: [C, D], kolo: 1},
  ]);
  // C didn't come to its 1/4 finala: it is after D
  const noShow = [table(1, 1, A, null, A), table(1, 2, B, C, B, false, [C]), table(1, 3, D, E, E), table(1, 4, F, null, F)];
  assert.deepEqual(playoffStandings(T3, [...noShow, ...semis, ...last], new Set()).slice(4), [
    {place: 5, teams: [D], kolo: 1},
    {place: 6, teams: [C], kolo: 1},
  ]);
});

// ---------- Kola, Prijave and Poredak ----------

const kolo = (number: number, name: string, tables: number, byes: number, best_of: number, third_best_of: number | null = null): TournamentStageKolo => ({
  number,
  name,
  pill: name.replace(" finala", ""),
  playoff: true,
  drops: null,
  dropped: false,
  keep: null,
  tables,
  byes,
  best_of,
  third_best_of,
});

const STAGE: TournamentStage = {
  kolo_count: 3,
  swiss_kolos: 0,
  repechage: false,
  repechage_fee: 0,
  kolos: [kolo(1, "1/4 finala", 4, 2, 3), kolo(2, "1/2 finala", 2, 0, 3), kolo(3, "Finale", 2, 0, 5, 3)],
  glavna: [],
  drop_line: null,
  dropping_after: null,
  repasaz: [],
  playoff_line: 0,
  from_glavna: 0,
  swiss_over: false,
  playoff_started: true,
  teams: [],
  unpaid: [],
  final_places: null,
  knockout: {size: 8, teams: 6, drawn: true},
  places: null,
};

test("Kola says a Playoff's draw: what it is made from and what it gives, before it and on its draft (PO2)", () => {
  assert.equal(stageKolaText(STAGE), KNOCKOUT_KOLA_TEXT);
  assert.equal(knockoutPlanText(STAGE, false), "Kolo 1 je ždrijeb u kostur. 6 ekipa je potvrdilo dolazak: kostur 8, 2 stola i 2 slobodna prolaza. Slobodne prolaze daje ždrijeb, nasumično.");
  assert.equal(knockoutPlanText(STAGE, true), "Kolo 1 je ždrijeb u kostur. 6 ekipa je prijavljeno: kostur 8, 2 stola i 2 slobodna prolaza. Slobodne prolaze daje ždrijeb, nasumično.");
  assert.equal(knockoutDrawText(STAGE, false), "6 ekipa je potvrdilo dolazak: kostur 8, 2 stola i 2 slobodna prolaza iz ždrijeba. Novi ždrijeb složi parove i slobodne prolaze ponovo, nasumično.");
  assert.equal(knockoutPlanText({...STAGE, knockout: {size: null, teams: 3, drawn: false}}, false), null);
  // a round's line: its tables and free passes apart
  assert.equal(koloLine(STAGE.kolos[0], true), "2 stola · 2 prolaza · do 2 pobjede");
});

test("what comes after a playoff round: by itself with Automatska kola, else a draft to publish (DECISIONS 179)", () => {
  assert.equal(knockoutNextText(STAGE, 1, true, true), "Kad svi mečevi završe, aplikacija sama složi i objavi 1/2 finala.");
  assert.equal(knockoutNextText(STAGE, 1, true, false), "Kad svi mečevi završe, aplikacija složi skicu: 1/2 finala. Pregledaš je i objaviš.");
  assert.equal(nextKoloText(STAGE, 2, true, true), "Kad svi mečevi završe, aplikacija sama složi i objavi finale i meč za 3. mjesto.");
  assert.equal(knockoutNextText(STAGE, 3, true, true), null);
});

test("Prijave's line and Poredak of a Playoff: still in, out in a round, the shared place once it is over (PO7)", () => {
  const playing = {...STAGE, places: [{place: null, team_ids: [A, B, E, F], kolo: null}, {place: null, team_ids: [C, D], kolo: 1}]};
  assert.deepEqual(knockoutTeamLine(playing, A), {text: "U igri", tone: "navy"});
  assert.deepEqual(knockoutTeamLine(playing, C), {text: "Ispali u 1/4 finala", tone: "red"});
  assert.equal(knockoutTeamLine(playing, 99), null);
  const over = {
    ...STAGE,
    places: [
      {place: 1, team_ids: [A], kolo: 3},
      {place: 2, team_ids: [F], kolo: 3},
      {place: 3, team_ids: [E], kolo: 3},
      {place: 4, team_ids: [B], kolo: 3},
      {place: 5, team_ids: [C, D], kolo: 1},
    ],
  };
  assert.deepEqual(knockoutTeamLine(over, D), {text: "5. mjesto", tone: "plain"});
  assert.deepEqual(knockoutTeamLine(over, E), {text: "3. mjesto", tone: "navy"});
  const t = (team1_id: number, team2_id: number, team1_wins: number, team2_wins: number, name: string) => ({team1_id, team2_id, team1_wins, team2_wins, open: false, playoff: {name, best_of: 3}});
  const kolos = [
    {number: 1, published: true, tables: [t(B, C, 2, 1, "1/4 finala"), t(D, E, 0, 2, "1/4 finala")]},
    {number: 2, published: true, tables: [t(A, B, 2, 0, "1/2 finala"), t(E, F, 1, 2, "1/2 finala")]},
    {number: 3, published: true, tables: [t(A, F, 3, 1, "Finale"), t(B, E, 0, 2, "Za 3. mjesto")]},
  ];
  const names = new Map([A, B, C, D, E, F].map((id) => [id, `E${id}`]));
  assert.deepEqual(knockoutGroups(over, kolos, names), [
    {
      title: "Finale i za 3. mjesto",
      rows: [
        {teamId: A, name: "E1", place: 1, note: "Finale 3:1"},
        {teamId: F, name: "E6", place: 2, note: "Finale 1:3"},
        {teamId: E, name: "E5", place: 3, note: "Za 3. mjesto 2:0"},
        {teamId: B, name: "E2", place: 4, note: "Za 3. mjesto 0:2"},
      ],
    },
    {
      title: "Poraženi u 1/4 finala",
      rows: [
        {teamId: C, name: "E3", place: 5, note: "1/4 finala"},
        {teamId: D, name: "E4", place: 5, note: "1/4 finala"},
      ],
    },
  ]);
  assert.deepEqual(knockoutGroups(playing, kolos.slice(0, 1), names).map((g) => g.title), ["U igri", "Ispali u 1/4 finala"]);
  // Kraj turnira's title: the shared place
  assert.equal(stagedEndTitle(over, kolos, D), "5. mjesto");
});

// ---------- the players: the free pass and Odlazimo ----------

test("a free pass says whom the team meets next: the winner of the table beside it while that one plays, then that team (PO5)", () => {
  const row = (slot: number, team1_id: number, team2_id: number, team1_wins: number, team2_wins: number, open: boolean, table_number: number | null) => ({
    team1_id,
    team2_id,
    team1_wins,
    team2_wins,
    open,
    table_number,
    team1: {team_name: `E${team1_id}`},
    team2: {team_name: team2_id === BYE_TEAM_ID ? "Slobodan prolaz" : `E${team2_id}`},
    playoff: {slot},
  });
  const isBye = (id: number) => id === BYE_TEAM_ID;
  const playing = [{number: 1, tables: [row(1, A, BYE_TEAM_ID, 2, 0, false, null), row(2, B, C, 0, 0, true, 3)]}];
  assert.deepEqual(playoffByeCard(STAGE, playing, A, 1, isBye), {
    round: "1/4 finala",
    title: "Slobodan prolaz u 1/4 finala",
    line: "Ždrijeb vam je dao prolaz bez igre. Igrate 1/2 finala kad završe svi stolovi 1/4 finala, protiv pobjednika stola 3 (E2 – E3).",
    big: "Čekate 1/2 finala",
  });
  const decided = [{number: 1, tables: [row(1, A, BYE_TEAM_ID, 2, 0, false, null), row(2, B, C, 1, 2, false, 3)]}];
  assert.match(playoffByeCard(STAGE, decided, A, 1, isBye)!.line, /, protiv ekipe E3\.$/);
  assert.equal(playoffByeCard(STAGE, playing, B, 1, isBye), null);
});

test("Odlazimo at a playoff table gives the match up, and says so: the final's loser stays 2nd, the match for 3rd place gives 4th, an earlier round ends the tournament (PO6, DECISIONS 179)", () => {
  assert.deepEqual(forfeitSheet("1/4 finala", "Zagorci", "1/2 finala"), {
    label: "Odlazimo",
    title: "Odlazite?",
    text: "Predajete meč 1/4 finala ekipi Zagorci. Zagorci idu u 1/2 finala, a vi završavate turnir iza ostalih poraženih u 1/4 finala. Odigrane partije ostaju.",
  });
  assert.equal(forfeitSheet("1/2 finala", "Zagorci", "Finale").text, "Predajete meč 1/2 finala ekipi Zagorci. Zagorci idu u finale, a vi završavate turnir iza ostalih poraženih u 1/2 finala. Odigrane partije ostaju.");
  assert.equal(forfeitSheet("Finale", "Zagorci", null).text, "Predajete finale ekipi Zagorci. Zagorci su pobjednici turnira, a vi ostajete drugi.");
  assert.equal(forfeitSheet("Za 3. mjesto", "Zagorci", null).text, "Predajete meč za 3. mjesto ekipi Zagorci. Zagorci su treći, a vi četvrti.");
  // only the tournament's card known (Turniri): the last round's table may be either match, so its name isn't said
  const t = {format: "PLAYOFF" as const, playoff_size: 8, repechage: false, rounds: 0, ...GAMES};
  assert.equal(cardForfeit(t, 1, "Zagorci")!.text, forfeitSheet("1/4 finala", "Zagorci", "1/2 finala").text);
  assert.equal(cardForfeit(t, 3, "Zagorci")!.text, "Predajete meč ekipi Zagorci. Zagorci idu dalje, a vi završavate turnir. Odigrane partije ostaju.");
  assert.equal(cardForfeit({...t, format: "SWISS_PLAYOFF", rounds: 5}, 3, "Zagorci"), null);
});

test("a playoff match given up with Odlazimo reads Predaja on the organizer's Kola, not Dodijeljena pobjeda", () => {
  const base: StateTable = {
    status: "PUBLISHED",
    open: false,
    bye: false,
    published_at: new Date("2026-12-27T18:00:00Z"),
    started: true,
    attendance: "NO_SHOW",
    attendance_at: new Date("2026-12-27T18:20:00Z"),
    answered_by: "Zagorci",
    other: "Istrani",
    matches: [],
    team1: "Zagorci",
    team2: "Istrani",
    matches_per_round: 3,
    today: true,
  };
  const s = tableState({...base, forfeit: true}, new Date(), 35, () => "19:20");
  assert.deepEqual(s, {kind: "no_show", label: "Predaja", note: "Istrani predali meč (Odlazimo) · Zagorci idu dalje · partije do pobjede 1001 : 700"});
  assert.equal(tableState({...base, attendance_by_admin: true}, new Date(), 35, () => "19:20").label, "Dodijeljena pobjeda");
});

test("a standings row's place is its shared one when the server gives it (5., 5.), else its row", () => {
  const item = (team_id: number, place?: number) => ({team_id, team: {team_name: `E${team_id}`}, rounds_played: 1, wins: 0, draws: 0, losses: 1, point_difference: 0, score: 0, place});
  assert.deepEqual(toStandingsRows([item(1, 1), item(3, 5), item(4, 5)]).map((r) => r.rank), [1, 5, 5]);
  assert.deepEqual(toStandingsRows([item(1), item(3)]).map((r) => r.rank), [1, 2]);
});

test("a playoff table's free pass reads Slobodan prolaz, a Swiss Kolo's bye Slobodna runda", () => {
  const row = (playoff: {slot: number; name: string; best_of: number} | null) => ({id: 1, table_number: 1, team1_id: 5, team2_id: BYE_TEAM_ID, team1: {team_name: "E5"}, team2: {team_name: "Bye"}, team1_wins: 1, team2_wins: 0, open: false, playoff});
  const [pass] = toTableRows([row({slot: 1, name: "1/4 finala", best_of: 1})]);
  assert.deepEqual([pass.teamB, pass.bye, pass.games], ["Slobodan prolaz", true, true]);
  assert.equal(toTableRows([row(null)])[0].teamB, "Slobodna runda");
});

// DECISIONS 182 (package 4): a Playoff's pills are Kostur and its rounds (PO5); once it is over Poredak comes first
test("a Playoff's pills: Kostur and the rounds out while it is played, opening the round being played (Kostur before any); Poredak first once it is over", () => {
  assert.deepEqual(homePills(STAGE, [1], 1), [
    {key: KOSTUR_PILL, label: "Kostur"},
    {key: 1, label: "1/4 finala", live: true},
  ]);
  assert.equal(homeOpenPill(STAGE, [1], 1, null), 1);
  assert.equal(homeOpenPill(STAGE, [], null, null), KOSTUR_PILL);
  const over = {...STAGE, final_places: [1, 6, 5, 2, 3, 4]};
  assert.deepEqual(homePills(over, [1, 2, 3], null).map((p) => p.label), ["Poredak", "Kostur", "1/4 finala", "1/2 finala", "Finale"]);
  assert.equal(homeOpenPill(over, [1, 2, 3], null, null), GLAVNA_PILL);
});
