import {prisma} from "@/app/_lib/prisma";
import {isByeTeam} from "@/app/_lib/bye";
import {leagueNightString} from "@/app/_lib/dates";
import {isDbId} from "@/app/_lib/helpers/query/dbId";
import {Viewer} from "@/app/_lib/players/privacy";
import {PUBLISHED_ROUND} from "@/app/_lib/roundStatus";
import {leaguesEnded} from "@/app/_lib/service/league/ended";
import {getLeagueStandings} from "@/app/_lib/service/league/getStandings";
import {photoContext, TEAM_PHOTO} from "@/app/_lib/service/players/photos";
import {loadSnapshots} from "@/app/_lib/service/tournament/load";
import {finalPlace} from "@/app/_lib/service/tournament/views";
import {toTableRows} from "@/app/_lib/ui/tables";
import {count, NOUN} from "@/app/_lib/ui/text";
import {outcomeOf} from "@/app/_lib/ui/zavrseno";
import type {TeamCompetition, TeamGame} from "@/app/_interfaces/teamPage";

type Db = typeof prisma;

export type TeamHistory = {
  games: TeamGame[];
  competitions: TeamCompetition[];
  // each league's night dates in order, for "8. okupljanje"
  nights: Record<number, string[]>;
};

const isoDate = (d: Date | null): string | null => (d ? d.toISOString().slice(0, 10) : null);

