// A Playoff's Vremenska simulacija and Pogledaj kostur in Novi turnir and Podaci (canvas Format turnira PO1, PO1b;
// DECISIONS 181): for a number of teams the admin types (from the sign-ups, 16 while there are none; never stored) the
// bracket, its Kolos with their tables, free passes and games, how long it runs, and the bracket before the draw.
// Framework free so it can be unit tested.
import {
  BREAK_MINUTES,
  bestOfLabel,
  bracketSize,
  durationEstimate,
  durationLabel,
  endClock,
  FormatSettings,
  PLAYOFF_MIN_TEAMS,
  PLAYOFF_SIMULATION_TEAMS,
  REPECHAGE_UNTIL_ROUNDS,
  roundGames,
  type Estimate,
} from "@/app/_lib/tournamentFormat";
import {repechageCut, repechagePlan} from "@/app/_lib/tournamentRepechage";
import type {TournamentStageKolo} from "@/app/_interfaces/tournament";
import {bracketPlan, firstPlayoffPairs, majority} from "@/app/_lib/tournamentStages";
import {count, NOUN} from "@/app/_lib/ui/text";
import {NIGHT_ENDS_AT_HOUR} from "@/app/_lib/dates";

// The simulation's number of teams to start from: the teams signed up (at least 4, the smallest bracket), 16 without any
export const simulationTeams = (signedUp: number) => (signedUp > 0 ? Math.max(PLAYOFF_MIN_TEAMS, signedUp) : PLAYOFF_SIMULATION_TEAMS);

// the most teams the simulation takes (a bracket of 512)
export const SIMULATION_TEAMS_MAX = 500;

type Settings = Pick<FormatSettings, "playoff_best_of" | "third_place_best_of">;

export type SimulationRow = {kolo: string; name: string; tables: string; games: string};

export type Simulation = {
  // "Kostur 16, 3 slobodna prolaza · 4 kola"
  headline: string;
  rows: SimulationRow[];
  // "≈ 6 h 35 min", its range when the matches may be shorter or longer
  total: string;
  range: string | null;
  // "Početak 18:00, kraj oko 0:30" (null without Početak) and the night's end
  end: string | null;
  latest: string;
};

// a match's games, short beside another's: "1 partija", "do 3"
const shortGames = (n: number) => (n <= 1 ? count(1, NOUN.partija) : `do ${majority(n)}`);

export function playoffSimulation(s: Settings & {game_minutes: number}, teams: number, start: string | null): Simulation | null {
  const plan = bracketPlan(s, teams);
  if (!plan) return null;
  const rows = plan.kolos.map((k): SimulationRow => {
    const third = k.thirdPlace;
    const tables = k.tables + (third != null ? 1 : 0);
    return {
      kolo: `Kolo ${k.kolo}`,
      name: third != null ? `${k.name} · Za 3. mjesto` : k.name,
      tables: [count(tables, NOUN.stol), k.byes > 0 ? count(k.byes, NOUN.prolaz) : null].filter(Boolean).join(" · "),
      games: third != null ? `${shortGames(k.bestOf)} · ${shortGames(third)}` : bestOfLabel(k.bestOf),
    };
  });
  const e = durationEstimate({format: "PLAYOFF", playoff_size: null, repechage: false, repechage_fee: 0, ...s, rounds: 0, matches_per_round: 1, teams});
  const t = e.total;
  const headline = `Kostur ${plan.size}${plan.byes > 0 ? `, ${count(plan.byes, NOUN.slobodanProlaz)}` : ""} · ${count(plan.kolos.length, NOUN.kolo)}`;
  let end: string | null = null;
  if (start && /^\d{1,2}:\d{2}$/.test(start)) end = `Početak ${start}, kraj oko ${endClock(start, t.avg).clock}`;
  return {
    headline,
    rows,
    total: t.min === t.max ? durationLabel(t.avg) : `≈ ${durationLabel(t.avg)}`,
    range: t.min === t.max ? null : `najkraće ${durationLabel(t.min)}, najdulje ${durationLabel(t.max)}`,
    end,
    latest: `najkasnije u ${NIGHT_ENDS_AT_HOUR}:00`,
  };
}

// Pogledaj kostur (PO1b): the bracket for the teams before the draw, a column per Kolo. The first round's tables are
// numbered, its free passes not ("–"); a later round's places name where their teams come from. Where the free passes
// fall is only an example: on the day the draw places them (they stand where the top seeds would).
export type PreviewSide = {label: string; bye?: boolean};
export type PreviewTable = {number: string; sides: [PreviewSide, PreviewSide]; title?: string};
export type PreviewColumn = {kolo: string; name: string; games: string; tables: PreviewTable[]};

const shortName = (name: string) => name.replace(" finala", "");

