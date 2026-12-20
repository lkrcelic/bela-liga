import {isByeTeam} from "@/app/_lib/bye";
import {bestOfForSize, bracketSize, playoffRounds} from "@/app/_lib/tournamentFormat";
import {nextPlayoffTables, PlaceGroup, PlannedTable, PlayedPlayoffTable, playoffPlaces, playoffWinnerOf, StageTournament} from "@/app/_lib/tournamentStages";

// Playoff s repasažom (FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md §8, DECISIONS 186; the rules in FORMAT_PLAYOFF_PLAN.md
// B–D and §13): a double elimination, a main bracket and a Repasaž bracket played in the same Kolos.
// - R is the main bracket's rounds (bracket 16: 4), cut the last of them (0 the first) whose losers may buy a repasaž,
//   from Repasaž do (repechage_until, counted from the final): bracket 16 with Repasaž do 1/2 has cut 2. A bracket
//   without that round (Repasaž do 1/8, bracket 8) has no repasaž at all, so cut −1 (the user, 19.12.).
// - The main bracket's round w is played in Kolo w + 1. Repasaž has cut + R − 1 rounds, its round j in Kolo j + 1:
//   the first round's losers play Repasaž 1 among themselves, the losers of round w (1 ≤ w ≤ cut) come into Repasaž 2w
//   against the teams already in it, crossed, and after the last of them Repasaž halves to one team, whose last round
//   is Finale repasaža. Its winner plays the main bracket's winner in Veliko finale (Kolo cut + R + 1); with Ekstra
//   život a main winner who lost it and paid plays Revanš (Kolo cut + R + 2).
// - Crossing: a team coming into Repasaž meets the team in the place next to its own (1↔2, 3↔4 …), which over every
//   bracket from 4 to 256 keeps it from meeting a team it may have played already (FORMAT_PLAYOFF_PLAN.md 18).
// - Only teams that paid (Platili repasaž) play in Repasaž. With fewer of them every team that can plays, and a team
//   left alone has a free pass, the team that went out of the main bracket latest first (answer 17; PR3).
// - A Kolo with a main round plays its games, both brackets; the Kolos of Repasaž alone, Finale repasaža, Veliko finale
//   and Revanš play their own (repechage_best_of), but Finale repasaža in a Kolo with a main round plays that Kolo's.
// Framework free so it can be unit tested; the services and screens read Playoff s repasažom through it.

export type RepechageTournament = StageTournament & {repechage_until: number | null; extra_life: boolean; repechage_best_of: number[]};

export const MAIN_FINAL = "Finale glavnog";
export const REPECHAGE_FINAL = "Finale repasaža";
export const GRAND_FINAL = "Veliko finale";
export const REMATCH = "Revanš";
export const repechageRoundName = (round: number) => `Repasaž ${round}`;

const roundsOf = (size: number) => Math.round(Math.log2(size));

// ---------- the Kolos ----------

// The last main round (0 the first) whose losers may buy a repasaž; −1 when the bracket has no such round
export function repechageCut(size: number, until: number): number {
  return Math.max(-1, roundsOf(size) - 1 - until);
}

// A tournament's cut once its bracket is drawn: null for a tournament without a repasaž or not drawn yet
export function repechageCutOf(t: Pick<RepechageTournament, "format" | "repechage" | "playoff_size" | "repechage_until">): number | null {
  if (t.format !== "PLAYOFF" || !t.repechage || t.playoff_size == null || t.repechage_until == null) return null;
  return repechageCut(t.playoff_size, t.repechage_until);
}

// Whether the tournament plays a repasaž: a drawn Playoff s repasažom whose bracket has the round of Repasaž do
export const repechageOn = (t: Pick<RepechageTournament, "format" | "repechage" | "playoff_size" | "repechage_until">) => (repechageCutOf(t) ?? -1) >= 0;

// A round of Repasaž: round from 1; entry: the main round whose losers come into it; places: its tables when every
// loser pays (bracket 16, cut 2: 4, 4, 2, 2, 1)
export type RepechageRound = {round: number; kolo: number; name: string; final: boolean; entry: number | null; places: number};

