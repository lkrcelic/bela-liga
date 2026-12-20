// Playoff s repasažom on the screens (DECISIONS 192, package 8 of FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md; canvas Format
// turnira PR2–PR8): its Kolos with both rounds and their tables, where each team is (with the deadline of its switch),
// Prijave's note, the players' pills, sections, cards (Repasaž, Ekstra život) and the final standings' titles.
import assert from "node:assert/strict";
import {test} from "node:test";
import {isByeTeam} from "@/app/_lib/bye";
import type {TournamentStage, TournamentStageKolo, TournamentStageTeam} from "@/app/_interfaces/tournament";
import {repechageOffer} from "@/app/_lib/tournamentRepechage";
import {StageEntry} from "@/app/_lib/tournamentStages";
import {stageView, StageTableRow} from "@/app/_lib/tournamentStageView";
import {
  homePills,
  inKolo,
  knockoutGroups,
  knockoutNextText,
  knockoutTeamLine,
  koloLine,
  koloSections,
  repechageBanner,
  finishedOfferCard,
  repechageOfferCard,
  repechageToggle,
  stagedWaiting,
  stagedEndTitle,
  stagedNext,
  stagedTeamDone,
  stageKolaText,
  KNOCKOUT_REPECHAGE_KOLA_TEXT,
} from "@/app/_lib/ui/tournamentStageUi";
import {boardMatches, latestBox, playoffBracket, repechageBracket, repechageColumns} from "@/app/_lib/ui/tournamentScreen";
import {fitView, repechageLayout, ZOOM_MIN} from "@/app/_lib/ui/bracketLayout";
import {run, tournament, type Play} from "./helpers/repechageRun";

// ---------- the view, from a tournament played through its logic ----------

// The view of a bracket of 8 with Repasaž do 1/2 after Kolo upTo (played and paid for), every game 1
function viewAfter(upTo: number, play: Omit<Play, "upTo"> = {}, until: "1/2" | "finale" = "1/2", extra = false) {
  const t = {...tournament(8, until, {extra, bestOf: [1, 1, 1, 1, 1], own: extra ? [1, 1, 1, 1] : [1, 1, 1]}), matches_per_round: 1};
  const r = run(t, 8, {...play, upTo});
  const entries: StageEntry[] = Array.from({length: 8}, (_, i) => i + 1).map((id) => ({
    teamId: id,
    name: `Ekipa ${id}`,
    eliminatedKolo: null,
    repechageFrom: r.paid.has(id) ? (repechageOffer(t, r.tables, id)?.kolo ?? null) : null,
    outAfter: r.out.has(id) ? upTo : null,
  }));
  const rows: StageTableRow[] = r.tables.map((x) => ({
    kolo: x.kolo,
    team1Id: x.team1,
    team2Id: x.team2,
    team1Wins: x.team1Wins,
    team2Wins: x.team2Wins,
    open: !x.decided,
    started: true,
    diff: 0,
    scored: true,
    matches: x.matches,
    slot: x.slot,
    repechage: x.repechage,
    absent: x.absent,
  }));
  return {view: stageView(t, entries, rows, upTo, 8), run: r};
}

test("the Kolos of Playoff s repasažom: both rounds with their tables made, else as when every loser pays; pills their numbers", () => {
  // 2 of the 4 losers paid: Repasaž 1 is 1 table, against 2 when every loser pays
  const {view} = viewAfter(2, {pays: (id) => id === 5 || id === 6 || id > 8});
  assert.equal(view.koloCount, 5);
  assert.deepEqual(
    view.kolos.map((k) => [k.number, k.name, k.pill, k.mainName, k.repasaz, k.grand]),
    [
      [1, "1/4 finala", "1", "1/4 finala", null, null],
      [2, "1/2 finala · Repasaž 1", "2", "1/2 finala", {name: "Repasaž 1", tables: 1, byes: 0}, null],
      // not made: Repasaž 2 when every loser pays (2 + 2)
      [3, "Finale glavnog · Repasaž 2", "3", "Finale glavnog", {name: "Repasaž 2", tables: 2, byes: 0}, null],
      [4, "Finale repasaža", "4", null, {name: "Finale repasaža", tables: 1, byes: 0}, null],
      [5, "Veliko finale", "5", null, null, "grand"],
    ]
  );
  assert.deepEqual(view.kolos.map((k) => [k.tables, k.byes]), [[4, 0], [2, 0], [1, 0], [0, 0], [1, 0]]);
});

