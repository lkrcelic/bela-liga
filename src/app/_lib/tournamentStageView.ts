import {isByeTeam} from "@/app/_lib/bye";
import {TableResult} from "@/app/_lib/tournaments";
import {playoffSplit} from "@/app/_lib/tournamentFormat";
import {
  dropPlan,
  finalPlaces,
  koloCount,
  koloName,
  koloPill,
  koloStage,
  PlayedPlayoffTable,
  playoffWinnerOf,
  repechageSwitch,
  playoffSeeds,
  playoffStandings,
  restOrder,
  StandingGroup,
  seedsOfFirstRound,
  StageEntry,
  StageRow,
  stageState,
  StageState,
  StageTournament,
  teamStage,
} from "@/app/_lib/tournamentStages";
import {
  BracketTable,
  GRAND_FINAL,
  REMATCH,
  repechageKolos,
  repechageOffer,
  repechageOn,
  repechagePlaces,
  repechagePlan,
  repechageSwitchOf,
  repechageTableName,
  RepechageTournament,
} from "@/app/_lib/tournamentRepechage";
import {playoffWinnerOf as winnerOfTable} from "@/app/_lib/tournamentStages";

// Švicarac + playoff as the screens show it (phase 2, packages 3 and 4; DECISIONS 169): every Kolo with its name and
// how many drop after it, Glavna and Repasaž with their lines, what each team is in (Prijave's line and its Repasaž
// switch), the teams that dropped without a repasaž, and the final standings. Built from the same facts as the
// services (tournamentStages.ts); framework free so it can be unit tested.

// A team's entry as the snapshot has it
export type StageEntryRow = {teamId: number; name: string; eliminatedKolo: number | null; repechageFrom: number | null};

// A published table as the stages read it (slot: the playoff's place, null for a Swiss table; repechage: a table of
// Playoff s repasažom's Repasaž bracket) absent: its teams that didn't play it (absentOf)
export type StageTableRow = TableResult & {slot: number | null; repechage?: boolean; absent?: number[]};

// The teams of a table that didn't play it: Nedolazak's team that didn't come (it lost by the majority), both of a
// skipped table; none of a table played or still open (DECISIONS 174)
export function absentOf(x: {attendance: string | null; open: boolean; team1Id: number; team2Id: number; team1Wins: number; team2Wins: number}): number[] {
  if (x.attendance === "SKIPPED") return [x.team1Id, x.team2Id];
  if (x.attendance !== "NO_SHOW" || x.open || x.team1Wins === x.team2Wins) return [];
  return [x.team1Wins < x.team2Wins ? x.team1Id : x.team2Id];
}

// The teams as the stages read them: a team that doesn't play now (playing: the teams the next Kolo is made from) left
// after the last Swiss Kolo it has a published table in (0: none)
export function stageEntriesOf(rows: StageEntryRow[], tables: Pick<TableResult, "kolo" | "team1Id" | "team2Id">[], playing: number[], swissKolos: number): StageEntry[] {
  const now = new Set(playing);
  const lastTable = new Map<number, number>();
  for (const r of tables) {
    if (r.kolo < 1 || r.kolo > swissKolos) continue;
    for (const id of [r.team1Id, r.team2Id]) lastTable.set(id, Math.max(lastTable.get(id) ?? 0, r.kolo));
  }
  return rows.map((e) => ({
    teamId: e.teamId,
    name: e.name,
    eliminatedKolo: e.eliminatedKolo,
    repechageFrom: e.repechageFrom,
    outAfter: now.has(e.teamId) ? null : lastTable.get(e.teamId) ?? 0,
  }));
}