export function repechageRounds(size: number, cut: number): RepechageRound[] {
  if (cut < 0) return [];
  const count = cut + roundsOf(size) - 1;
  const out: RepechageRound[] = [];
  let places = 0;
  for (let j = 1; j <= count; j++) {
    const entry = j === 1 ? 0 : j % 2 === 0 && j / 2 <= cut ? j / 2 : null;
    places = j === 1 ? size / 4 : entry != null ? size / 2 ** (entry + 1) : places / 2;
    out.push({round: j, kolo: j + 1, name: j === count ? REPECHAGE_FINAL : repechageRoundName(j), final: j === count, entry, places});
  }
  return out;
}

// The Kolo in which the losers of main round w start in Repasaž, and until whose publication they may pay
export const repechageEntryKolo = (w: number) => (w === 0 ? 2 : 2 * w + 1);

export type RepechageKolo = {
  kolo: number;
  // "1/4 finala · Repasaž 1", "Repasaž 4", "Veliko finale"
  name: string;
  main: {round: number; name: string; places: number} | null;
  repasaz: RepechageRound | null;
  grand: "grand" | "rematch" | null;
  bestOf: number;
};

type KoloSettings = {size: number; cut: number; extraLife: boolean; playoffBestOf: number[]; repechageBestOf: number[]};

function kolosOf(s: KoloSettings): RepechageKolo[] {
  if (s.cut < 0) return [];
  const R = roundsOf(s.size);
  const mainNames = playoffRounds(s.size).map((name, w) => (w === R - 1 ? MAIN_FINAL : name));
  const mainBestOf = bestOfForSize(s.playoffBestOf, s.size);
  const rounds = repechageRounds(s.size, s.cut);
  const grandKolo = s.cut + R + 1;
  const last = grandKolo + (s.extraLife ? 1 : 0);
  const out: RepechageKolo[] = [];
  for (let kolo = 1; kolo <= last; kolo++) {
    const w = kolo - 1;
    const main = w < R ? {round: w, name: mainNames[w], places: s.size / 2 ** (w + 1)} : null;
    const repasaz = rounds.find((r) => r.kolo === kolo) ?? null;
    const grand = kolo === grandKolo ? "grand" : kolo === grandKolo + 1 ? "rematch" : null;
    const own = (i: number) => s.repechageBestOf[i] ?? 1;
    const bestOf = main ? mainBestOf[w] ?? 1 : grand === "grand" ? own(2) : grand === "rematch" ? own(3) : repasaz?.final ? own(1) : own(0);
    const name = grand === "grand" ? GRAND_FINAL : grand === "rematch" ? REMATCH : [main?.name, repasaz?.name].filter(Boolean).join(" · ");
    out.push({kolo, name, main, repasaz, grand, bestOf});
  }
  return out;
}

// Every Kolo of a drawn Playoff s repasažom, with Revanš last when it plays Ekstra život; [] without a repasaž
export function repechageKolos(t: RepechageTournament): RepechageKolo[] {
  const cut = repechageCutOf(t);
  if (cut == null || cut < 0) return [];
  return kolosOf({size: t.playoff_size!, cut, extraLife: t.extra_life, playoffBestOf: t.playoff_best_of, repechageBestOf: t.repechage_best_of});
}

// A table's name: its main round's, its Repasaž round's, Veliko finale or Revanš
export function repechageTableName(t: RepechageTournament, kolo: number, repechage: boolean): string | null {
  const k = repechageKolos(t).find((x) => x.kolo === kolo);
  if (!k) return null;
  if (k.grand) return k.name;
  return (repechage ? k.repasaz?.name : k.main?.name) ?? null;
}

// ---------- before the draw: the Kolos for a number of teams ----------