test("where each team is: the main bracket, out of it with its switch open until the Kolo it would play in, in Repasaž, out of it", () => {
  // after Kolo 1: the 4 losers may pay until Kolo 2 is published; 5 paid at once
  const {view: after1} = viewAfter(1, {pays: (id) => id === 5});
  const team = (v: typeof after1, id: number) => v.teams.find((x) => x.teamId === id)!;
  assert.deepEqual([team(after1, 1).stage, team(after1, 1).repechage], ["glavna", "off"]);
  assert.deepEqual([team(after1, 8).stage, team(after1, 8).from, team(after1, 8).round, team(after1, 8).repechage], ["dropped", 2, "1/4 finala", "open"]);
  assert.deepEqual([team(after1, 5).stage, team(after1, 5).from, team(after1, 5).repechage], ["repasaz", 2, "open"]);
  // after Kolo 2 (published): the deadline is gone for the ones who didn't pay; 5 and 6 paid and met in Repasaž 1
  const {view: after2} = viewAfter(2, {pays: (id) => id === 5 || id === 6});
  assert.deepEqual([team(after2, 8).stage, team(after2, 8).repechage, team(after2, 8).from], ["dropped", "off", null]);
  assert.deepEqual([team(after2, 5).stage, team(after2, 5).repechage], ["repasaz", "locked"]);
  // 6 lost Repasaž 1 to 5
  assert.deepEqual([team(after2, 6).stage, team(after2, 6).round, team(after2, 6).repechage], ["dropped", "Repasaž 1", "locked"]);
  // the 1/2 finala's losers may pay until Kolo 3
  const semiLoser = after2.teams.find((x) => x.stage === "dropped" && x.round === "1/2 finala")!;
  assert.deepEqual([semiLoser.from, semiLoser.repechage], [3, "open"]);
  // a team that went home is gone, with the round it went out in
  const {view: left} = viewAfter(1, {pays: () => false, leaves: (id, k) => id === 8 && k === 1});
  assert.deepEqual([team(left, 8).stage, team(left, 8).round, team(left, 8).repechage], ["gone", "1/4 finala", "off"]);
  // no final standings while it is played
  assert.equal(after2.places, null);
  assert.equal(after2.finalPlaces, null);
});

test("the final standings' groups are named for their titles (PR8): Veliko finale, Finale glavnog, the rounds of Repasaž, Bez repasaža with the round in the note", () => {
  // every loser pays but 8; Repasaž's winner beats the main winner in Veliko finale
  const {view} = viewAfter(5, {pays: (id) => id !== 8, wins: (x, kolo) => (kolo === 5 ? x.team2 : Math.min(x.team1, x.team2))});
  assert.deepEqual(
    view.places!.map((g) => [g.place, g.kind, g.name, g.note]),
    [
      [1, "final", "Veliko finale", "Veliko finale"],
      [2, "final", "Veliko finale", "Veliko finale"],
      [3, "main", "Finale glavnog", "Finale glavnog"],
      [4, "repasaz", "Finale repasaža", "Finale repasaža"],
      [5, "repasaz", "Repasaž 2", "Repasaž 2"],
      [7, "repasaz", "Repasaž 1", "Repasaž 1"],
      [8, "without", "Bez repasaža", "1/4 finala"],
    ]
  );
  assert.deepEqual(view.finalPlaces?.length, 8);
});

// ---------- the screens' words, from the API's stage ----------

const kolo = (over: Partial<TournamentStageKolo>): TournamentStageKolo => ({
  number: 1,
  name: "",
  pill: "1",
  playoff: true,
  drops: null,
  dropped: false,
  keep: null,
  tables: 0,
  byes: 0,
  best_of: 1,
  third_best_of: null,
  repasaz: null,
  main_name: null,
  grand: null,
  ...over,
});

