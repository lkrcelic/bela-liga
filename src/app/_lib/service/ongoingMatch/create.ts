import {prisma} from "@/app/_lib/prisma";
import {OngoingMatch} from "@prisma/client";
import {CreateOngoingMatchRequest} from "@/app/_interfaces/match";
import {InvalidResultError} from "@/app/_lib/validation/validateResult";
import {lockRound, roundPlayedMessage} from "@/app/_lib/service/round/finish";
import {ROUND_NOT_PUBLISHED} from "@/app/_lib/roundStatus";
import {matchClock} from "@/app/_lib/service/match/timeLimit";
import {DEFAULT_MATCH_THRESHOLD} from "@/app/_lib/bela/scoring";

export async function createOngoingMatch(createRequest: CreateOngoingMatchRequest): Promise<OngoingMatch> {
    return prisma.$transaction(async (tx) => {
        // The round lock makes simultaneous "Start Game" taps from several phones end up in the same match
        const round = await lockRound(tx, createRequest.round_id);
        if (!round) {
            throw new InvalidResultError("Runda ne postoji.");
        }
        // nobody plays a round before it is published
        if (round.status !== "PUBLISHED") {
            throw new InvalidResultError(ROUND_NOT_PUBLISHED);
        }

        const existingOngoingMatch = await tx.ongoingMatch.findFirst({
            where: {round_id: createRequest.round_id},
            orderBy: {id: "desc"},
        });
        if (existingOngoingMatch) {
            return existingOngoingMatch;
        }

        if (!round.open) {
            throw new InvalidResultError("Ova runda je već završena.");
        }
        const playedMatches = await tx.match.count({where: {round_id: createRequest.round_id}});
        if (playedMatches >= round.matches_per_round) {
            throw new InvalidResultError(roundPlayedMessage(round.matches_per_round));
        }

        // set here rather than by the columns' CURRENT_DATE / CURRENT_TIME defaults, which use the database's time
        // zone while both are read back as UTC (after local midnight the date would be a day off)
        const now = new Date();
        // Vrijeme partije counts from here: the players were just confirmed (Tko igra · Započni igru)
        const ongoingMatch = await tx.ongoingMatch.create({
            // the threshold is never the client's: a match is played to 1001 (issue 140)
            data: {round_id: createRequest.round_id, score_threshold: DEFAULT_MATCH_THRESHOLD, match_date: now, start_time: now, ...(await matchClock(tx, createRequest.round_id, now))},
        });

        await tx.round.update({
            where: {id: createRequest.round_id},
            data: {active: true},
        });

        return ongoingMatch;
    });
}
