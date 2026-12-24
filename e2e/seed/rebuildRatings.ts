import type {Prisma} from "@prisma/client";
import {leagueNight} from "@/app/_lib/dates";
import {replaySeason} from "@/app/_lib/rating/season";
import {loadRatedRounds, lockRatings, replayRatings, writeRatings} from "@/app/_lib/service/admin/recalc";

// Every rating from scratch, for the generated world only, whose past nights are written in bulk: each player starts at the
// default and every past night is rated in order, then tonight as the app does it. The app itself never calculates an
// earlier night again (DECISIONS 231), so nothing in src/ may do this.
export async function rebuildRatings(tx: Prisma.TransactionClient) {
  await lockRatings(tx);
  const earlier = {lt: leagueNight()};
  const players = await tx.player.findMany({select: {id: true}});
  const {ratings, history} = replaySeason(players.map((p) => p.id), await loadRatedRounds(tx, earlier));
  await tx.ratingNightStart.deleteMany();
  await tx.playerRatingHistory.deleteMany({where: {night: leagueNight()}});
  await writeRatings(tx, ratings, history, earlier);
  await replayRatings(tx);
}