const KOLOS: TournamentStageKolo[] = [
  kolo({number: 1, name: "1/4 finala", main_name: "1/4 finala", tables: 4}),
  kolo({number: 2, name: "1/2 finala · Repasaž 1", main_name: "1/2 finala", tables: 2, best_of: 3, repasaz: {name: "Repasaž 1", tables: 2, byes: 1}}),
  kolo({number: 3, name: "Finale glavnog · Repasaž 2", main_name: "Finale glavnog", tables: 1, best_of: 3, repasaz: {name: "Repasaž 2", tables: 2, byes: 0}}),
  kolo({number: 4, name: "Repasaž 3", repasaz: {name: "Repasaž 3", tables: 1, byes: 0}}),
  kolo({number: 5, name: "Finale repasaža", repasaz: {name: "Finale repasaža", tables: 1, byes: 0}, best_of: 3}),
  kolo({number: 6, name: "Veliko finale", grand: "grand", tables: 1, best_of: 5}),
  kolo({number: 7, name: "Revanš", grand: "rematch", tables: 1, best_of: 5}),
];

const teamOf = (over: Partial<TournamentStageTeam> & {team_id: number}): TournamentStageTeam => ({stage: "glavna", after: null, from: null, repechage: "off", seed: null, final: false, round: null, ...over});

function stageWith(teams: TournamentStageTeam[], over: Partial<TournamentStage> = {}): TournamentStage {
  return {
    kolo_count: 7,
    swiss_kolos: 0,
    repechage: false,
    repechage_fee: 10,
    kolos: KOLOS,
    glavna: [],
    drop_line: null,
    dropping_after: null,
    repasaz: [],
    playoff_line: 0,
    from_glavna: 0,
    swiss_over: true,
    playoff_started: true,
    teams,
    unpaid: [],
    final_places: null,
    knockout: {size: 8, teams: 8, drawn: true, repechage: {fee: 10, until: "Finale", extra_life: true, on: true}},
    places: null,
    ...over,
  };
}

test("Kola: a Kolo's line has both rounds with their tables and the games (PR2), the note on top says every Kolo is a draft", () => {
  assert.equal(koloLine(KOLOS[0], true), "4 stola · Repasaža još nema · 1 partija");
  assert.equal(koloLine(KOLOS[1], true), "2 stola · 1 stol · 1 prolaz u Repasažu · do 2 pobjede");
  assert.equal(koloLine(KOLOS[3], true), "glavni kostur čeka · 1 stol · 1 partija");
  assert.equal(koloLine(KOLOS[5], true), "1 stol · do 3 pobjede");
  assert.equal(koloLine(KOLOS[1], false), "do 2 pobjede");
  assert.equal(stageKolaText(stageWith([])), KNOCKOUT_REPECHAGE_KOLA_TEXT);
  // the side card: what makes the next Kolo
  const stage = stageWith([]);
  assert.equal(knockoutNextText(stage, 1, true, false), "Kad svi mečevi završe, aplikacija složi skicu Kola 2: 1/2 finala · Repasaž 1. Uključiš repasaže ekipama koje su platile, pregledaš je i objaviš. Kolo samo od slobodnih prolaza objavi se samo.");
  assert.equal(knockoutNextText(stage, 5, false, false), "Veliko finale igraju pobjednik glavnog kostura i pobjednik Repasaža.");
  assert.equal(knockoutNextText(stage, 6, true, false), "Revanš se slaže ako pobjednik glavnog kostura izgubi Veliko finale i plati ekstra život: uključiš mu Repasaž u Prijavama.");
});

