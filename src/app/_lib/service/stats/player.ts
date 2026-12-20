import {prisma} from "@/app/_lib/prisma";
import {BYE_TEAM_ID} from "@/app/_lib/bye";
import {PUBLISHED_ROUND} from "@/app/_lib/roundStatus";
import {podiumsOf} from "@/app/_lib/service/stats/hall";
import {joinedNight, playerTrophies, type PlayedKolo, type PlayerTrophies} from "@/app/_lib/stats/playerTrophies";

type Db = typeof prisma;

// A player's trophies through their teams (STATISTIKA_PLAN.md package 5, O5, O7): the top three places of finished
// leagues and tournaments (as Kuća slavnih's) of the teams the player played a Kolo of that competition for. Only the
// teams the player is in today or played for in a saved lineup can count, so only their Kolos are read.
export async function playerTrophiesOf(playerId: number, now: Date = new Date(), db: Db = prisma): Promise<PlayerTrophies> {
  const podiums = await podiumsOf(now, db);
  const [current, lined] = await Promise.all([
    db.teamPlayer.findMany({where: {player_id: playerId}, select: {team_id: true}}),
    db.roundPlayer.findMany({where: {player_id: playerId}, distinct: ["team_id"], select: {team_id: true}}),
  ]);
  const mine = new Set([...current, ...lined].map((t) => t.team_id));
  const ours = podiums.filter((p) => mine.has(p.team_id));
  if (ours.length === 0) return playerTrophies(playerId, [], [], new Map());

  const teamIds = Array.from(new Set(ours.map((p) => p.team_id)));
  const leagueIds = ours.filter((p) => p.kind === "league").map((p) => p.competition_id);
  const tournamentIds = ours.filter((p) => p.kind === "tournament").map((p) => p.competition_id);
  const [rounds, members] = await Promise.all([
    db.round.findMany({
      where: {
        open: false,
        ...PUBLISHED_ROUND,
        team1_id: {not: BYE_TEAM_ID},
        team2_id: {not: BYE_TEAM_ID},
        AND: [
          {OR: [{attendance: null}, {attendance: "PRESENT"}]},
          {OR: [{team1_id: {in: teamIds}}, {team2_id: {in: teamIds}}]},
          {OR: [{leagueRounds: {some: {league_id: {in: leagueIds}}}}, {tournamentRounds: {some: {tournament_id: {in: tournamentIds}}}}]},
        ],
      },
      select: {
        team1_id: true,
        team2_id: true,
        round_date: true,
        leagueRounds: {select: {league_id: true}},
        tournamentRounds: {select: {tournament_id: true}},
        roundPlayers: {select: {player_id: true, team_id: true}},
      },
    }),
    db.teamPlayer.findMany({where: {team_id: {in: teamIds}}, select: {team_id: true, player_id: true}}),
  ]);
  const kolos: PlayedKolo[] = rounds.flatMap((r) => {
    const league = r.leagueRounds[0]?.league_id;
    const tournament = r.tournamentRounds[0]?.tournament_id;
    const competition = league != null ? {kind: "league" as const, competition_id: league} : tournament != null ? {kind: "tournament" as const, competition_id: tournament} : null;
    if (!competition) return [];
    const date = r.round_date ? r.round_date.toISOString().slice(0, 10) : "";
    return [r.team1_id, r.team2_id].map((team_id) => ({...competition, team_id, date, lineup: r.roundPlayers.filter((p) => p.team_id === team_id).map((p) => p.player_id)}));
  });
  const rosters = new Map<number, number[]>();
  for (const m of members) rosters.set(m.team_id, [...(rosters.get(m.team_id) ?? []), m.player_id]);
  // the first day the player can have played: the team keeps no joining date, so the day their account was made
  const account = await db.player.findUnique({where: {id: playerId}, select: {created_at: true}});
  return playerTrophies(playerId, ours, kolos, rosters, account ? joinedNight(account.created_at) : null);
}