// Playoff s repasažom for a number of teams, every loser buying a repasaž (Vremenska simulacija, Pogledaj kostur: the
// longest tournament; the user, 19.12.): the bracket and its free passes, and each Kolo's tables of each bracket.
// Repasaž 1 has the first round's losers, fewer when the bracket has free passes (13 teams: 5 losers, 2 tables and a
// free pass). null below 4 teams or when the bracket has no round of Repasaž do (no repasaž: the form says so).
export type RepechagePlanKolo = {
  kolo: number;
  name: string;
  bestOf: number;
  main: {name: string; tables: number; byes: number} | null;
  repasaz: {name: string; tables: number; byes: number} | null;
  grand: "grand" | "rematch" | null;
};

export function repechagePlan(
  t: Pick<RepechageTournament, "playoff_best_of" | "repechage_until" | "extra_life" | "repechage_best_of">,
  teams: number
): {size: number; byes: number; kolos: RepechagePlanKolo[]} | null {
  const size = bracketSize(teams);
  if (size == null || t.repechage_until == null) return null;
  const cut = repechageCut(size, t.repechage_until);
  if (cut < 0) return null;
  const byes = size - teams;
  let alive = 0;
  const kolos = kolosOf({size, cut, extraLife: t.extra_life, playoffBestOf: t.playoff_best_of, repechageBestOf: t.repechage_best_of}).map((k) => {
    let repasaz: RepechagePlanKolo["repasaz"] = null;
    if (k.repasaz) {
      const w = k.repasaz.entry;
      const coming = w == null ? 0 : w === 0 ? size / 2 - byes : size / 2 ** (w + 1);
      const playing = alive + coming;
      repasaz = {name: k.repasaz.name, tables: Math.floor(playing / 2), byes: playing % 2};
      alive = Math.ceil(playing / 2);
    }
    const main = k.main ? {name: k.main.name, tables: k.main.round === 0 ? k.main.places - byes : k.main.places, byes: k.main.round === 0 ? byes : 0} : null;
    return {kolo: k.kolo, name: k.name, bestOf: k.bestOf, main, repasaz, grand: k.grand};
  });
  return {size, byes, kolos};
}

// ---------- while it is played: the next Kolo's tables ----------

// A table of either bracket, Veliko finale or Revanš as the next Kolo reads it: decided once a team has the majority, a
// free pass at once, and a table skipped (both teams out) without a winner. absent: its teams that didn't play it.
export type BracketTable = PlayedPlayoffTable & {kolo: number; repechage: boolean; decided: boolean; absent?: number[]};

// A table of the next Kolo: repechage for a table of Repasaž (Veliko finale and Revanš are not)
export type PlannedBracketTable = PlannedTable & {repechage: boolean};

const realOf = (x: Pick<PlayedPlayoffTable, "team1" | "team2">) => [x.team1, x.team2].filter((id) => !isByeTeam(id));
const loserOf = (x: PlayedPlayoffTable): number | null => {
  const winner = playoffWinnerOf(x);
  return winner == null ? null : realOf(x).find((id) => id !== winner) ?? null;
};
export const metKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

// A team in a round of Repasaž: key its place for the order (a team coming in: its place across; a team already in:
// its table's place in the round before); out the main round it lost
export type RepechageSeat = {id: number; key: number; out: number; entrant: boolean};