test("Prijave: each team's line, its switch's title with the deadline, and the note for the soonest deadline (PR5)", () => {
  const teams = [
    teamOf({team_id: 1}),
    teamOf({team_id: 2, stage: "dropped", after: 2, from: 3, repechage: "open", final: true, round: "1/2 finala"}),
    teamOf({team_id: 3, stage: "dropped", after: 1, repechage: "off", final: true, round: "1/4 finala"}),
    teamOf({team_id: 4, stage: "repasaz", from: 2, repechage: "locked"}),
    teamOf({team_id: 5, stage: "repasaz", from: 3, repechage: "open"}),
    teamOf({team_id: 6, stage: "dropped", after: 3, repechage: "locked", final: true, round: "Repasaž 2"}),
    teamOf({team_id: 7, stage: "gone", after: 1, final: true, round: "1/4 finala"}),
  ];
  const stage = stageWith(teams);
  const line = (id: number) => knockoutTeamLine(stage, id)?.text;
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map(line), [
    "Glavni kostur",
    "Ispali u 1/2 finala · plaća do objave Kola 3",
    "Ispali u 1/4 finala · bez repasaža",
    "Repasaž od Kola 2",
    "Repasaž od Kola 3",
    "Ispali u Repasažu 2",
    "Otišli · ispali u 1/4 finala",
  ]);
  const toggle = (id: number) => repechageToggle(teams[id - 1], true);
  assert.deepEqual(toggle(2), {on: false, enabled: true, locked: false, title: "Uključi kad ekipa plati repasaž, do objave Kola 3."});
  assert.deepEqual(toggle(5), {on: true, enabled: true, locked: false, title: "Ekipa igra u Repasažu od Kola 3. Isključi dok to kolo nije objavljeno."});
  assert.deepEqual(toggle(4), {on: true, enabled: false, locked: true, title: "Repasaž je zaključan: ekipa igra u Repasažu od Kola 2."});
  assert.equal(toggle(1).title, "Repasaž se uključuje kad ekipa izgubi u glavnom kosturu.");
  assert.equal(toggle(3).title, "Ova ekipa više ne može kupiti repasaž.");
  assert.equal(repechageBanner(stage), "Kolo 3 (Repasaž 2) čeka objavu: uključi Repasaž ekipama koje su platile, 10 € po ekipi. Tko nije platio do objave, ispao je.");
  // with a later deadline too (the main final's loser, until Kolo 5) the note is of the soonest
  const later = teamOf({team_id: 8, stage: "dropped", after: 3, from: 5, repechage: "open", final: true, round: "Finale glavnog"});
  assert.equal(repechageBanner(stageWith([later, ...teams])), repechageBanner(stage));
  assert.equal(repechageBanner(stageWith([later])), "Kolo 5 (Finale repasaža) čeka objavu: uključi Repasaž ekipama koje su platile, 10 € po ekipi. Tko nije platio do objave, ispao je.");
  // nobody may pay: no note
  assert.equal(repechageBanner(stageWith(teams.filter((x) => x.repechage !== "open"))), null);
  // the final places once settled
  const settled = stageWith(teams, {places: [{place: 1, team_ids: [1], kolo: 6, kind: "final", name: "Veliko finale", note: "Veliko finale"}]});
  assert.equal(knockoutTeamLine(settled, 1)?.text, "1. mjesto");
});

test("the players: pills Kostur and Kolo n, a Kolo in sections by bracket (PR4), the next round by the team's bracket, done or not", () => {
  const teams = [
    teamOf({team_id: 1}),
    teamOf({team_id: 2, stage: "repasaz", from: 2, repechage: "locked"}),
    teamOf({team_id: 3, stage: "dropped", after: 1, from: 2, repechage: "open", final: true, round: "1/4 finala"}),
    teamOf({team_id: 4, stage: "dropped", after: 1, repechage: "off", final: true, round: "1/4 finala"}),
  ];
  const stage = stageWith(teams);
  assert.deepEqual(
    homePills(stage, [1, 2], 2).map((p) => p.label),
    ["Kostur", "Kolo 1", "Kolo 2"]
  );
  assert.deepEqual(koloSections(stage, 2), [
    {title: "1/2 finala · do 2 pobjede", repechage: false},
    {title: "Repasaž 1 · do 2 pobjede", repechage: true},
  ]);
  assert.deepEqual(koloSections(stage, 6), [{title: "Veliko finale", repechage: null}]);
  assert.deepEqual(koloSections(stage, 1), [{title: "1/4 finala", repechage: null}]);
  assert.deepEqual(stagedNext(stage, [], 1, 3), {kolo: "Finale glavnog", big: "Finale glavnog uskoro"});
  assert.deepEqual(stagedNext(stage, [], 2, 3), {kolo: "Repasaž 2", big: "Repasaž 2 uskoro"});
  assert.deepEqual([1, 2, 3, 4].map((id) => stagedTeamDone(stage, [], id)), [false, false, false, true]);
  assert.equal(stagedEndTitle(stage, [], 4), "Ispali u 1/4 finala");
  assert.equal(stagedEndTitle(stageWith([teamOf({team_id: 9, stage: "dropped", round: "Finale repasaža", repechage: "locked"})]), [], 9), "Ispali u finalu repasaža");
});

