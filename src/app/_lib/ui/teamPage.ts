// The redesigned team page (STATISTIKA_PLAN.md package 0): trophies as badges, the card's tiles, Moja natjecanja by
// year, Moje partije by month and competition, Vi protiv njih. Pure functions; the services hand them rows.
import type {CompetitionKind, HeadToHead, TeamCompetition, TeamGame, TeamTrophy} from "@/app/_interfaces/teamPage";
import {formatChange} from "./ratings";
import {groupLine, recordLabel, totalsOf, type Record3} from "./zavrseno";
import {plural} from "./text";

const MONTHS = ["Siječanj", "Veljača", "Ožujak", "Travanj", "Svibanj", "Lipanj", "Srpanj", "Kolovoz", "Rujan", "Listopad", "Studeni", "Prosinac"];
const MONTHS_OF = ["siječnja", "veljače", "ožujka", "travnja", "svibnja", "lipnja", "srpnja", "kolovoza", "rujna", "listopada", "studenoga", "prosinca"];

// "Od listopada 2025." on the card: the month of the team's first table
export function sinceLabel(since: string | null): string | null {
  const m = since ? /^(\d{4})-(\d{2})/.exec(since) : null;
  return m ? `Od ${MONTHS_OF[Number(m[2]) - 1]} ${m[1]}.` : null;
}

// "Prosinac 2026": a month heading of Moje partije
export function monthLabel(iso: string): string {
  const m = /^(\d{4})-(\d{2})/.exec(iso);
  return m ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : iso;
}

// ---------- trophies (O55, O92) ----------

// A trophy is a top three final place of a finished league or tournament; newest first. A league's first place is
// "Prvaci lige", every other "N. mjesto".
export function trophiesOf(competitions: TeamCompetition[]): TeamTrophy[] {
  return competitions
    .filter((c) => !c.live && c.place != null && c.place >= 1 && c.place <= 3 && c.of != null)
    .map((c) => ({
      kind: c.kind,
      competition_id: c.id,
      place: c.place as 1 | 2 | 3,
      title: c.kind === "league" && c.place === 1 ? "Prvaci lige" : `${c.place}. mjesto`,
      competition: c.name,
      date: c.date,
      of: c.of!,
    }))
    .sort((a, b) => b.date.localeCompare(a.date) || a.kind.localeCompare(b.kind));
}

// The trophies by colour: how many golds, silvers and bronzes
export function medalCounts(trophies: Pick<TeamTrophy, "place">[]): {gold: number; silver: number; bronze: number} {
  const by = (p: number) => trophies.filter((t) => t.place === p).length;
  return {gold: by(1), silver: by(2), bronze: by(3)};
}

// One badge in the card's row: a trophy, or an earned achievement
export type CardBadge<A> = {kind: "trophy"; trophy: TeamTrophy} | {kind: "achievement"; achievement: A};

// The card's row of badges (DECISIONS 212, canvas Ekipa · redizajn B1, B3): one over another, the trophies first
// (newest first), then the achievements (as given: rarest first); four shown, the rest as "+N". Without trophies the
// achievements fill the row; with neither there is no row.
export const CARD_BADGES_SHOWN = 4;
export function cardBadges<A>(trophies: TeamTrophy[], achievements: A[]): {shown: CardBadge<A>[]; more: number} {
  const all: CardBadge<A>[] = [...trophies.map((trophy) => ({kind: "trophy" as const, trophy})), ...achievements.map((achievement) => ({kind: "achievement" as const, achievement}))];
  return {shown: all.slice(0, CARD_BADGES_SHOWN), more: Math.max(0, all.length - CARD_BADGES_SHOWN)};
}

// ---------- partije and the card's tiles (O69) ----------

// The team's partije over its tables: each table's wins are partije won (a draw never happens in one partija). A table
// won or lost by Nedolazak (its mark) was not played and counts no partija (O20).
export function partijeTotals(games: Pick<TeamGame, "teamAId" | "winsA" | "winsB" | "diffA" | "diffB" | "mark" | "bye">[], teamId: number) {
  let won = 0,
    lost = 0,
    diff = 0;
  for (const g of games) {
    // a Nedolazak table was not played; the bye's 2 : 0 is no partija (DECISIONS 224)
    if (g.mark || g.bye) continue;
    const mineA = g.teamAId === teamId;
    won += mineA ? g.winsA : g.winsB;
    lost += mineA ? g.winsB : g.winsA;
    diff += (mineA ? g.diffA : g.diffB) ?? 0;
  }
  return {partije: won + lost, won, lost, diff};
}