// The tables of a round of Repasaž (DECISIONS 186): every team plays that can; with an odd number the team that went
// out of the main bracket latest has a free pass (the top one of them). The teams coming in meet the teams already in,
// in order, then the rest among themselves; a team coming in that would meet a team it has played swaps with the
// nearest team coming in that doesn't. When every loser pays this is the bracket itself, crossed.
export function repechagePairs(staying: RepechageSeat[], coming: RepechageSeat[], met: ReadonlySet<string>): {pairs: [number, number][]; pass: number | null} {
  const all = [...coming, ...staying];
  let pass: number | null = null;
  if (all.length % 2 === 1) {
    pass = [...all].sort((a, b) => b.out - a.out || Number(b.entrant) - Number(a.entrant) || a.key - b.key)[0].id;
  }
  const byKey = (a: RepechageSeat, b: RepechageSeat) => a.key - b.key;
  const E = coming.filter((s) => s.id !== pass).sort(byKey);
  const L = staying.filter((s) => s.id !== pass).sort(byKey);
  const n = Math.min(E.length, L.length);
  const pairs: [number, number][] = [];
  for (let i = 0; i < n; i++) pairs.push([L[i].id, E[i].id]);
  const rest = E.length > n ? E.slice(n) : L.slice(n);
  for (let i = 0; i + 1 < rest.length; i += 2) pairs.push([rest[i].id, rest[i + 1].id]);
  // a team coming in (the second of a pair of either kind with one) doesn't meet a team it has played, if a swap helps
  const coming2 = new Set(coming.map((s) => s.id));
  const hasMet = (a: number, b: number) => met.has(metKey(a, b));
  for (let i = 0; i < pairs.length; i++) {
    const [a, b] = pairs[i];
    if (!coming2.has(b) || !hasMet(a, b)) continue;
    const others = pairs.map((_, k) => k).filter((k) => k !== i && coming2.has(pairs[k][1])).sort((x, y) => Math.abs(x - i) - Math.abs(y - i));
    const k = others.find((k) => !hasMet(a, pairs[k][1]) && !hasMet(pairs[k][0], b));
    if (k != null) [pairs[i][1], pairs[k][1]] = [pairs[k][1], pairs[i][1]];
  }
  return {pairs, pass};
}

// The place a loser of main round w's table slot comes into Repasaž across from (DECISIONS 186): the first round's
// losers meet the loser of the table next to theirs, later ones the team of the place next to their own
const crossedPlace = (w: number, slot: number, places: number) => (w === 0 || places < 2 ? slot : slot % 2 === 1 ? slot + 1 : slot - 1);