export function bracketPreview(s: Settings, teams: number): PreviewColumn[] | null {
  const plan = bracketPlan(s, teams);
  const size = bracketSize(teams);
  if (!plan || size == null) return null;
  // the first round: the teams as seeds 1..teams, so the free passes go where the draw may put them
  const seeds = Array.from({length: teams}, (_, i) => i + 1);
  const first = firstPlayoffPairs(seeds, size);
  // each place of the round before: the table number its winner comes from, or the free pass
  let feeders: ({table: number} | {bye: true})[] = [];
  let tableNo = 0;
  const firstTables: PreviewTable[] = first.map((p) => {
    if (p.team2 == null) {
      feeders.push({bye: true});
      return {number: "–", sides: [{label: "Ždrijeb"}, {label: "slobodan prolaz", bye: true}]};
    }
    tableNo += 1;
    feeders.push({table: tableNo});
    return {number: String(tableNo), sides: [{label: "Ždrijeb"}, {label: "Ždrijeb"}]};
  });
  const columns: PreviewColumn[] = [{kolo: `Kolo 1`, name: plan.kolos[0].name, games: bestOfLabel(plan.kolos[0].bestOf), tables: firstTables}];
  for (let r = 1; r < plan.kolos.length; r++) {
    const k = plan.kolos[r];
    const before = shortName(plan.kolos[r - 1].name);
    const from = (f: {table: number} | {bye: true}): PreviewSide => ("bye" in f ? {label: "Ekipa sa slobodnim prolazom"} : {label: `Pobjednik ${before} · ${f.table}`});
    const tables: PreviewTable[] = [];
    for (let i = 0; i + 1 < feeders.length; i += 2) tables.push({number: String(i / 2 + 1), sides: [from(feeders[i]), from(feeders[i + 1])]});
    if (k.thirdPlace != null) {
      tables.push({number: String(tables.length + 1), title: `Za 3. mjesto · ${bestOfLabel(k.thirdPlace)}`, sides: [{label: `Poraženi ${before} · 1`}, {label: `Poraženi ${before} · 2`}]});
    }
    columns.push({kolo: `Kolo ${k.kolo}`, name: k.name, games: bestOfLabel(k.bestOf), tables});
    feeders = tables.slice(0, k.tables).map((_, i) => ({table: i + 1}));
  }
  return columns;
}

// ---------- Playoff s repasažom (PR1, PR1b; DECISIONS 196) ----------

type RepechageSettings = Settings & {repechage_until: number | null; extra_life: boolean; repechage_best_of: number[]};

// "4 + 4 stola", "2 stola", "1 stol · 1 prolaz": a Kolo's tables of both brackets
function bothTables(main: {tables: number; byes: number} | null, repasaz: {tables: number; byes: number} | null, grand: boolean): string {
  if (grand) return count(1, NOUN.stol);
  const byes = (main?.byes ?? 0) + (repasaz?.byes ?? 0);
  const parts = [main?.tables, repasaz?.tables].filter((n): n is number => n != null && n > 0);
  const tables = parts.length === 2 ? `${parts[0]} + ${count(parts[1], NOUN.stol)}` : count(parts[0] ?? 0, NOUN.stol);
  return byes > 0 ? `${tables} · ${count(byes, NOUN.prolaz)}` : tables;
}

// The Vremenska simulacija of a Playoff s repasažom (PR1): every loser buys a repasaž, so the longest tournament (the
// user, 19.12.): each Kolo with both its rounds' tables and its games, Revanš last with Ekstra život; how long it runs,
// each Kolo as long as its longest match, a break after each but the last. null below 4 teams or when the bracket has
// no round of Repasaž do (repechageMissing says so).
export function repechageSimulation(s: RepechageSettings & {game_minutes: number}, teams: number, start: string | null): Simulation | null {
  const plan = repechagePlan(s, teams);
  if (!plan) return null;
  const rows = plan.kolos.map((k): SimulationRow => ({kolo: `Kolo ${k.kolo}`, name: k.name, tables: bothTables(k.main, k.repasaz, k.grand != null), games: bestOfLabel(k.bestOf)}));
  const games: Estimate = {min: 0, avg: 0, max: 0};
  for (const k of plan.kolos) {
    const n = k.grand ? 1 : (k.main?.tables ?? 0) + (k.repasaz?.tables ?? 0);
    const r = roundGames(Array<number>(Math.max(1, n)).fill(k.bestOf));
    games.min += r.min;
    games.avg += r.avg;
    games.max += r.max;
  }
  const breaks = Math.max(0, plan.kolos.length - 1) * BREAK_MINUTES;
  const t = {min: breaks + games.min * s.game_minutes, avg: breaks + games.avg * s.game_minutes, max: breaks + games.max * s.game_minutes};
  const headline = `Kostur ${plan.size}${plan.byes > 0 ? `, ${count(plan.byes, NOUN.slobodanProlaz)}` : ", bez slobodnih prolaza"} · ${count(plan.kolos.length, NOUN.kolo)}`;
  let end: string | null = null;
  if (start && /^\d{1,2}:\d{2}$/.test(start)) end = `Početak ${start}, kraj oko ${endClock(start, t.avg).clock}`;
  return {
    headline,
    rows,
    total: t.min === t.max ? durationLabel(t.avg) : `≈ ${durationLabel(t.avg)}`,
    range: t.min === t.max ? null : `najkraće ${durationLabel(t.min)}, najdulje ${durationLabel(t.max)}`,
    end,
    latest: `najkasnije u ${NIGHT_ENDS_AT_HOUR}:00`,
  };
}