test("the card of a team that may buy a repasaž (PR6) and of the main winner who lost Veliko finale with Ekstra život (PR7)", () => {
  const teams = [
    teamOf({team_id: 3, stage: "dropped", after: 2, from: 3, repechage: "open", final: true, round: "1/2 finala"}),
    teamOf({team_id: 1, stage: "dropped", after: 6, from: 7, repechage: "open", final: true, round: "Veliko finale"}),
    teamOf({team_id: 4, stage: "dropped", after: 1, repechage: "off", final: true, round: "1/4 finala"}),
  ];
  const stage = stageWith(teams);
  const grand = {number: 6, tables: [{team1_id: 1, team2_id: 5, team1_wins: 2, team2_wins: 3, open: false, team1: {team_name: "Zagorci"}, team2: {team_name: "Slavonci"}}]};
  assert.deepEqual(repechageOfferCard(stage, [grand], 3), {
    label: "Repasaž",
    chip: "REPASAŽ 1/2 FINALA",
    title: "Ispali ste u 1/2 finala",
    line: "Repasaž 10 € po ekipi, do objave Kola 3.",
    note: "Platite organizatoru i igrate Repasaž 2 protiv pobjednika Repasaža 1. Pobjednik Repasaža igra veliko finale. Bez repasaža turnir za vas završava.",
    big: "Kupite repasaž?",
  });
  assert.deepEqual(repechageOfferCard(stage, [grand], 1), {
    label: "Ekstra život",
    chip: "VELIKO FINALE",
    title: "Izgubili ste veliko finale 2:3",
    line: "Kao pobjednik glavnog kostura imate ekstra život: repasaž 10 €.",
    note: "Platite organizatoru i igrate revanš protiv ekipe Slavonci, do 3 pobjede. Pobjednik revanša je prvi. Bez revanša ste drugi.",
    big: "Kupite revanš?",
  });
  // Tvoja ekipa on the tournament's page between the tables says the card's words, without Odlazimo
  assert.deepEqual(stagedWaiting(stage, [], 3, 2, null), {text: "Ispali ste u 1/2 finala. Repasaž 10 € po ekipi, do objave Kola 3. Platite organizatoru i igrate Repasaž 2 protiv pobjednika Repasaža 1. Pobjednik Repasaža igra veliko finale. Bez repasaža turnir za vas završava.", leave: false});
  // the finished tournament's page: Revanš's card for its main winner, nothing for another team or another format
  const results = {stage, kolos: [grand], my_team_id: 1} as never;
  assert.equal(finishedOfferCard({format: "PLAYOFF", phase: "finished", me: {team_id: 1, status: "REGISTERED"}}, results)?.big, "Kupite revanš?");
  assert.equal(finishedOfferCard({format: "PLAYOFF", phase: "active", me: {team_id: 1, status: "REGISTERED"}}, results), null);
  assert.equal(finishedOfferCard({format: "SWISS_PLAYOFF", phase: "finished", me: {team_id: 1, status: "REGISTERED"}}, results), null);
  assert.equal(finishedOfferCard({format: "PLAYOFF", phase: "finished", me: {team_id: 4, status: "REGISTERED"}}, {stage, kolos: [grand], my_team_id: 4} as never), null);
  // no card for a team whose switch is closed, nor without a repasaž in the bracket
  assert.equal(repechageOfferCard(stage, [grand], 4), null);
  assert.equal(repechageOfferCard(stageWith(teams, {knockout: {size: 4, teams: 4, drawn: true, repechage: {fee: 10, until: "1/8 finala", extra_life: false, on: false}}}), [grand], 3), null);
});