// % pobjeda in partije, rounded (null before the first partija)
export function winPct(won: number, partije: number): number | null {
  return partije > 0 ? Math.round((won / partije) * 100) : null;
}

// ---------- Moja natjecanja (E4) ----------

export type KindFilter = "all" | CompetitionKind;

const matchesKind = (kind: CompetitionKind, filter: KindFilter) => filter === "all" || filter === kind;
const norm = (s: string) => s.toLocaleLowerCase("hr").normalize("NFD").replace(/[̀-ͯ]/g, "");

// The team's competitions by year, newest first, filtered by Sve · Lige · Turniri and the search (name contains it,
// without regard to case or č/ć/š/ž)
export function competitionYears(competitions: TeamCompetition[], filter: KindFilter = "all", query = ""): {year: string; items: TeamCompetition[]}[] {
  const q = norm(query.trim());
  const list = competitions.filter((c) => matchesKind(c.kind, filter) && (!q || norm(c.name).includes(q))).sort((a, b) => b.date.localeCompare(a.date));
  const years: {year: string; items: TeamCompetition[]}[] = [];
  for (const c of list) {
    const year = c.date.slice(0, 4);
    const last = years[years.length - 1];
    if (last && last.year === year) last.items.push(c);
    else years.push({year, items: [c]});
  }
  return years;
}

// What a Moja natjecanja row says beside the date tile: its line ("Turnir · 7 kola · od 52", "Liga · 6 od 10 večeri ·
// U tijeku") and the place chip, which only a finished competition has
export function competitionLine(c: TeamCompetition): {sub: string; place: number | null} {
  const finished = !c.live && c.place != null;
  return {
    sub: [c.sub, c.live ? "U tijeku" : c.of ? `od ${c.of}` : null].filter(Boolean).join(" · "),
    place: finished ? c.place : null,
  };
}

// ---------- Moje partije (E5, O71, O79) ----------

export const FIRST_TABLES = 2;

export type TeamGameGroup = {
  key: string;
  kind: CompetitionKind;
  competition_id: number;
  date: string;
  // a tournament's name, a league night's "8. okupljanje"
  title: string;
  // "Turnir", the league's name
  sub: string;
  // the badge on the right: the final place of a finished tournament, "U tijeku" for a competition still on
  place: number | null;
  live: boolean;
  record: Record3;
  diff: number;
  line: string;
  // newest Kolo first; shown: the first FIRST_TABLES, more: how many "Još N partija" opens
  tables: TeamGame[];
  shown: TeamGame[];
  more: number;
};

// The team's tables in one list through every competition, newest first: by month, then by tournament or league night
// (each league night is its own group, "8. okupljanje"); the first two tables of a group and "Još N partija".
// nights: each league's ordered night dates, for the ordinal.
export function teamGameGroups(input: {
  games: TeamGame[];
  competitions: TeamCompetition[];
  teamId: number;
  nights: Record<number, string[]>;
  filter?: KindFilter;
  // a group opened by "Još N partija" shows all its tables
  open?: ReadonlySet<string>;
  // Vi protiv njih: only the tables against this team
  against?: number | null;
}): {month: string; label: string; groups: TeamGameGroup[]}[] {
  const {games, competitions, teamId, nights, filter = "all", open = new Set(), against = null} = input;
  const comp = new Map(competitions.map((c) => [`${c.kind}:${c.id}`, c]));
  const byKey = new Map<string, TeamGame[]>();
  for (const g of games) {
    if (!matchesKind(g.competition.kind, filter)) continue;
    if (against != null && g.teamAId !== against && g.teamBId !== against) continue;
    const key = g.competition.kind === "league" ? `league:${g.competition.id}:${g.date}` : `tournament:${g.competition.id}`;
    const list = byKey.get(key) ?? [];
    list.push(g);
    byKey.set(key, list);
  }
  const groups: TeamGameGroup[] = Array.from(byKey.entries()).map(([key, tables]) => {
    const first = tables[0];
    const c = comp.get(`${first.competition.kind}:${first.competition.id}`);
    const date = tables.reduce((d, t) => (t.date > d ? t.date : d), first.date);
    const sorted = [...tables].sort((a, b) => b.date.localeCompare(a.date) || b.kolo - a.kolo || a.table - b.table);
    const totals = totalsOf(sorted, teamId);
    const league = first.competition.kind === "league";
    const ordinal = league ? (nights[first.competition.id] ?? []).indexOf(first.date) + 1 : 0;
    const showAll = open.has(key);
    return {
      key,
      kind: first.competition.kind,
      competition_id: first.competition.id,
      date,
      title: league ? (ordinal > 0 ? `${ordinal}. okupljanje` : "Okupljanje") : first.competition.name,
      sub: league ? first.competition.name : "Turnir",
      place: !league && c && !c.live ? c.place : null,
      live: c?.live ?? false,
      record: totals,
      diff: totals.diff,
      line: groupLine({record: totals, diff: totals.diff}),
      tables: sorted,
      shown: showAll ? sorted : sorted.slice(0, FIRST_TABLES),
      more: showAll ? 0 : Math.max(0, sorted.length - FIRST_TABLES),
    };
  });
  groups.sort((a, b) => b.date.localeCompare(a.date) || a.key.localeCompare(b.key));
  const months: {month: string; label: string; groups: TeamGameGroup[]}[] = [];
  for (const g of groups) {
    const month = g.date.slice(0, 7);
    const last = months[months.length - 1];
    if (last && last.month === month) last.groups.push(g);
    else months.push({month, label: monthLabel(g.date), groups: [g]});
  }
  return months;
}

