// A Playoff's Vremenska simulacija and Pogledaj kostur in Novi turnir and Podaci (canvas Format turnira PO1, PO1b;
// DECISIONS 181): for a number of teams the admin types (from the sign-ups, 16 while there are none; never stored) the
// bracket, its Kolos with their tables, free passes and games, how long it runs, and the bracket before the draw.
// Framework free so it can be unit tested.
import {bestOfLabel, bracketSize, durationEstimate, durationLabel, endClock, FormatSettings, PLAYOFF_MIN_TEAMS, PLAYOFF_SIMULATION_TEAMS} from "@/app/_lib/tournamentFormat";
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