// Everything the redesigned team page knows about a team's past (STATISTIKA_PLAN.md package 0): its closed tables
// through every league and tournament (the bye and Preskočen tables left out: neither is a partija) and the
// competitions it took part in, with its final place where the competition is over. A league the team is in but hasn't
// played yet is listed while it runs; a tournament only once the team has played in it. Null: no such team.
export async function teamHistory(teamId: number, viewer: Viewer, now: Date = new Date(), db: Db = prisma): Promise<TeamHistory | null> {
  if (!isDbId(teamId) || isByeTeam(teamId)) return null;
  const team = await db.team.findUnique({where: {team_id: teamId}, select: {team_id: true, leagueTeams: {select: {league_id: true}}}});
  if (!team) return null;

  const [rounds, photos] = await Promise.all([
    db.round.findMany({
      where: {open: false, ...PUBLISHED_ROUND, OR: [{team1_id: teamId}, {team2_id: teamId}]},
      select: {
        id: true,
        round_number: true,
        round_date: true,
        table_number: true,
        smoking_table: true,
        open: true,
        team1_id: true,
        team2_id: true,
        team1_wins: true,
        team2_wins: true,
        attendance: true,
        team1: {select: {team_id: true, team_name: true, ...TEAM_PHOTO}},
        team2: {select: {team_id: true, team_name: true, ...TEAM_PHOTO}},
        matches: {select: {player_pair1_score: true, player_pair2_score: true}},
        leagueRounds: {select: {league: {select: {league_id: true, league_name: true}}}},
        tournamentRounds: {select: {tournament: {select: {tournament_id: true, tournament_name: true}}}},
      },
    }),
    photoContext(viewer),
  ]);

  const games: TeamGame[] = [];
  for (const r of rounds) {
    if (isByeTeam(r.team1_id) || isByeTeam(r.team2_id) || r.attendance === "SKIPPED") continue;
    const league = r.leagueRounds[0]?.league;
    const tournament = r.tournamentRounds[0]?.tournament;
    const competition = league
      ? {kind: "league" as const, id: league.league_id, name: league.league_name}
      : tournament
        ? {kind: "tournament" as const, id: tournament.tournament_id, name: tournament.tournament_name}
        : null;
    if (!competition) continue;
    const [row] = toTableRows([
      {
        ...r,
        team1: {team_name: r.team1.team_name, photo_url: photos.team(r.team1)},
        team2: {team_name: r.team2.team_name, photo_url: photos.team(r.team2)},
        state: r.attendance === "NO_SHOW" ? {kind: "no_show", label: "Nedolazak"} : null,
      },
    ]);
    games.push({...row, mine: false, kolo: r.round_number ?? 0, outcome: outcomeOf(row, teamId), date: isoDate(r.round_date) ?? "", competition});
  }

  // ---- leagues: the ones the team is in, and any it played in
  const leagueIds = Array.from(new Set([...team.leagueTeams.map((l) => l.league_id), ...games.filter((g) => g.competition.kind === "league").map((g) => g.competition.id)]));
  const leagues = await db.league.findMany({
    where: {league_id: {in: leagueIds}},
    select: {league_id: true, league_name: true, start_date: true, end_date: true, nights: {select: {night: true}, orderBy: {night: "asc"}}},
  });
  const ended = await leaguesEnded(
    leagues.map((l) => ({league_id: l.league_id, end_date: isoDate(l.end_date), last_night: isoDate(l.nights[l.nights.length - 1]?.night ?? null)})),
    now
  );
  const nights: Record<number, string[]> = {};
  const tonight = leagueNightString(now);
  const leagueRows = await Promise.all(
    leagues.map(async (l): Promise<TeamCompetition | null> => {
      const dates = l.nights.map((n) => isoDate(n.night)!);
      nights[l.league_id] = dates;
      const over = ended.get(l.league_id) ?? false;
      const own = games.filter((g) => g.competition.kind === "league" && g.competition.id === l.league_id);
      if (over && own.length === 0) return null;
      let place: number | null = null;
      let of: number | null = null;
      if (over) {
        const standings = await getLeagueStandings(l.league_id);
        const played = standings.filter((s) => s.rounds_played > 0);
        const index = played.findIndex((s) => s.team_id === teamId);
        place = index >= 0 ? index + 1 : null;
        of = played.length || null;
      }
      const firstGame = own.reduce<string | null>((d, g) => (d == null || g.date < d ? g.date : d), null);
      const passed = dates.filter((d) => d <= tonight).length;
      return {
        kind: "league",
        id: l.league_id,
        name: l.league_name,
        date: dates[0] ?? isoDate(l.start_date) ?? firstGame ?? tonight,
        sub: dates.length > 0 ? `Liga · ${passed} od ${count(dates.length, NOUN.večer)}` : `Liga · ${count(new Set(own.map((g) => g.date)).size, NOUN.večer)}`,
        live: !over,
        place,
        of,
      };
    })
  );

  // ---- tournaments the team played in
  const tournamentIds = Array.from(new Set(games.filter((g) => g.competition.kind === "tournament").map((g) => g.competition.id)));
  const snapshots = tournamentIds.length ? await loadSnapshots(tournamentIds, null, db) : [];
  // a cancelled tournament is never shown (a CHECK keeps a started one from being cancelled, so none has tables)
  const tournamentRows: TeamCompetition[] = snapshots.filter((s) => s.phase !== "cancelled").map((s) => {
    const id = s.tournament.tournament_id;
    const finished = s.phase === "finished";
    const place = finished ? finalPlace(s, teamId) : 0;
    const kolos = new Set(games.filter((g) => g.competition.kind === "tournament" && g.competition.id === id).map((g) => g.kolo)).size;
    return {
      kind: "tournament",
      id,
      name: s.tournament.tournament_name,
      date: isoDate(s.tournament.date)!,
      sub: `Turnir · ${count(kolos, NOUN.kolo)}`,
      live: s.phase === "active" || s.phase === "upcoming",
      place: place > 0 ? place : null,
      of: finished ? s.standings.length : null,
    };
  });

  const competitions = [...leagueRows.filter((c): c is TeamCompetition => c != null), ...tournamentRows].sort(
    (a, b) => b.date.localeCompare(a.date) || a.kind.localeCompare(b.kind) || b.id - a.id
  );
  return {games, competitions, nights};
}