// "Još 5 partija ovog turnira" / "Još 1 partija ove večeri"
export function moreLabel(n: number, kind: CompetitionKind): string {
  const word = n % 10 === 1 && n % 100 !== 11 ? "partija" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "partije" : "partija";
  return `Još ${n} ${word} ${kind === "league" ? "ove večeri" : "ovog turnira"}`;
}

// ---------- Vi protiv njih (O68) ----------

// On another team's page: for each team of the viewer that played them, the partije won and lost, the tables and the
// last meeting; most tables first. tables: the closed tables between the viewer's teams and this team.
export function headToHeadOf(
  tables: {teamAId: number; teamBId: number; winsA: number; winsB: number; date: string; mark?: string | null}[],
  viewerTeams: {team_id: number; team_name: string}[],
  teamId: number
): HeadToHead[] {
  return viewerTeams
    .filter((v) => v.team_id !== teamId)
    .map((v) => {
      // a Nedolazak table was not played (O20)
      const own = tables.filter((t) => !t.mark && ((t.teamAId === v.team_id && t.teamBId === teamId) || (t.teamBId === v.team_id && t.teamAId === teamId)));
      let won = 0,
        lost = 0;
      for (const t of own) {
        won += t.teamAId === v.team_id ? t.winsA : t.winsB;
        lost += t.teamAId === v.team_id ? t.winsB : t.winsA;
      }
      const last = own.reduce<string | null>((d, t) => (d == null || t.date > d ? t.date : d), null);
      return {team_id: v.team_id, team_name: v.team_name, won, lost, tables: own.length, last};
    })
    .filter((h) => h.tables > 0)
    .sort((a, b) => b.tables - a.tables || a.team_name.localeCompare(b.team_name, "hr"));
}

// "8 partija · zadnji susret 9.12.2026."
export function headToHeadLine(h: HeadToHead): string {
  const n = h.won + h.lost;
  const word = n % 10 === 1 && n % 100 !== 11 ? "partija" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "partije" : "partija";
  const m = h.last ? /^(\d{4})-(\d{2})-(\d{2})/.exec(h.last) : null;
  return [`${n} ${word}`, m ? `zadnji susret ${Number(m[3])}.${Number(m[2])}.${m[1]}.` : null].filter(Boolean).join(" · ");
}

// the summary tiles above Moje partije: partije, P · I, gol razlika (O89)
export function gamesTiles(games: TeamGame[], teamId: number): {partije: number; record: string; diff: string} {
  const t = partijeTotals(games, teamId);
  return {partije: t.partije, record: `${t.won}-${t.lost}`, diff: formatChange(t.diff)};
}

export {recordLabel};

// Bedževi's medal counts: "1 zlato", "2 srebra", "5 bronci" (the word follows the number; it read "1 zlata", DECISIONS 210)
const MEDAL_WORDS: [string, string, string][] = [
  ["zlato", "zlata", "zlata"],
  ["srebro", "srebra", "srebara"],
  ["bronca", "bronce", "bronci"],
];
export function medalWord(n: number, place: 0 | 1 | 2): string {
  return plural(n, ...MEDAL_WORDS[place]);
}