// The next Kolo's tables (kolo ≥ 2), both brackets, Veliko finale or Revanš: the main round from the round before
// (nextPlayoffTables), the round of Repasaž from its round before and the losers who paid (paid) of the main round
// that comes into it; Veliko finale from the main final and Finale repasaža (none without a winner of Repasaž: then the
// tournament is over); Revanš when the main winner lost Veliko finale and paid for Ekstra život (a free pass if the
// Repasaž's winner left the tournament since). null while a table it
// needs isn't decided, and for a Kolo it doesn't make (Kolo 1 is the draw, firstPlayoffTables) or the tournament
// doesn't have. out: the teams out of the tournament (a no-show, Odlazimo, Isključi), not seated.
export function nextBracketTables(
  t: RepechageTournament,
  kolo: number,
  tables: BracketTable[],
  seeds: Map<number, number>,
  paid: ReadonlySet<number>,
  bye: number,
  out: ReadonlySet<number> = new Set()
): PlannedBracketTable[] | null {
  const kolos = repechageKolos(t);
  const k = kolos.find((x) => x.kolo === kolo);
  if (!k || kolo < 2) return null;
  const R = roundsOf(t.playoff_size!);
  const on = (id: number | null) => id != null && !out.has(id);
  const planned: PlannedBracketTable[] = [];

  if (k.main) {
    const before = tables.filter((x) => x.kolo === kolo - 1 && !x.repechage);
    const main = nextPlayoffTables(t, kolo, before, seeds, bye, out);
    if (main == null) return null;
    planned.push(...main.map((x) => ({...x, repechage: false})));
  }

  if (k.repasaz) {
    const round = k.repasaz;
    const mainTables = tables.filter((x) => !x.repechage && x.kolo <= R);
    const lostIn = new Map<number, number>();
    for (const x of mainTables) {
      const loser = loserOf(x);
      if (loser != null) lostIn.set(loser, x.kolo - 1);
    }
    const staying: RepechageSeat[] = [];
    if (round.round > 1) {
      const before = tables.filter((x) => x.kolo === kolo - 1 && x.repechage);
      if (before.some((x) => !x.decided)) return null;
      for (const x of before) {
        const winner = playoffWinnerOf(x);
        if (on(winner)) staying.push({id: winner!, key: x.slot, out: lostIn.get(winner!) ?? -1, entrant: false});
      }
    }
    const coming: RepechageSeat[] = [];
    if (round.entry != null) {
      const w = round.entry;
      const from = mainTables.filter((x) => x.kolo === w + 1);
      if (from.some((x) => !x.decided)) return null;
      for (const x of from) {
        const loser = loserOf(x);
        if (loser == null || !on(loser) || !paid.has(loser) || (x.absent ?? []).includes(loser)) continue;
        coming.push({id: loser, key: crossedPlace(w, x.slot, round.places), out: w, entrant: true});
      }
    }
    const met = new Set(tables.flatMap((x) => (realOf(x).length === 2 ? [metKey(x.team1, x.team2)] : [])));
    const {pairs, pass} = repechagePairs(staying, coming, met);
    // the tables in their places' order, each at the place of its team already in Repasaž (or its first team's)
    const keyOf = new Map([...staying, ...coming].map((s) => [s.id, s.key]));
    const rows: {team1: number; team2: number; key: number}[] = pairs.map(([a, b]) => ({team1: a, team2: b, key: keyOf.get(a)!}));
    if (pass != null) rows.push({team1: pass, team2: bye, key: keyOf.get(pass)!});
    rows.sort((a, b) => a.key - b.key);
    planned.push(...rows.map((r, i) => ({team1: r.team1, team2: r.team2, slot: i + 1, matches: k.bestOf, majority: true, repechage: true})));
  }

  if (k.grand) {
    const grandKolo = kolos.find((x) => x.grand === "grand")!.kolo;
    const final = tables.find((x) => x.kolo === R && !x.repechage && x.slot === 1);
    const lastRepasaz = tables.filter((x) => x.kolo === grandKolo - 1 && x.repechage);
    if (!final?.decided || lastRepasaz.some((x) => !x.decided)) return null;
    const mainWinner = playoffWinnerOf(final);
    const repasazWinner = lastRepasaz.map(playoffWinnerOf).find((id) => id != null) ?? null;
    if (k.grand === "grand") {
      if (repasazWinner == null) return planned;
      const sides = [mainWinner, repasazWinner].filter(on) as number[];
      if (sides.length > 0) planned.push({team1: sides[0], team2: sides[1] ?? bye, slot: 1, matches: k.bestOf, majority: true, repechage: false});
    } else {
      const grand = tables.find((x) => x.kolo === grandKolo && !x.repechage);
      if (!grand) return planned;
      if (!grand.decided) return null;
      const lost = mainWinner != null && playoffWinnerOf(grand) !== mainWinner && realOf(grand).includes(mainWinner);
      // the Repasaž's winner out of the tournament since: a free pass, as any next round; a main winner out since has
      // no Revanš, its own (DECISIONS 174, 186)
      if (lost && paid.has(mainWinner!) && on(mainWinner)) {
        planned.push({team1: mainWinner!, team2: on(repasazWinner) ? repasazWinner! : bye, slot: 1, matches: k.bestOf, majority: true, repechage: false});
      }
    }
  }
  return planned;
}

// ---------- who may buy a repasaž, and until when ----------

// The repasaž a team may buy (DECISIONS 186): kolo the Kolo it plays in Repasaž from, and until whose publication it
// pays; extraLife for Ekstra život, the main winner who lost Veliko finale (Revanš). A loser of the main bracket up to
// Repasaž do, who played its table (a no-show or a team that left is out without a repasaž); a team buys once, and
// losing in Repasaž is the end. null for any other team, and for every team without a repasaž (FORMAT_PLAYOFF_PLAN.md
// 11–15, §13).
export type RepechageOffer = {kolo: number; extraLife: boolean};

