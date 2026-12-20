import {prisma} from "@/app/_lib/prisma";
import {leaguesEnded} from "@/app/_lib/service/league/ended";
import {getLeagueStandings} from "@/app/_lib/service/league/getStandings";
import {countedKey, countedMatches} from "@/app/_lib/service/stats/load";
import {loadSnapshots} from "@/app/_lib/service/tournament/load";
import {finalPlace} from "@/app/_lib/service/tournament/views";
import {hallOfFame, type HallOfFame, type Podium} from "@/app/_lib/stats/competitionStats";
import type {PlacedPodium} from "@/app/_lib/stats/playerTrophies";

type Db = typeof prisma;
const isoDate = (d: Date | null): string | null => (d ? d.toISOString().slice(0, 10) : null);

// Kuća slavnih (STATISTIKA_PLAN.md package 4): every counted partija (O61) and the top three places of every finished
// league (among the teams that played, as a team's trophies) and finished tournament (O55)
export async function hallOfFameOf(now: Date = new Date(), db: Db = prisma): Promise<HallOfFame> {
  const [matches, podiums] = await Promise.all([countedMatches(now, db), podiumsOf(now, db)]);
  return hallOfFame(matches, podiums);
}

export type NamedPodium = Podium & PlacedPodium;

// kept until the counted partije or the leagues that are over change (a tournament finishes with its last Kolo, a
// league with its last night): the player page asks for it on every visit (O63)
let kept: {key: string; podiums: NamedPodium[]} | null = null;
export function forgetPodiums() {
  kept = null;
}

export async function podiumsOf(now: Date = new Date(), db: Db = prisma): Promise<NamedPodium[]> {
  const leagues = await db.league.findMany({select: {league_id: true, end_date: true, nights: {select: {night: true}, orderBy: {night: "desc"}, take: 1}}});
  const ended = await leaguesEnded(
    leagues.map((l) => ({league_id: l.league_id, end_date: isoDate(l.end_date), last_night: isoDate(l.nights[0]?.night ?? null)})),
    now,
    db
  );
  const key = `${await countedKey(now, db)}|${leagues.filter((l) => ended.get(l.league_id)).map((l) => l.league_id).join(",")}`;
  if (kept && kept.key === key) return kept.podiums;
  const places: (Omit<PlacedPodium, "place"> & {place: number})[] = [];
  for (const l of leagues) {
    if (!ended.get(l.league_id)) continue;
    const played = (await getLeagueStandings(l.league_id)).filter((s) => s.rounds_played > 0);
    played.slice(0, 3).forEach((s, i) => places.push({kind: "league", competition_id: l.league_id, team_id: s.team_id, place: i + 1}));
  }
  const tournaments = await db.tournament.findMany({where: {cancelled_at: null, started_at: {not: null}}, select: {tournament_id: true}});
  const snapshots = tournaments.length ? await loadSnapshots(tournaments.map((t) => t.tournament_id), null, db) : [];
  for (const s of snapshots) {
    if (s.phase !== "finished") continue;
    for (const row of s.standings) {
      const place = finalPlace(s, row.team_id);
      if (place >= 1 && place <= 3) places.push({kind: "tournament", competition_id: s.tournament.tournament_id, team_id: row.team_id, place});
    }
  }
  const names = new Map((await db.team.findMany({where: {team_id: {in: places.map((p) => p.team_id)}}, select: {team_id: true, team_name: true}})).map((t) => [t.team_id, t.team_name]));
  const podiums = places.map((p) => ({...p, team_name: names.get(p.team_id) ?? `Ekipa ${p.team_id}`, place: p.place as 1 | 2 | 3}));
  kept = {key, podiums};
  return podiums;
}
