// The team page redesign (STATISTIKA_PLAN.md package 0, O8, O68, O69, O71, O79, O91, O92): what
// GET /api/teams/[id]/history sends, and what the overview adds.
import type {GameTable} from "@/app/_lib/ui/zavrseno";

export type CompetitionKind = "league" | "tournament";

// One competition the team took part in (Moja natjecanja), newest first
export type TeamCompetition = {
  kind: CompetitionKind;
  id: number;
  name: string;
  // the date card: a league's first night, a tournament's day (YYYY-MM-DD)
  date: string;
  // "Liga · 6 od 10 večeri", "Turnir · 7 kola"
  sub: string;
  // a league still being played, a tournament not finished yet: "U tijeku", no place
  live: boolean;
  // the team's final place and the number of teams in the final standings, once the competition is over
  place: number | null;
  of: number | null;
};

// A trophy (O55, O92): a top three final place of a finished league or tournament. A league has a cup, a tournament a
// medal; a league's first place reads "Prvaci lige".
export type TeamTrophy = {
  kind: CompetitionKind;
  competition_id: number;
  place: 1 | 2 | 3;
  title: string;
  competition: string;
  date: string;
  of: number;
};

// One closed table of the team, with the competition it was played in (Moje partije / Partije)
export type TeamGame = GameTable & {
  date: string;
  competition: {kind: CompetitionKind; id: number; name: string};
};

// Vi protiv njih (O68): on another team's page, one line per team of the viewer that played them
export type HeadToHead = {
  team_id: number;
  team_name: string;
  // partije won and lost by the viewer's team
  won: number;
  lost: number;
  tables: number;
  last: string | null; // YYYY-MM-DD
};

// GET /api/teams/[id]/history; nights: each league's night dates in order ("8. okupljanje")
export type TeamHistoryResponse = {
  team_id: number;
  games: TeamGame[];
  competitions: TeamCompetition[];
  nights: Record<number, string[]>;
  trophies: TeamTrophy[];
};

// What the redesigned team card and its boxes show (added to TeamOverview)
export type TeamCardFacts = {
  // the month of the team's first table, YYYY-MM-DD (null: it has not played yet)
  since: string | null;
  // natjecanja (every row of Moja natjecanja) · % pobjeda in partije · trofeji (O69)
  competitions: number;
  win_pct: number | null;
  trophies: TeamTrophy[];
  // the boxes' sublines
  leagues: number;
  tournaments: number;
  partije: number;
  won: number;
  head_to_head: HeadToHead[];
  // the Statistika row and strip (package 1): partije with hands toward the threshold of 20, and the strip's numbers
  stats: {
    bela_partije: number;
    remaining: number;
    partije: number;
    won: number;
    lost: number;
    diff_per: number | null;
    streak: {kind: "win" | "loss"; n: number} | null;
  };
};