export function repechageOffer(t: RepechageTournament, tables: BracketTable[], teamId: number, out: ReadonlySet<number> = new Set()): RepechageOffer | null {
  const cut = repechageCutOf(t);
  if (cut == null || cut < 0 || out.has(teamId)) return null;
  const R = roundsOf(t.playoff_size!);
  const lost = tables.find((x) => !x.repechage && x.kolo <= R && x.decided && loserOf(x) === teamId);
  if (lost) {
    const w = lost.kolo - 1;
    if (w > cut || (lost.absent ?? []).includes(teamId)) return null;
    return {kolo: repechageEntryKolo(w), extraLife: false};
  }
  if (!t.extra_life) return null;
  const grandKolo = cut + R + 1;
  const final = tables.find((x) => x.kolo === R && !x.repechage && x.slot === 1);
  const grand = tables.find((x) => x.kolo === grandKolo && !x.repechage);
  if (!final?.decided || !grand?.decided || playoffWinnerOf(final) !== teamId) return null;
  if (!realOf(grand).includes(teamId) || playoffWinnerOf(grand) === teamId || (grand.absent ?? []).includes(teamId)) return null;
  return {kolo: grandKolo + 1, extraLife: true};
}

// The switch Repasaž under a team's name in Prijave (PR5): open while its Kolo in Repasaž isn't published, locked on
// once it is, off for a team that can't buy one (or didn't before the deadline)
export function repechageSwitchOf(offer: RepechageOffer | null, paid: boolean, published: number): "off" | "open" | "locked" {
  if (offer && published < offer.kolo) return "open";
  return paid ? "locked" : "off";
}

// ---------- the final standings ----------

// A group of the final standings: kind says where it went out (final: Veliko finale and Revanš, or the main final
// without them; main: the main bracket after Repasaž do, and the main final's loser without a repasaž; repasaz: a
// round of Repasaž, round from 1; without: the main bracket up to Repasaž do, without a repasaž)
export type RepechagePlaceGroup = PlaceGroup & {kind: "final" | "main" | "repasaz" | "without"; round: number};