export type StageKoloInfo = {
  number: number;
  // "Kolo 5", "1/4 finala", "Finale"; the pill on the computer: 5, 1/4, F
  name: string;
  pill: string;
  playoff: boolean;
  // a Swiss Kolo with a repasaž: how many drop out of Glavna after it (the standings now for a Kolo published, the
  // plan for one to come; null: none drop after it, as after Kolo 1); dropped: the Kolo is played to the end
  // ("ispalo 6"), else "ispada 6"
  drops: number | null;
  dropped: boolean;
  // the last Swiss Kolo with a repasaž: how many stay in Glavna ("u Glavnoj ostaju 4")
  keep: number | null;
  // a playoff round: its tables (made: as many as it has, else the bracket's) and the games of its matches; the last
  // round's match for 3rd place has its own (null: the round has none). byes: the free passes among its tables (a
  // Playoff's first round before the draw: the bracket's places no team takes)
  tables: number | null;
  byes: number;
  bestOf: number | null;
  thirdBestOf: number | null;
  // Playoff s repasažom (DECISIONS 192): the round of Repasaž in the Kolo (its tables made, else when every loser
  // pays, byes its free passes), the main round's name, and Veliko finale or Revanš; null and null for the rest
  repasaz?: {name: string; tables: number; byes: number} | null;
  mainName?: string | null;
  grand?: "grand" | "rematch" | null;
};

export type StageTeamInfo = {
  teamId: number;
  // Glavna; dropped out after Kolo `after`; Repasaž from Kolo `from`; gone (left or excluded) after Kolo `after`;
  // null: not in the tournament's Kolos (yet)
  stage: "glavna" | "dropped" | "repasaz" | "gone" | null;
  after: number | null;
  from: number | null;
  // Prijave's Repasaž switch
  repechage: "off" | "open" | "locked";
  // the playoff's seed (1 the best), null outside it or before it is made
  seed: number | null;
  // dropped or gone: the Kolo it went out after is played to the end, so it is out (while that Kolo is played a team
  // under the line is only dropping by the standings now, and still plays); false for the rest
  final: boolean;
  // Playoff s repasažom: the round it went out in ("1/2 finala", "Repasaž 2", "Veliko finale"); from of a team out
  // of the main bracket whose switch is open: the Kolo until whose publication it may pay
  round?: string | null;
};

// A group of a Playoff's standings; with a repasaž (DECISIONS 192) where it went out (kind) and that round's name, for
// its title (PR8, PR8b)
export type PlaceGroupView = StandingGroup & {kind?: "final" | "main" | "repasaz" | "without"; name?: string; note?: string};

export type StageView = {
  koloCount: number;
  // the Swiss Kolos (Broj kola) and the last Kolo published
  swissKolos: number;
  published: number;
  kolos: StageKoloInfo[];
  // Glavna of the last Swiss Kolo published, in standings order; dropLine: the index of its first row that drops from
  // the standings (the line goes above it; null: none drops), droppingAfter: the Kolo they drop after
  glavna: StageRow[];
  dropLine: number | null;
  droppingAfter: number | null;
  // every team in Repasaž (paid), in standings order; the first playoffLine of them go to the playoff
  repasaz: StageRow[];
  playoffLine: number;
  fromGlavna: number;
  swissOver: boolean;
  teams: StageTeamInfo[];
  // dropped after a Kolo played to the end, not paid, not gone: Ispali, bez repasaža (the later first, then by place)
  unpaid: {teamId: number; after: number; row: StageRow | null}[];
  // the tournament's final standings once the final is played (team ids, 1st first), null before
  finalPlaces: number[] | null;
  // the teams the next Kolo seats when it is a Swiss Kolo or the playoff's first round (its draft must seat just
  // them, or it is stale); null when it can't be made yet or is a later playoff round (its pairs follow the results)
  nextSeats: number[] | null;
  // a Playoff (DECISIONS 181): its standings (playoffStandings), shared places once the final is played; null for
  // Švicarac + playoff. With a repasaž only the final standings (null while it is played).
  places: PlaceGroupView[] | null;
};

const real = (id: number) => !isByeTeam(id);

type RepechageFields = Partial<Pick<RepechageTournament, "repechage_until" | "extra_life" | "repechage_best_of">>;