test("the final standings' titles and notes come from the groups (PR8)", () => {
  const stage = stageWith([], {
    places: [
      {place: 1, team_ids: [5], kolo: 6, kind: "final", name: "Veliko finale", note: "Veliko finale"},
      {place: 2, team_ids: [1], kolo: 6, kind: "final", name: "Veliko finale", note: "Veliko finale"},
      {place: 3, team_ids: [2], kolo: 3, kind: "main", name: "Finale glavnog", note: "Finale glavnog"},
      {place: 4, team_ids: [3, 4], kolo: 4, kind: "repasaz", name: "Repasaž 3", note: "Repasaž 3"},
      {place: 6, team_ids: [6], kolo: 2, kind: "without", name: "Bez repasaža", note: "1/2 finala"},
      {place: 7, team_ids: [7, 8], kolo: 1, kind: "without", name: "Bez repasaža", note: "1/4 finala"},
    ],
  });
  const names = new Map([1, 2, 3, 4, 5, 6, 7, 8].map((id) => [id, `Ekipa ${id}`]));
  assert.deepEqual(
    knockoutGroups(stage, [], names).map((g) => [g.title, g.rows.map((r) => [r.place, r.name, r.note])]),
    [
      ["Veliko finale", [[1, "Ekipa 5", "Veliko finale"], [2, "Ekipa 1", "Veliko finale"]]],
      ["Finale glavnog", [[3, "Ekipa 2", "Finale glavnog"]]],
      ["Repasaž 3", [[4, "Ekipa 3", "Repasaž 3"], [4, "Ekipa 4", "Repasaž 3"]]],
      ["Bez repasaža", [[6, "Ekipa 6", "1/2 finala"], [7, "Ekipa 7", "1/4 finala"], [7, "Ekipa 8", "1/4 finala"]]],
    ]
  );
});

test("the drawn bracket keeps to the main bracket: its Kolos with a main round and their main tables", () => {
  const stage = stageWith([]);
  const table = (team1: number, team2: number, repechage: boolean, slot: number) => ({
    id: team1 * 10 + team2,
    team1_id: team1,
    team2_id: team2,
    team1_wins: 1,
    team2_wins: 0,
    open: false,
    status: "PUBLISHED",
    team1: {team_name: `E${team1}`},
    team2: {team_name: `E${team2}`},
    matches: [],
    playoff: {slot, name: repechage ? "Repasaž 1" : "1/2 finala", best_of: 1, repechage},
  });
  // Repasaž's table first, at its own place 1: the bracket doesn't take it
  const kolos = [{number: 2, published: true, tables: [table(5, 8, true, 1), table(1, 4, false, 1), table(2, 3, false, 2)]}];
  const rounds = playoffBracket(stage, kolos as never);
  const seated = rounds.flatMap((r) => [...r.matches, ...(r.third ? [r.third] : [])]).flatMap((m) => [m.top.team_id, m.bottom.team_id]);
  assert.ok(!seated.includes(5) && !seated.includes(8));
  assert.deepEqual(rounds.map((r) => [r.kolo, r.name, r.pill, r.matches.length]), [[1, "1/4 finala", "1/4", 4], [2, "1/2 finala", "1/2", 2], [3, "Finale glavnog", "F", 1]]);
  assert.deepEqual(rounds[1].matches.map((m) => [m.top.team_id, m.bottom.team_id]), [[1, 4], [2, 3]]);
  assert.ok(!isByeTeam(rounds[1].matches[0].top.team_id ?? 0));
});

test("a round after u: u Repasažu 2, u finalu repasaža, u finalu glavnog, u velikom finalu, u revanšu, u 1/2 finala", () => {
  assert.deepEqual(
    ["Repasaž 2", "Finale repasaža", "Finale glavnog", "Veliko finale", "Revanš", "1/2 finala"].map(inKolo),
    ["u Repasažu 2", "u finalu repasaža", "u finalu glavnog", "u velikom finalu", "u revanšu", "u 1/2 finala"]
  );
});