// When the bracket of these teams has no round of Repasaž do (6 teams with Repasaž do 1/8: bracket 8 starts with the
// 1/4 finala): the form's note that there will be no repasaž (the user, 19.12.); null when it has
export function repechageMissing(until: number | null | undefined, teams: number): string | null {
  const size = bracketSize(teams);
  if (size == null || until == null || repechageCut(size, until) >= 0) return null;
  return `Uz ${count(teams, NOUN.ekipa)} kostur je ${size} i nema ${REPECHAGE_UNTIL_ROUNDS[until] === "Finale" ? "finala" : `${REPECHAGE_UNTIL_ROUNDS[until]} finala`}: repasaža neće biti, a 1. i 2. mjesto daje finale.`;
}

// Pogledaj kostur of a Playoff s repasažom (PR1b): the stage's Kolos for its board (both brackets, Veliko finale,
// Revanš), as when every loser pays; null when there is no repasaž
export function repechagePreviewKolos(s: RepechageSettings, teams: number): TournamentStageKolo[] | null {
  const plan = repechagePlan(s, teams);
  if (!plan) return null;
  return plan.kolos.map((k) => ({
    number: k.kolo,
    name: k.name,
    pill: String(k.kolo),
    playoff: true,
    drops: null,
    dropped: false,
    keep: null,
    tables: k.grand ? 1 : k.main ? k.main.tables + k.main.byes : 0,
    byes: k.main?.byes ?? 0,
    best_of: k.bestOf,
    third_best_of: null,
    repasaz: k.repasaz ? {name: k.repasaz.name, tables: k.repasaz.tables + k.repasaz.byes, byes: k.repasaz.byes} : null,
    main_name: k.main?.name ?? null,
    grand: k.grand,
  }));
}

// The form's Playoff as its simulation reads it (Novi turnir, Podaci): the 5 rows, Meč za 3. mjesto, the repasaž with
// Repasaž do, Ekstra život and its own 4 rows as the form holds them
export type FormPlayoff = {playoff_best_of: number[]; third_place_best_of: number | null; repechage: boolean; repechage_until: number; extra_life: boolean; repechage_best_of: number[]};

// The settings a repasaž's simulation takes: no match for 3rd place, Ekstra život only with Repasaž do finala, Revanš's
// games only with it
function repechageOfForm(f: FormPlayoff) {
  const extra = f.repechage_until === 0 && f.extra_life;
  return {playoff_best_of: f.playoff_best_of, third_place_best_of: null, repechage_until: f.repechage_until, extra_life: extra, repechage_best_of: f.repechage_best_of.slice(0, extra ? 4 : 3)};
}

// Vremenska simulacija of the form (PR1, DECISIONS 196): a Playoff s repasažom's when the bracket of these teams has the
// round of Repasaž do (every loser buying one), else the plain Playoff's with the note why there is no repasaž (missing);
// repasaz: the simulation is the repasaž's
export function formSimulation(f: FormPlayoff, teams: number, minutes: number, start: string | null): {sim: Simulation | null; missing: string | null; repasaz: boolean} {
  const missing = f.repechage ? repechageMissing(f.repechage_until, teams) : null;
  if (f.repechage && !missing) return {sim: repechageSimulation({...repechageOfForm(f), game_minutes: minutes}, teams, start), missing: null, repasaz: true};
  const plain = {playoff_best_of: f.playoff_best_of, third_place_best_of: f.repechage ? null : f.third_place_best_of};
  return {sim: playoffSimulation({...plain, game_minutes: minutes}, teams, start), missing, repasaz: false};
}

// Pogledaj kostur's Kolos of the form's Playoff s repasažom (PR1b); null without a repasaž in this bracket
export const formPreviewKolos = (f: FormPlayoff, teams: number) => (f.repechage ? repechagePreviewKolos(repechageOfForm(f), teams) : null);