export function stageView(t: StageTournament & {matches_per_round: number} & RepechageFields, entries: StageEntry[], tables: StageTableRow[], published: number, startTeams: number): StageView {
  const withRepechage: RepechageTournament & {matches_per_round: number} = {...t, repechage_until: t.repechage_until ?? null, extra_life: t.extra_life ?? false, repechage_best_of: t.repechage_best_of ?? []};
  if (repechageOn(withRepechage)) return repechageView(withRepechage, entries, tables, published, startTeams);
  // a Playoff: no Swiss, its bracket drawn at Kolo 1 (its size here the planned one until then), no seeds
  const knockout = t.format === "PLAYOFF";
  const state: StageState = stageState(t, entries, tables, published);
  const count = koloCount(t);
  const size = t.playoff_size ?? 0;
  const keep = t.repechage ? playoffSplit(size).fromA : 0;
  const lastSwiss = state.kolos[state.kolos.length - 1];

  // the drops still to come, by the plan from Glavna's size after the last Swiss Kolo published (before Kolo 1: the
  // teams that will play it)
  const future = new Map<number, number>();
  if (t.repechage) {
    const from = lastSwiss ? lastSwiss.kolo + 1 : 1;
    const size = lastSwiss ? lastSwiss.glavna.length - lastSwiss.drops.length : startTeams;
    const plan = from === 1 ? [0, ...dropPlan(size, t.rounds - 1, keep)] : dropPlan(size, t.rounds - from + 1, keep);
    plan.forEach((d, i) => future.set(from + i, d));
  }

  const played = (kolo: number) => tables.filter((x) => x.kolo === kolo);
  const kolos: StageKoloInfo[] = Array.from({length: count}, (_, i) => {
    const n = i + 1;
    const stage = koloStage(t, n);
    const base = {number: n, name: koloName(t, n), pill: koloPill(t, n)};
    if (stage.kind === "swiss") {
      const k = state.kolos.find((x) => x.kolo === n);
      const drops = !t.repechage ? null : k ? k.drops.length : future.get(n) ?? 0;
      return {
        ...base,
        playoff: false,
        drops: drops === 0 ? null : drops,
        dropped: k?.done ?? false,
        keep: t.repechage && n === t.rounds ? (state.swissOver ? state.fromGlavna : keep) : null,
        tables: null,
        byes: 0,
        bestOf: null,
        thirdBestOf: null,
      };
    }
    const made = played(n).length;
    // a Playoff may play no match for 3rd place (third_place_best_of null)
    const third = stage.last && size >= 4 && (!knockout || t.third_place_best_of != null);
    // a Playoff's first round before the draw: the places of the bracket planned from the teams that play
    const byes = made > 0 ? played(n).filter((x) => !real(x.team1Id) || !real(x.team2Id)).length : knockout && stage.round === 0 ? Math.max(0, size - startTeams) : 0;
    return {
      ...base,
      playoff: true,
      drops: null,
      dropped: false,
      keep: null,
      tables: made > 0 ? made : size / 2 ** (stage.round + 1) + (third ? 1 : 0),
      byes,
      bestOf: stage.bestOf,
      thirdBestOf: third ? t.third_place_best_of ?? 1 : null,
    };
  });

  // the playoff's seeds from its first round's places
  const playoffTables = (kolo: number): PlayedPlayoffTable[] =>
    played(kolo)
      .filter((x) => x.slot != null)
      .map((x) => ({slot: x.slot!, team1: x.team1Id, team2: x.team2Id, team1Wins: x.team1Wins, team2Wins: x.team2Wins, matches: x.matches}));
  const seedMap = size > 0 ? seedsOfFirstRound(playoffTables(t.rounds + 1), size) : new Map<number, number>();

  const byId = new Map(entries.map((e) => [e.teamId, e]));
  // a Kolo is over once played to the end, or once a later one is out
  const koloOver = (k: number) => published > k || !!state.kolos.find((x) => x.kolo === k)?.done;
  const teams: StageTeamInfo[] = entries.map((e) => {
    const s = teamStage(state, e, published);
    // a Playoff's seed is its place in the draw (no seeds by rating, the user, 17.12.): the screens don't show it
    const info = {teamId: e.teamId, repechage: repechageSwitch(s), seed: seedMap.get(e.teamId) ?? null, final: false};
    if (s == null) return {...info, stage: null, after: null, from: null};
    if (s.kind === "gone") return {...info, stage: "gone", after: e.outAfter, from: null, final: e.outAfter == null || koloOver(e.outAfter)};
    if (s.kind === "dropped") return {...info, stage: "dropped", after: s.after, from: null, final: s.final || koloOver(s.after)};
    if (s.kind === "repasaz") return {...info, stage: "repasaz", after: null, from: s.from};
    return {...info, stage: "glavna", after: null, from: null};
  });
  // once the playoff is out no switch is open (setRepechage refuses)
  const playoffOut = published > t.rounds;
  if (playoffOut) for (const x of teams) if (x.repechage === "open") x.repechage = "off";

  // the line: above the first row that drops by the standings (a team gone is among the drops wherever it stands)
  const dropping = new Set(state.dropping);
  const dropLine = t.repechage ? state.glavna.findIndex((r) => dropping.has(r.id) && byId.get(r.id)?.outAfter == null) : -1;

  const place = new Map(state.all.map((r) => [r.id, r]));
  const droppedAfter = new Map(state.kolos.flatMap((k) => k.drops.map((id) => [id, k.kolo] as const)));
  const unpaid = state.unpaid
    .map((id) => ({teamId: id, after: droppedAfter.get(id) ?? 0, row: place.get(id) ?? null}))
    .sort((a, b) => b.after - a.after || (a.row?.place ?? Infinity) - (b.row?.place ?? Infinity));

  // the final standings: the playoff's tables with their winners, the seeds in order, and the rest
  const seeds = Array.from(seedMap.entries())
    .sort((a, b) => a[1] - b[1])
    .map(([id]) => id);
  const allPlayoff = tables
    .filter((x) => x.slot != null && x.kolo > t.rounds)
    .map((x) => {
      const won = x.open ? null : playoffWinnerOf({slot: x.slot!, team1: x.team1Id, team2: x.team2Id, team1Wins: x.team1Wins, team2Wins: x.team2Wins, matches: x.matches});
      return {kolo: x.kolo, slot: x.slot!, team1: real(x.team1Id) ? x.team1Id : null, team2: real(x.team2Id) ? x.team2Id : null, winner: won, absent: x.absent, open: x.open};
    });
  // a Playoff's standings share a place within a round (PO7); Švicarac + playoff's rank by seed
  const gone = new Set(entries.filter((e) => e.outAfter != null).map((e) => e.teamId));
  // Playoff s repasažom (DECISIONS 189): its final standings once settled (repechagePlaces), none while it is played
  const rt: RepechageTournament = {...t, repechage_until: t.repechage_until ?? null, extra_life: t.extra_life ?? false, repechage_best_of: t.repechage_best_of ?? []};
  const bracket: BracketTable[] = tables
    .filter((x) => x.slot != null)
    .map((x) => ({kolo: x.kolo, slot: x.slot!, repechage: !!x.repechage, team1: x.team1Id, team2: x.team2Id, team1Wins: x.team1Wins, team2Wins: x.team2Wins, matches: x.matches, decided: !x.open, absent: x.absent}));
  const paid = new Set(entries.filter((e) => e.repechageFrom != null).map((e) => e.teamId));
  const groups = repechageOn(rt) ? repechagePlaces(rt, bracket, paid, gone) : knockout ? playoffStandings(t, allPlayoff, gone) : null;
  const settled = groups != null && groups.length > 0 && groups.every((g) => g.place != null);
  const places = knockout
    ? settled
      ? groups.flatMap((g) => g.teams)
      : null
    : size > 0 && seeds.length > 0
      ? finalPlaces(t, allPlayoff, seeds, restOrder(state, seeds, entries))
      : null;

  return {
    koloCount: count,
    swissKolos: t.rounds,
    published,
    kolos,
    glavna: state.glavna,
    dropLine: dropLine >= 0 ? dropLine : null,
    droppingAfter: dropLine >= 0 && lastSwiss ? lastSwiss.kolo : null,
    repasaz: state.repasaz,
    playoffLine: state.fromRepasaz,
    fromGlavna: state.fromGlavna,
    swissOver: state.swissOver,
    teams,
    unpaid,
    finalPlaces: places,
    nextSeats: nextSeatsOf(t, state, published, count),
    places: groups,
  };
}

