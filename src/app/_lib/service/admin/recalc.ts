import {Prisma} from "@prisma/client";
import {BYE_TEAM_ID, isByeTeam} from "@/app/_lib/bye";
import {leagueNight} from "@/app/_lib/dates";
import {PlayerRating} from "@/app/_lib/rating/glicko2";
import {changedRatings, historyChanges, NightRating, RatedRound, replaySeason} from "@/app/_lib/rating/season";
import {ratedPlayerIds} from "@/app/_lib/lineup";
import {PUBLISHED_ROUND} from "@/app/_lib/roundStatus";

// Recalculation after an admin changes results that were already counted (edited hands of a finished match, a table
// re-paired or removed, a round deleted).

// Ratings were introduced on this date (migration add_player_ratings); rounds before it were never rated
export const RATINGS_FROM = new Date("2025-10-07T00:00:00Z");

// Held by every rating write (round close and replay), so a replay never interleaves with a live update
export const RATINGS_LOCK = 7314001;

export async function lockRatings(tx: Prisma.TransactionClient) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(${RATINGS_LOCK})`;
}

// Recomputes the season table rows of these teams from their closed rounds
export async function recalcTeamScores(tx: Prisma.TransactionClient, leagueId: number, teamIds: Iterable<number>) {
  for (const teamId of Array.from(new Set(teamIds))) {
    if (isByeTeam(teamId)) continue;
    await tx.$executeRaw`CALL update_team_score(${teamId}, ${leagueId})`;
  }
}

// The rated rounds of these nights: closed, published, no bye. A round counts for its lineup: the players picked on Start
// Game or, for an older round, the team's roster saved before it changed (team/freezeLineups.ts); without one, today's
// roster.
export async function loadRatedRounds(tx: Prisma.TransactionClient, nights: Prisma.DateTimeNullableFilter): Promise<RatedRound[]> {
  const rounds = await tx.round.findMany({
    where: {
      open: false,
      ...PUBLISHED_ROUND,
      team1_id: {not: BYE_TEAM_ID},
      team2_id: {not: BYE_TEAM_ID},
      AND: [{round_date: {gte: RATINGS_FROM}}, {round_date: nights}],
      // a tournament's table decided without play (a no-show's 1001:700, a skipped match) isn't rated
      OR: [{attendance: null}, {attendance: "PRESENT"}],
    },
    orderBy: [{round_date: "asc"}, {round_number: "asc"}, {table_number: "asc"}, {id: "asc"}],
    select: {
      round_date: true,
      team1_wins: true,
      team2_wins: true,
      team1_id: true,
      team2_id: true,
      team1: {select: {teamPlayers: {select: {player_id: true}}}},
      team2: {select: {teamPlayers: {select: {player_id: true}}}},
      roundPlayers: {select: {player_id: true, team_id: true}},
      matches: {select: {player_pair1_score: true, player_pair2_score: true, score_threshold: true, time_expired: true}, orderBy: {id: "asc"}},
    },
  });
  return rounds.map((r) => ({
    night: r.round_date!.toISOString().slice(0, 10),
    teamA: ratedPlayerIds(r.roundPlayers, r.team1_id, r.team1.teamPlayers.map((p) => p.player_id)),
    teamB: ratedPlayerIds(r.roundPlayers, r.team2_id, r.team2.teamPlayers.map((p) => p.player_id)),
    matches: r.matches,
    wins: [r.team1_wins, r.team2_wins],
  }));
}

// The current league night's ratings (Glicko-2, see rating/glicko2.ts): its rated rounds form one rating period, each
// match a game, and count from every player's rating as the night began (RatingNightStart). Runs whenever a round closes
// or a counted result changes. Nights that are over (from 08:00, NIGHT_ENDS_AT_HOUR) are locked: neither their history nor
// anyone's rating from them is calculated again, so a correction of one changes the standings only (DECISIONS 231).
export async function replayRatings(tx: Prisma.TransactionClient, now = new Date()) {
  await lockRatings(tx);

  const night = leagueNight(now);
  const rated = await loadRatedRounds(tx, {equals: night});
  // nothing was rated tonight, and nothing is: a change of an earlier night
  if (rated.length === 0) {
    const counted = (await tx.ratingNightStart.count({where: {night}})) + (await tx.playerRatingHistory.count({where: {night}}));
    if (counted === 0) return;
  }

  // The night's first rated round: the ratings of now are the ones it began with. A player who came since is added.
  // Tonight's change is taken off for a night already being rated when this table came (the release of DECISIONS 231).
  await tx.ratingNightStart.deleteMany({where: {night: {not: night}}});
  await tx.$executeRaw`
      INSERT INTO "RatingNightStart" (player_id, night, rating, rating_deviation, volatility)
      SELECT p.id, ${night}::date, p.rating - COALESCE(h.change, 0), p.rating_deviation, p.volatility
      FROM "Player" p
      LEFT JOIN "PlayerRatingHistory" h ON h.player_id = p.id AND h.night = ${night}::date
      ON CONFLICT (player_id) DO NOTHING`;

  const players = await tx.player.findMany({select: {id: true}});
  const start = await tx.ratingNightStart.findMany();
  const {ratings, history} = replaySeason(
    players.map((p) => p.id),
    rated,
    new Map(start.map((s) => [s.player_id, {rating: s.rating, rd: s.rating_deviation, vol: s.volatility}]))
  );
  await writeRatings(tx, ratings, history, {equals: night});
}

// Writes these ratings, and the history of these nights: only the rows that differ from what is stored
export async function writeRatings(tx: Prisma.TransactionClient, ratings: ReadonlyMap<number, PlayerRating>, history: NightRating[], nights: Prisma.DateTimeFilter) {
  const players = await tx.player.findMany({select: {id: true, rating: true, rating_deviation: true, volatility: true}});
  const update = changedRatings(players.map((p) => ({id: p.id, rating: p.rating, rd: p.rating_deviation, vol: p.volatility})), ratings);
  for (let i = 0; i < update.length; i += 1000) {
    const rows = update.slice(i, i + 1000).map((r) => Prisma.sql`(${r.id}::int, ${r.rating}::int, ${r.rd}::float8, ${r.vol}::float8)`);
    await tx.$executeRaw`
        UPDATE "Player" AS p
        SET rating = v.rating, rating_deviation = v.rd, volatility = v.vol
        FROM (VALUES ${Prisma.join(rows)}) AS v(id, rating, rd, vol)
        WHERE p.id = v.id`;
  }

  const stored = await tx.playerRatingHistory.findMany({where: {night: nights}});
  const {remove, write} = historyChanges(
    stored.map((h) => ({
      playerId: h.player_id,
      night: h.night.toISOString().slice(0, 10),
      rating: h.rating,
      rd: h.rating_deviation,
      change: h.change,
      rounds: h.rounds,
    })),
    history
  );
  for (let i = 0; i < remove.length; i += 1000) {
    const keys = remove.slice(i, i + 1000).map((h) => Prisma.sql`(${h.playerId}::int, ${h.night}::date)`);
    await tx.$executeRaw`
        DELETE FROM "PlayerRatingHistory" AS h
        USING (VALUES ${Prisma.join(keys)}) AS v(player_id, night)
        WHERE h.player_id = v.player_id AND h.night = v.night`;
  }
  for (let i = 0; i < write.length; i += 1000) {
    const rows = write.slice(i, i + 1000).map((h) =>
      Prisma.sql`(${h.playerId}::int, ${h.night}::date, ${h.rating}::int, ${h.rd}::float8, ${h.change}::int, ${h.rounds}::int)`
    );
    await tx.$executeRaw`
        INSERT INTO "PlayerRatingHistory" (player_id, night, rating, rating_deviation, change, rounds)
        VALUES ${Prisma.join(rows)}
        ON CONFLICT (player_id, night) DO UPDATE
        SET rating = EXCLUDED.rating, rating_deviation = EXCLUDED.rating_deviation, change = EXCLUDED.change,
            rounds = EXCLUDED.rounds`;
  }
}

// A round whose result counts for ratings: closed, without a bye, and played (not a no-show or a skipped match)
export function isRatedRound(r: {open: boolean; team1_id: number; team2_id: number; attendance?: string | null}) {
  return !r.open && !isByeTeam(r.team1_id) && !isByeTeam(r.team2_id) && (r.attendance == null || r.attendance === "PRESENT");
}