// ---------- the drawn board (PR3, DECISIONS 194) ----------

const SIZES = {boxW: 200, boxH: 60, gapX: 40, gapY: 10, headH: 50};

test("the board's columns are the Kolos: the main bracket on top, each round of Repasaž below in its Kolo's column, Veliko finale to the right between the two finals", () => {
  // bracket 8, Repasaž do finala, Ekstra život: the main rounds in Kolos 1–3, Repasaž 1–4 in Kolos 2–5, Veliko finale 6, Revanš 7
  const l = repechageLayout(
    [4, 2, 1],
    [
      {column: 1, count: 2},
      {column: 2, count: 2},
      {column: 3, count: 1},
      {column: 4, count: 1},
    ],
    [
      {column: 5, count: 1},
      {column: 6, count: 1},
    ],
    SIZES
  );
  const step = SIZES.boxW + SIZES.gapX;
  const mainBottom = Math.max(...l.boxes.map((b) => b.y + b.h));
  // every round of Repasaž in its Kolo's column, below the main bracket and its titles
  assert.deepEqual(Array.from(new Set(l.repasaz.map((b) => b.x))), [1, 2, 3, 4].map((c) => c * step));
  assert.ok(l.repasazTop >= mainBottom);
  assert.ok(Math.min(...l.repasaz.map((b) => b.y)) >= l.repasazTop + SIZES.headH);
  assert.deepEqual(l.repasazHeads.map((h) => [h.x, h.y]), [1, 2, 3, 4].map((c) => [c * step, l.repasazTop]));
  // the rounds of one table centred on the tallest round of Repasaž
  const two = l.repasaz.filter((b) => b.round === 0);
  const one = l.repasaz.find((b) => b.round === 2)!;
  assert.equal(one.y + one.h / 2, (two[0].y + two[1].y + SIZES.boxH) / 2);
  // Veliko finale and Revanš to the right, level with the middle of the main final and Finale repasaža
  const mainFinal = l.boxes.find((b) => b.round === 2)!;
  const lbFinal = l.repasaz.find((b) => b.round === 3)!;
  assert.deepEqual(l.grand.map((b) => b.x), [5 * step, 6 * step]);
  assert.equal(l.grand[0].y + SIZES.boxH / 2, (mainFinal.y + lbFinal.y + SIZES.boxH) / 2);
  // a line from each final into Veliko finale
  const into = l.lines.filter((x) => x.d.endsWith(`H ${5 * step}`));
  assert.equal(into.length, 2);
  assert.ok(into.some((x) => x.d.startsWith(`M ${mainFinal.x + mainFinal.w} `)) && into.some((x) => x.d.startsWith(`M ${lbFinal.x + lbFinal.w} `)));
  assert.equal(l.width, 6 * step + SIZES.boxW);
  // the whole board fits a phone's width
  const wide = repechageLayout([8, 4, 2, 1], [1, 2, 3, 4, 5, 6].map((c, i) => ({column: c, count: [4, 4, 2, 2, 1, 1][i]})), [{column: 7, count: 1}, {column: 8, count: 1}], {boxW: 196, boxH: 62, gapX: 36, gapY: 12, headH: 48});
  const v = fitView(wide, {width: 340, height: 600});
  assert.ok(v.k * wide.width <= 340 && v.k >= ZOOM_MIN);
});