function nextSeatsOf(t: StageTournament, state: StageState, published: number, count: number): number[] | null {
  const next = published + 1;
  if (next < 2 || next > count) return null;
  const k = koloStage(t, next);
  if (k.kind === "swiss") return state.next ? [...state.next.glavna, ...state.next.repasaz] : null;
  return k.round === 0 ? playoffSeeds(t, state) : null;
}

// §11 B3: while the tournament is played, the players' standings leave out the teams out of it without a repasaž
// (dropped, or gone from Glavna) once the Kolo they went out after is over; a team under the line of the Kolo being
// played still plays and stays (DECISIONS 170). Once the final standings are in, every team has its place again (§11 D)
export function hiddenFromPlayers(v: Pick<StageView, "teams" | "finalPlaces">): Set<number> {
  if (v.finalPlaces) return new Set();
  return new Set(v.teams.filter((x) => (x.stage === "dropped" || x.stage === "gone") && x.final).map((x) => x.teamId));
}

// The stage as the players get it (§11 B3): Glavna without those teams (the viewer's own team stays) and the line
// moved with it, so it may close the list ("Ispali nakon Kola 2 · 4 ekipe" with nobody under it), and `teams` without
// them. A dropped team's place in Glavna when it dropped (Ispali iz Glavne, FP3) is counted before they go.
export function stageForPlayers(v: Pick<StageView, "teams" | "finalPlaces" | "glavna" | "dropLine">, own: number | null): Pick<StageView, "glavna" | "dropLine" | "teams"> {
  const hidden = hiddenFromPlayers(v);
  if (own != null) hidden.delete(own);
  const kept = (id: number) => !hidden.has(id);
  return {
    glavna: v.glavna.filter((r) => kept(r.id)),
    dropLine: v.dropLine == null ? null : v.glavna.slice(0, v.dropLine).filter((r) => kept(r.id)).length,
    teams: v.teams.filter((x) => kept(x.teamId)),
  };
}

