import {BelaResultCreateRequest} from "@/app/_interfaces/belaResult";
import {announcementsError, computeHandTotals, gamePointsError, sumAnnouncements} from "@/app/_lib/bela/scoring";

export class InvalidResultError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidResultError";
  }
}

// The admin's change of a finished match would leave it without a winner: not an error, a warning the admin confirms
// (the scorepad sends the change again with allow_no_winner=1). The API answers it with 409 and code "no_winner".
export class NoWinnerWarning extends InvalidResultError {
  constructor(message: string) {
    super(message);
    this.name = "NoWinnerWarning";
  }
}

export const NO_WINNER_CODE = "no_winner";

// A hand was saved from another phone at the table while this one was entering its own (the request's expected_hands
// doesn't match the hands the match holds): not an error, a question for the player (the wizard asks and sends the
// same hand again without expected_hands). The API answers it with 409 and code "hands_changed".
export class HandsChangedWarning extends InvalidResultError {
  constructor(message: string, readonly hands: number) {
    super(message);
    this.name = "HandsChangedWarning";
  }
}

export const HANDS_CHANGED_CODE = "hands_changed";
export const HANDS_CHANGED = "Igra je u međuvremenu upisana s druge naprave. Je li ovo nova igra?";

export const BELA_ONLY_ERROR = "Ovaj turnir se igra bez zvanja: upisuje se samo bela (20).";
export const ONE_BELA_ERROR = "Bela se u igri zove samo jednom.";

// A table of a tournament "bez zvanja" (Round.declarations false) takes no zvanja but bela, the king and queen of
// trumps (20), which only one team can have in a hand. Null when the announcements are fine.
export function declarationsError(declarations: boolean, announcements: {announcement_type?: string}[] | undefined): string | null {
  if (declarations) return null;
  const list = announcements ?? [];
  if (list.some((a) => a.announcement_type !== "TWENTY")) return BELA_ONLY_ERROR;
  if (list.length > 1) return ONE_BELA_ERROR;
  return null;
}

// Checks a hand sent by the client and returns it with the announcement points, totals and pass flag
// recomputed on the server, so a buggy or tampered client can't store totals that don't follow the rules.
export function normalizeBelaResult(belaResult: BelaResultCreateRequest): BelaResultCreateRequest {
  const gameError = gamePointsError(
    belaResult.player_pair1_game_points,
    belaResult.player_pair2_game_points,
    belaResult.complete_victory,
  );
  if (gameError) {
    throw new InvalidResultError(gameError);
  }

  const announcements = belaResult.announcements ?? [];
  const zvanjaError = announcementsError(announcements);
  if (zvanjaError) {
    throw new InvalidResultError(zvanjaError);
  }
  const announcementPoints1 = sumAnnouncements(announcements, 1);
  const announcementPoints2 = sumAnnouncements(announcements, 2);
  if (
    announcementPoints1 !== belaResult.player_pair1_announcement_points ||
    announcementPoints2 !== belaResult.player_pair2_announcement_points
  ) {
    throw new InvalidResultError("Bodovi zvanja ne odgovaraju upisanim zvanjima.");
  }

  const totals = computeHandTotals({
    gamePoints1: belaResult.player_pair1_game_points,
    gamePoints2: belaResult.player_pair2_game_points,
    announcementPoints1,
    announcementPoints2,
    trumpCaller: belaResult.trump_caller_team,
    completeVictory: belaResult.complete_victory,
  });

  return {
    ...belaResult,
    announcements,
    player_pair1_total_points: totals.totalPoints1,
    player_pair2_total_points: totals.totalPoints2,
    pass: totals.pass,
  };
}
