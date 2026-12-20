import {prisma} from "@/app/_lib/prisma";
import {BYE_TEAM_ID} from "@/app/_lib/bye";
import {leagueNightString} from "@/app/_lib/dates";
import {nightsPlayedOut} from "@/app/_lib/service/league/arrival";
import {loadSnapshots} from "@/app/_lib/service/tournament/load";
import type {StatHand, StatMatch, ZvanjeType} from "@/app/_lib/stats/teamStats";

type Db = typeof prisma;

type MatchRow = {
  id: number;
  round_id: number;
  s1: number;
  s2: number;
  time_expired: boolean;
  start_time: Date | null;
  end_time: Date | null;
  round_date: Date | null;
  round_number: number | null;
  team1: number;
  team2: number;
  name1: string;
  name2: string;
  league_id: number | null;
  league_name: string | null;
  tournament_id: number | null;
  tournament_name: string | null;
  tournament_date: Date | null;
};

type HandRow = {
  match_id: number;
  caller: number | null;
  pass: boolean;
  stiglja: boolean;
  g1: number;
  g2: number;
  a1: number;
  a2: number;
  t1: number;
  t2: number;
  z1: string[] | null;
  z2: string[] | null;
};

const KIND: Record<string, ZvanjeType> = {TWENTY: 20, FIFTY: 50, ONE_HUNDRED: 100, ONE_HUNDRED_FIFTY: 150, TWO_HUNDRED: 200};
const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

// Every partija the statistics count (STATISTIKA_PLAN.md O20, O61): a finished partija of a closed, published table of a
// league or a tournament, not the bye's, not one that was skipped or not come to; a league night only once it is over
// (before tonight, or tonight's when every place has played its rounds), a tournament only once it is finished.
async function countedMatchRows(now: Date, db: Db): Promise<MatchRow[]> {
  const rows = await db.$queryRaw<MatchRow[]>`
      SELECT m.id, m.round_id, m.player_pair1_score s1, m.player_pair2_score s2, m.time_expired, m.start_time, m.end_time,
             r.round_date, r.round_number, r.team1_id team1, r.team2_id team2, t1.team_name name1, t2.team_name name2,
             lr.league_id, l.league_name, tr.tournament_id, t.tournament_name, t.date tournament_date
      FROM "Match" m
               JOIN "Round" r ON r.id = m.round_id
               JOIN "Team" t1 ON t1.team_id = r.team1_id
               JOIN "Team" t2 ON t2.team_id = r.team2_id
               LEFT JOIN "LeagueRound" lr ON lr.round_id = r.id
               LEFT JOIN "League" l ON l.league_id = lr.league_id
               LEFT JOIN "TournamentRound" tr ON tr.round_id = r.id
               LEFT JOIN "Tournament" t ON t.tournament_id = tr.tournament_id
      WHERE r.open = false
        AND r.status = 'PUBLISHED'
        AND (r.attendance IS NULL OR r.attendance = 'PRESENT')
        AND r.team1_id <> ${BYE_TEAM_ID}
        AND r.team2_id <> ${BYE_TEAM_ID}
        AND (lr.league_id IS NOT NULL OR tr.tournament_id IS NOT NULL)`;
  const tonight = leagueNightString(now);
  // tonight's league nights count once played out; a tournament of tonight (or later) once finished
  const tonightLeagues = Array.from(new Set(rows.filter((r) => r.league_id != null && iso(r.round_date) >= tonight).map((r) => r.league_id!)));
  const playedOut = await nightsPlayedOut(tonightLeagues, tonight, db);
  const openTournaments = Array.from(
    new Set(rows.filter((r) => r.tournament_id != null && (iso(r.round_date) >= tonight || iso(r.tournament_date) >= tonight)).map((r) => r.tournament_id!))
  );
  const snapshots = openTournaments.length ? await loadSnapshots(openTournaments, null, db) : [];
  const finished = new Set(snapshots.filter((s) => s.phase === "finished").map((s) => s.tournament.tournament_id));
  return rows.filter((r) => {
    if (r.league_id != null) return iso(r.round_date) < tonight || (iso(r.round_date) === tonight && playedOut.has(r.league_id));
    return !openTournaments.includes(r.tournament_id!) || finished.has(r.tournament_id!);
  });
}