// A dropped team's place in Glavna when it dropped: its row among the standings the line was drawn on (null when
// they are of a later Kolo, or it didn't drop)
export function droppedPlace(v: Pick<StageView, "glavna" | "droppingAfter" | "teams">, teamId: number): number | null {
  const x = v.teams.find((t) => t.teamId === teamId);
  if (x?.stage !== "dropped" || x.after !== v.droppingAfter) return null;
  const i = v.glavna.findIndex((r) => r.id === teamId);
  return i >= 0 ? i + 1 : null;
}

// ---------- Playoff s repasažom (DECISIONS 192; canvas Format turnira PR2–PR8) ----------

const bracketOf = (tables: StageTableRow[]): BracketTable[] =>
  tables
    .filter((x) => x.slot != null)
    .map((x) => ({kolo: x.kolo, slot: x.slot!, repechage: !!x.repechage, team1: x.team1Id, team2: x.team2Id, team1Wins: x.team1Wins, team2Wins: x.team2Wins, matches: x.matches, decided: !x.open, absent: x.absent}));

// A Playoff s repasažom as the screens show it: every Kolo with its main round and its round of Repasaž (the tables
// made, else as when every loser pays), each team where it is (the main bracket, out of it with or without the
// switch open and until when, in Repasaž from a Kolo, out of Repasaž, gone), and the final standings once settled.
// Its Kolos' pills are their numbers (the user, 19.12.: Kostur, Kolo 1, Kolo 2 …).
function repechageView(t: RepechageTournament & {matches_per_round: number}, entries: StageEntry[], tables: StageTableRow[], published: number, startTeams: number): StageView {
  const kolosPlan = repechageKolos(t);
  const plan = repechagePlan(t, Math.max(startTeams, 4));
  const bracket = bracketOf(tables);
  const made = (kolo: number, repechage: boolean) => bracket.filter((x) => x.kolo === kolo && x.repechage === repechage);
  const passes = (xs: BracketTable[]) => xs.filter((x) => isByeTeam(x.team1) || isByeTeam(x.team2)).length;
  const kolos: StageKoloInfo[] = kolosPlan.map((k) => {
    const planned = plan?.kolos.find((p) => p.kolo === k.kolo);
    const main = made(k.kolo, false);
    const lb = made(k.kolo, true);
    const mainTables = main.length > 0 ? main.length : k.grand ? 1 : planned?.main ? planned.main.tables + planned.main.byes : 0;
    const mainByes = main.length > 0 ? passes(main) : planned?.main?.byes ?? 0;
    return {
      number: k.kolo,
      name: k.name,
      pill: String(k.kolo),
      playoff: true,
      drops: null,
      dropped: false,
      keep: null,
      tables: mainTables,
      byes: mainByes,
      bestOf: k.bestOf,
      thirdBestOf: null,
      repasaz: k.repasaz ? {name: k.repasaz.name, tables: lb.length > 0 ? lb.length : planned?.repasaz ? planned.repasaz.tables + planned.repasaz.byes : 0, byes: lb.length > 0 ? passes(lb) : planned?.repasaz?.byes ?? 0} : null,
      mainName: k.main?.name ?? null,
      grand: k.grand,
    };
  });

  const out = new Set(entries.filter((e) => e.outAfter != null).map((e) => e.teamId));
  const paid = new Set(entries.filter((e) => e.repechageFrom != null).map((e) => e.teamId));
  const lostAt = (id: number, repechage: boolean) =>
    bracket.find((x) => x.repechage === repechage && x.decided && [x.team1, x.team2].includes(id) && winnerOfTable(x) != null && winnerOfTable(x) !== id) ??
    // a skipped table (both teams out): out in that round too
    bracket.find((x) => x.repechage === repechage && x.decided && winnerOfTable(x) == null && [x.team1, x.team2].includes(id));
  const nameOf = (x: BracketTable) => repechageTableName(t, x.kolo, x.repechage) ?? `Kolo ${x.kolo}`;
  const teams: StageTeamInfo[] = entries.map((e) => {
    const base = {teamId: e.teamId, seed: null, final: false, round: null as string | null};
    const seen = published > 0 && bracket.some((x) => x.team1 === e.teamId || x.team2 === e.teamId);
    if (!seen) return {...base, stage: null, after: null, from: null, repechage: "off" as const};
    const offer = repechageOffer(t, bracket, e.teamId, out);
    const isPaid = paid.has(e.teamId);
    const lbLoss = lostAt(e.teamId, true);
    if (lbLoss) return {...base, stage: "dropped", after: lbLoss.kolo, from: e.repechageFrom, repechage: "locked", final: true, round: nameOf(lbLoss)};
    const mainLoss = lostAt(e.teamId, false);
    if (e.outAfter != null) return {...base, stage: "gone", after: e.outAfter, from: null, repechage: isPaid ? "locked" : "off", final: true, round: mainLoss ? nameOf(mainLoss) : null};
    if (isPaid) return {...base, stage: "repasaz", after: null, from: e.repechageFrom, repechage: repechageSwitchOf(offer, true, published)};
    if (mainLoss) {
      const repechage = repechageSwitchOf(offer, false, published);
      return {...base, stage: "dropped", after: mainLoss.kolo, from: repechage === "open" ? offer!.kolo : null, repechage, final: true, round: nameOf(mainLoss)};
    }
    return {...base, stage: "glavna", after: null, from: null, repechage: "off"};
  });

  const groups = repechagePlaces(t, bracket, paid, out);
  const grandKolo = kolosPlan.find((k) => k.grand === "grand")?.kolo ?? Infinity;
  const groupName = (g: NonNullable<typeof groups>[number]) => {
    if (g.kind === "final") return g.kolo === grandKolo ? GRAND_FINAL : g.kolo === grandKolo + 1 ? REMATCH : "Finale";
    if (g.kind === "without") return "Bez repasaža";
    return repechageTableName(t, g.kolo, g.kind === "repasaz") ?? `Kolo ${g.kolo}`;
  };
  // a row's note: the round it went out in (without a repasaž too, under the title Bez repasaža)
  const noteOf = (g: NonNullable<typeof groups>[number]) => (g.kind === "without" ? (repechageTableName(t, g.kolo, false) ?? "") : groupName(g));
  const places: PlaceGroupView[] | null = groups ? groups.map((g) => ({place: g.place, teams: g.teams, kolo: g.kolo, kind: g.kind, name: groupName(g), note: noteOf(g)})) : null;
  return {
    koloCount: kolosPlan.length,
    swissKolos: 0,
    published,
    kolos,
    glavna: [],
    dropLine: null,
    droppingAfter: null,
    repasaz: [],
    playoffLine: 0,
    fromGlavna: 0,
    swissOver: true,
    teams,
    unpaid: [],
    finalPlaces: places ? places.flatMap((g) => g.teams) : null,
    nextSeats: null,
    places,
  };
}
