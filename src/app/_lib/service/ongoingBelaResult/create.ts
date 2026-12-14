import {BelaResultCreateRequest} from "@/app/_interfaces/belaResult";
import {prisma} from "@/app/_lib/prisma";
import {transformBelaResult} from "@/app/_lib/helpers/databaseHelpers";
import {declarationsError, HANDS_CHANGED, HandsChangedWarning, InvalidResultError, normalizeBelaResult} from "@/app/_lib/validation/validateResult";
import {DEFAULT_MATCH_THRESHOLD, matchWinner} from "@/app/_lib/bela/scoring";
import {closesAfterHand, handTiming} from "@/app/_lib/gameTime";
import {closeByTime} from "@/app/_lib/service/match/timeLimit";

export const TIME_UP = "Vrijeme partije je isteklo. Partija se zatvara s upisanim rezultatom.";

// Saves a hand and adds it to the match score in one transaction, so the score can't drift from the hands.
// `normalize` checks the hand and recomputes its totals (an admin's manual hand uses its own rule).
// Vrijeme partije: after the deadline a player's hand is taken only when the score is level (one more hand); the match
// is then closed by time unless the score is still level. An admin's hands don't depend on the time. Answers the new
// hand's id (the board scrolls to it and animates it) and whether the hand closed the match.
// `expected_hands`: how many hands the phone's board held when the entry was opened. Several phones follow the same
// match, so if another one saved a hand meanwhile the two may be the same hand entered twice — the save is held back
// (HandsChangedWarning) and the phone asks the player. Counted inside the lock, so two saves at once can't both pass.
export async function createBelaResult(
    resultData: BelaResultCreateRequest,
    normalize: (r: BelaResultCreateRequest) => BelaResultCreateRequest = normalizeBelaResult,
    {admin = false}: {admin?: boolean} = {},
): Promise<{result_id: number; closed: boolean}> {
    const result = normalize(resultData);

    const {result_id, closeNow} = await prisma.$transaction(async (tx) => {
        // Lock the match row so two phones saving at the same time are applied one after the other
        const [match] = await tx.$queryRaw<{player_pair1_score: number, player_pair2_score: number, score_threshold: number | null, declarations: boolean | null, ends_at: Date | null}[]>`
            SELECT om.player_pair1_score, om.player_pair2_score, om.score_threshold, r.declarations, om.ends_at
            FROM "OngoingMatch" om LEFT JOIN "Round" r ON r.id = om.round_id
            WHERE om.id = ${result.match_id} FOR UPDATE OF om`;
        if (!match) {
            throw new InvalidResultError("Ovaj meč je već završen.");
        }
        if (matchWinner(match.player_pair1_score, match.player_pair2_score, match.score_threshold ?? DEFAULT_MATCH_THRESHOLD) !== null) {
            throw new InvalidResultError("Meč je gotov – završi ga umjesto da dodaješ igru.");
        }
        if (result.expected_hands != null) {
            const hands = await tx.ongoingBelaResult.count({where: {match_id: result.match_id}});
            if (hands !== result.expected_hands) throw new HandsChangedWarning(HANDS_CHANGED, hands);
        }
        const zvanja = declarationsError(match.declarations ?? true, result.announcements);
        if (zvanja) throw new InvalidResultError(zvanja);

        const timing = admin
            ? "on_time"
            : handTiming({now: new Date(), endsAt: match.ends_at, tied: match.player_pair1_score === match.player_pair2_score});
        if (timing === "too_late") throw new InvalidResultError(TIME_UP);

        const created = await tx.ongoingBelaResult.create({data: transformBelaResult(result), select: {result_id: true}});
        await tx.ongoingMatch.update({
            where: {id: result.match_id},
            data: {
                player_pair1_score: {increment: result.player_pair1_total_points},
                player_pair2_score: {increment: result.player_pair2_total_points},
            },
        });
        const tied = match.player_pair1_score + result.player_pair1_total_points === match.player_pair2_score + result.player_pair2_total_points;
        return {result_id: created.result_id, closeNow: closesAfterHand(timing, tied)};
    });

    // the extra hand after the time: the match ends with it (the next match or the table's result follows, as after Završi meč)
    if (closeNow) await closeByTime(result.match_id);
    return {result_id, closed: closeNow};
}