async function handsOf(matchIds: number[], db: Db): Promise<Map<number, StatHand[]>> {
  const out = new Map<number, StatHand[]>();
  if (matchIds.length === 0) return out;
  const rows = await db.$queryRaw<HandRow[]>`
      SELECT b.match_id, b.trump_caller_team caller, b.pass, b.complete_victory stiglja,
             b.player_pair1_game_points g1, b.player_pair2_game_points g2,
             b.player_pair1_announcement_points a1, b.player_pair2_announcement_points a2,
             b.player_pair1_total_points t1, b.player_pair2_total_points t2,
             array_remove(array_agg(CASE WHEN a.team = 1 THEN a.announcement_type::text END), NULL) z1,
             array_remove(array_agg(CASE WHEN a.team = 2 THEN a.announcement_type::text END), NULL) z2
      FROM "BelaResult" b
               LEFT JOIN "BelaPlayerAnnouncement" a ON a.result_id = b.result_id
      WHERE b.match_id = ANY(${matchIds})
      GROUP BY b.result_id
      ORDER BY b.result_id`;
  for (const h of rows) {
    const list = out.get(h.match_id) ?? [];
    list.push({
      caller: h.caller === 1 || h.caller === 2 ? h.caller : null,
      pass: h.pass,
      stiglja: h.stiglja,
      game: [h.g1, h.g2],
      ann: [h.a1, h.a2],
      total: [h.t1, h.t2],
      zvanja: [(h.z1 ?? []).map((z) => KIND[z]).filter(Boolean), (h.z2 ?? []).map((z) => KIND[z]).filter(Boolean)],
    });
    out.set(h.match_id, list);
  }
  return out;
}

// O63: computed when someone opens the screen and kept until the set of counted partije changes (a tournament or a
// league night ends, or an admin corrects a played table); no nightly job
let cache: {key: string; matches: StatMatch[]} | null = null;

const keyOf = (rows: MatchRow[]) => {
  let sum = 0;
  for (const r of rows) sum = (sum + r.id * 31 + r.s1 * 7 + r.s2) % 2_147_483_647;
  return `${rows.length}:${sum}`;
};

// Every counted partija of every team, with its hands (the overall scope: STATISTIKA_PLAN.md package 1)
export async function countedMatches(now: Date = new Date(), db: Db = prisma): Promise<StatMatch[]> {
  const rows = await countedMatchRows(now, db);
  const key = keyOf(rows);
  if (cache && cache.key === key) return cache.matches;
  const hands = await handsOf(
    rows.map((r) => r.id),
    db
  );
  const matches: StatMatch[] = rows.map((r) => ({
    id: r.id,
    roundId: r.round_id,
    competition:
      r.league_id != null ? {kind: "league", id: r.league_id, name: r.league_name ?? ""} : {kind: "tournament", id: r.tournament_id!, name: r.tournament_name ?? ""},
    date: iso(r.round_date),
    kolo: r.round_number ?? 0,
    team1: r.team1,
    team2: r.team2,
    names: [r.name1, r.name2],
    score: [r.s1, r.s2],
    timeExpired: r.time_expired,
    start: r.start_time,
    end: r.end_time,
    hands: hands.get(r.id) ?? [],
  }));
  cache = {key, matches};
  return matches;
}

// what the kept list is keyed on, without reading the hands: for what else is kept until the counted partije change
export async function countedKey(now: Date = new Date(), db: Db = prisma): Promise<string> {
  return keyOf(await countedMatchRows(now, db));
}

// for the db tests: forget what was kept
export function forgetStatsCache() {
  cache = null;
}