// Playoff s repasažom's final standings (answer 20, PR8, PR8b; the user, 19.12.): 1st and 2nd from Veliko finale, or
// Revanš; without Veliko finale (nobody paid, or nobody won Repasaž) from the main final. Then the main bracket's
// losers after Repasaž do, who couldn't buy one, the later round first (Repasaž do 1/2: the main final's loser 3rd);
// the main final's loser is 3rd also when it could buy one and didn't (Repasaž do finala; the user, 20.12.: "Pa on je
// treći a ne iza svih"). Then by the round of Repasaž a team went out in, the later first; last the teams out of the
// main bracket without a repasaž, the later round first. Within a group the place is shared, and a team that didn't play its table comes after
// those who did (DECISIONS 174). null until the tournament is over: Veliko finale (and Revanš, if made or paid for:
// DECISIONS 198) played, or the main final played and nobody left in Repasaž or still to come into it (paid). gone:
// teams out of the tournament (they no longer count as still in Repasaž). A tournament without a repasaž:
// playoffPlaces.
export function repechagePlaces(
  t: RepechageTournament,
  tables: BracketTable[],
  paid: ReadonlySet<number>,
  gone: ReadonlySet<number> = new Set()
): RepechagePlaceGroup[] | null {
  const cut = repechageCutOf(t);
  if (cut == null || cut < 0) {
    const plain = playoffPlaces(t, tables.map((x) => ({kolo: x.kolo, slot: x.slot, team1: x.team1, team2: x.team2, winner: playoffWinnerOf(x), absent: x.absent})));
    const last = playoffRounds(t.playoff_size ?? 4).length;
    return plain && plain.map((g): RepechagePlaceGroup => ({...g, kind: g.kolo === last ? "final" : "main", round: g.kolo - 1}));
  }
  const R = roundsOf(t.playoff_size!);
  const grandKolo = cut + R + 1;
  const main = tables.filter((x) => !x.repechage && x.kolo <= R);
  const repasaz = tables.filter((x) => x.repechage);
  const final = main.find((x) => x.kolo === R && x.slot === 1);
  const grand = tables.find((x) => x.kolo === grandKolo && !x.repechage);
  const rematch = tables.find((x) => x.kolo === grandKolo + 1 && !x.repechage);
  if (!final?.decided || (grand && !grand.decided) || (rematch && !rematch.decided)) return null;
  // Revanš paid for and not out yet (its Kolo a draft): the tournament goes on, as with a team paid into Repasaž; the
  // main winner never lost before Veliko finale, so its repasaž is Revanš's (DECISIONS 198)
  const mainWinner = playoffWinnerOf(final);
  if (grand && !rematch && t.extra_life && mainWinner != null && playoffWinnerOf(grand) !== mainWinner && paid.has(mainWinner) && !gone.has(mainWinner)) return null;

  const absent = new Set(tables.flatMap((x) => x.absent ?? []));
  const lostIn = new Map<number, number>();
  for (const x of main) {
    for (const id of realOf(x)) if (x.decided && playoffWinnerOf(x) !== id) lostIn.set(id, x.kolo - 1);
  }
  const outOfRepasaz = new Map<number, number>();
  const lastRepasaz = new Map<number, number>();
  for (const x of repasaz) {
    for (const id of realOf(x)) {
      lastRepasaz.set(id, Math.max(lastRepasaz.get(id) ?? 0, x.kolo - 1));
      if (x.decided && playoffWinnerOf(x) !== id) outOfRepasaz.set(id, x.kolo - 1);
    }
  }
  if (!grand) {
    // still in Repasaž: paid losers up to Repasaž do, not out of it, not out of the tournament
    const still = Array.from(paid).some((id) => {
      const w = lostIn.get(id);
      return w != null && w <= cut && !outOfRepasaz.has(id) && !gone.has(id) && !absent.has(id);
    });
    if (still) return null;
  }

  const groups: Omit<RepechagePlaceGroup, "place">[] = [];
  const placed = new Set<number>();
  const push = (teams: number[], g: Omit<RepechagePlaceGroup, "place" | "teams">) => {
    const fresh = Array.from(new Set(teams)).filter((id) => !placed.has(id));
    for (const part of [fresh.filter((id) => !absent.has(id)), fresh.filter((id) => absent.has(id))]) {
      if (part.length === 0) continue;
      for (const id of part) placed.add(id);
      groups.push({...g, teams: part});
    }
  };
  const contenders = (x: BracketTable, others: (number | null)[]) => {
    const winner = playoffWinnerOf(x);
    return {winner, rest: [...realOf(x), ...others].filter((id): id is number => id != null && id !== winner)};
  };
  if (grand) {
    const decider = rematch ?? grand;
    const repasazWinner = realOf(grand).find((id) => id !== mainWinner) ?? null;
    const {winner, rest} = contenders(decider, [mainWinner, repasazWinner]);
    if (winner != null) push([winner], {kind: "final", kolo: decider.kolo, round: 0});
    push(rest, {kind: "final", kolo: decider.kolo, round: 0});
  } else {
    // the main final: its winner, then the other finalist, seated at it or not (DECISIONS 174)
    const finalists = main.filter((x) => x.kolo === R - 1).map(playoffWinnerOf);
    const {winner, rest} = contenders(final, finalists);
    if (winner != null) push([winner], {kind: "final", kolo: R, round: R - 1});
    push(rest, {kind: "final", kolo: R, round: R - 1});
  }
  const lostMain = (w: number) => Array.from(lostIn.keys()).filter((id) => lostIn.get(id) === w);
  // (the main final's loser in Repasaž is placed by it)
  for (let w = R - 1; w > Math.min(cut, R - 2); w--) push(lostMain(w).filter((id) => !lastRepasaz.has(id)), {kind: "main", kolo: w + 1, round: w});
  const rounds = repechageRounds(t.playoff_size!, cut);
  for (let j = rounds.length; j >= 1; j--) {
    const left = Array.from(lastRepasaz.keys()).filter((id) => (outOfRepasaz.get(id) ?? lastRepasaz.get(id)) === j);
    push(left, {kind: "repasaz", kolo: j + 1, round: j});
  }
  for (let w = Math.min(cut, R - 1); w >= 0; w--) push(lostMain(w), {kind: "without", kolo: w + 1, round: w});
  let place = 1;
  return groups.map((g) => {
    const out = {...g, place};
    place += g.teams.length;
    return out;
  });
}