test("the board's rounds: Repasaž's tables by their table at the club, else waiting places as when every loser pays; Veliko finale's two winners until it is made; the TV's columns", () => {
  const stage = stageWith([]);
  const t = (id: number, team1: number, team2: number, repechage: boolean, slot: number, table: number) => ({
    id,
    team1_id: team1,
    team2_id: team2,
    team1_wins: 0,
    team2_wins: 0,
    open: true,
    status: "PUBLISHED",
    table_number: table,
    team1: {team_name: `E${team1}`},
    team2: {team_name: `E${team2}`},
    matches: [],
    ongoingMatches: [],
    playoff: {slot, name: repechage ? "Repasaž 1" : "1/2 finala", best_of: 3, repechage},
  });
  const kolos = [{number: 2, published: true, tables: [t(3, 6, 7, true, 2, 4), t(1, 1, 4, false, 1, 1), t(2, 2, 3, false, 2, 2), t(4, 5, 0, true, 1, 3)]}];
  const b = repechageBracket(stage, kolos as never)!;
  assert.deepEqual(b.main.map((r) => r.name), ["1/4 finala", "1/2 finala", "Finale glavnog"]);
  assert.deepEqual(
    b.repasaz.map((r) => [r.column, r.name, r.pill, r.state, r.matches.length]),
    [
      [1, "Repasaž 1", "R1", "live", 2],
      [2, "Repasaž 2", "R2", "waiting", 2],
      [3, "Repasaž 3", "R3", "waiting", 1],
      [4, "Finale repasaža", "FR", "waiting", 1],
    ]
  );
  // in their places' order, numbered by their tables at the club; the free pass's
  assert.deepEqual(b.repasaz[0].matches.map((m) => [m.slot, m.top.name, m.bottom.name]), [[3, "E5", "Slobodan prolaz"], [4, "E6", "E7"]]);
  assert.deepEqual(b.repasaz[1].matches.map((m) => [m.state, m.top.name]), [["waiting", "—"], ["waiting", "—"]]);
  assert.deepEqual(b.grand.map((r) => [r.column, r.name, r.pill, r.matches[0].top.name, r.matches[0].bottom.name]), [
    [5, "Veliko finale", "VF", "Pobjednik glavnog", "Pobjednik Repasaža"],
    [6, "Revanš", "Rev", "Pobjednik glavnog", "Pobjednik Repasaža"],
  ]);
  // the TV's Kolo 2 with its neighbours (Kolos 1–3): their main rounds, Repasaž 1 and 2
  const around = repechageColumns(b, [0, 1, 2]);
  assert.deepEqual(around.main.map((r) => r.name), ["1/4 finala", "1/2 finala", "Finale glavnog"]);
  assert.deepEqual(around.repasaz.map((r) => [r.column, r.name]), [[1, "Repasaž 1"], [2, "Repasaž 2"]]);
  assert.deepEqual(around.grand, []);
  // Kolos 3–5: re-placed from the first column
  const later = repechageColumns(b, [2, 3, 4]);
  assert.deepEqual(later.main.map((r) => r.name), ["Finale glavnog"]);
  assert.deepEqual(later.repasaz.map((r) => [r.column, r.name]), [[0, "Repasaž 2"], [1, "Repasaž 3"], [2, "Finale repasaža"]]);
  // Moja ekipa: the team's latest match of either bracket (E5 lost the 1/4 finala and has its free pass in Repasaž 1)
  const layout = repechageLayout(b.main.map((r) => r.matches.length), b.repasaz.map((r) => ({column: r.column, count: r.matches.length})), b.grand.map((r) => ({column: r.column, count: 1})), SIZES);
  const boxes = boardMatches({rounds: b.main, repasaz: b.repasaz, grand: b.grand, layout});
  const lostQuarter = {...b, main: b.main.map((r, i) => (i === 0 ? {...r, matches: r.matches.map((m, j) => (j === 0 ? {...m, bottom: {...m.bottom, team_id: 5, name: "E5"}} : m))} : r))};
  const withQuarter = boardMatches({rounds: lostQuarter.main, repasaz: b.repasaz, grand: b.grand, layout});
  assert.equal(latestBox(withQuarter, 5), layout.repasaz.find((x) => x.round === 0 && x.index === 0));
  assert.equal(latestBox(boxes, 1)?.x, layout.boxes.find((x) => x.round === 1 && x.index === 0)?.x);
  assert.equal(latestBox(boxes, 99), null);
  assert.equal(latestBox(boxes, null), null);
  // a plain Playoff has none
  assert.equal(repechageBracket({kolos: [kolo({number: 1, name: "1/2 finala", repasaz: undefined, main_name: undefined, grand: undefined})]}, []), null);
});
