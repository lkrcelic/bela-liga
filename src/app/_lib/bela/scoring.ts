// Bela hand scoring rules, shared by the result store (what the players see) and the API (what gets saved).
// Keep this file free of framework imports so it can be used on both sides and tested on its own.

import {timeWinner} from "@/app/_lib/gameTime";

export const HAND_POINTS = 162;
export const COMPLETE_VICTORY_POINTS = 252;

export const ANNOUNCEMENT_POINTS = {
  TWENTY: 20,
  FIFTY: 50,
  ONE_HUNDRED: 100,
  ONE_HUNDRED_FIFTY: 150,
  TWO_HUNDRED: 200,
} as const;

export type AnnouncementName = keyof typeof ANNOUNCEMENT_POINTS;
export type Side = 1 | 2;

// The cards a zvanje takes: a 20 three, the others four. A team's two players hold 16 cards, so its zvanja in a hand
// can't take more (the scorepads stop there too: announcementStore, adminEntry).
export const ANNOUNCEMENT_CARDS: Record<AnnouncementName, number> = {
  TWENTY: 3,
  FIFTY: 4,
  ONE_HUNDRED: 4,
  ONE_HUNDRED_FIFTY: 4,
  TWO_HUNDRED: 4,
};
export const MAX_TEAM_ANNOUNCEMENT_CARDS = 16;
export const TOO_MANY_ANNOUNCEMENTS_ERROR = "Ekipa ne može imati toliko zvanja u jednoj igri.";

// Null when each team's zvanja fit in its 16 cards, else the error to show
export function announcementsError(announcements: {team?: Side; announcement_type?: AnnouncementName}[]): string | null {
  for (const team of [1, 2] as const) {
    const cards = announcements
      .filter((a) => a.team === team)
      .reduce((sum, a) => sum + (a.announcement_type ? ANNOUNCEMENT_CARDS[a.announcement_type] : 0), 0);
    if (cards > MAX_TEAM_ANNOUNCEMENT_CARDS) return TOO_MANY_ANNOUNCEMENTS_ERROR;
  }
  return null;
}

export type HandInput = {
  gamePoints1: number;
  gamePoints2: number;
  announcementPoints1: number;
  announcementPoints2: number;
  trumpCaller: Side;
  completeVictory: boolean;
};

export type HandTotals = {
  totalPoints1: number;
  totalPoints2: number;
  // false when the calling team failed its contract (pad)
  pass: boolean;
};

export function computeHandTotals(hand: HandInput): HandTotals {
  const allAnnouncements = hand.announcementPoints1 + hand.announcementPoints2;

  if (hand.completeVictory) {
    // Štiglja: the team that took every trick gets 252 plus all announcements
    if (hand.gamePoints1 === COMPLETE_VICTORY_POINTS) {
      return {totalPoints1: COMPLETE_VICTORY_POINTS + allAnnouncements, totalPoints2: 0, pass: true};
    }
    return {totalPoints1: 0, totalPoints2: COMPLETE_VICTORY_POINTS + allAnnouncements, pass: true};
  }

  const total1 = hand.gamePoints1 + hand.announcementPoints1;
  const total2 = hand.gamePoints2 + hand.announcementPoints2;

  // Pad: the calling team must score more than the other team, otherwise the other team takes everything
  if (hand.trumpCaller === 1 && total1 <= total2) {
    return {totalPoints1: 0, totalPoints2: HAND_POINTS + allAnnouncements, pass: false};
  }
  if (hand.trumpCaller === 2 && total2 <= total1) {
    return {totalPoints1: HAND_POINTS + allAnnouncements, totalPoints2: 0, pass: false};
  }
  return {totalPoints1: total1, totalPoints2: total2, pass: true};
}

// The "Σ" line under each team on the points step: the totals Spremi will save (pad and štiglja included) and the
// team that fell, if any. Until the game points are a whole hand (nothing typed yet) or with no caller, it is just
// each team's points plus its zvanja, and nobody has fallen.
export function handPreview(
  hand: Omit<HandInput, "trumpCaller"> & {trumpCaller: Side | null}
): {sums: [number, number]; fell: Side | null} {
  const raw: [number, number] = [hand.gamePoints1 + hand.announcementPoints1, hand.gamePoints2 + hand.announcementPoints2];
  if (hand.trumpCaller == null || gamePointsError(hand.gamePoints1, hand.gamePoints2, hand.completeVictory)) {
    return {sums: raw, fell: null};
  }
  const totals = computeHandTotals({...hand, trumpCaller: hand.trumpCaller});
  return {sums: [totals.totalPoints1, totals.totalPoints2], fell: totals.pass ? null : hand.trumpCaller};
}

export function sumAnnouncements(announcements: {team?: Side; announcement_type?: AnnouncementName}[], team: Side): number {
  return announcements
    .filter((a) => a.team === team)
    .reduce((sum, a) => sum + ANNOUNCEMENT_POINTS[a.announcement_type], 0);
}

// Returns a reason the game points can't be right, or null when they are fine.
export function gamePointsError(gamePoints1: number, gamePoints2: number, completeVictory: boolean): string | null {
  if (completeVictory) {
    const oneSideTookAll =
      (gamePoints1 === COMPLETE_VICTORY_POINTS && gamePoints2 === 0) ||
      (gamePoints2 === COMPLETE_VICTORY_POINTS && gamePoints1 === 0);
    return oneSideTookAll ? null : `Štiglja mora biti ${COMPLETE_VICTORY_POINTS} : 0.`;
  }
  if (gamePoints1 < 0 || gamePoints2 < 0) {
    return "Bodovi igre ne mogu biti negativni.";
  }
  if (gamePoints1 + gamePoints2 !== HAND_POINTS) {
    return `Bodovi igre moraju zajedno biti ${HAND_POINTS}.`;
  }
  return null;
}

// The points a match is played to when its row has no score_threshold of its own.
export const DEFAULT_MATCH_THRESHOLD = 1001;

// A match is over once a team reaches the threshold and the two scores differ.
export function matchWinner(score1: number, score2: number, threshold: number): Side | null {
  if (score1 === score2) return null;
  if (score1 < threshold && score2 < threshold) return null;
  return score1 > score2 ? 1 : 2;
}

export type FinishedScore = {player_pair1_score: number; player_pair2_score: number; score_threshold: number | null; time_expired: boolean};

// The winner of a finished match: the team over the threshold with more points, or for one closed by Vrijeme partije
// the team with more points. The table's wins, the standings and the ratings all go by it.
export function finishedMatchWinner(m: FinishedScore): Side | null {
  return m.time_expired
    ? timeWinner(m.player_pair1_score, m.player_pair2_score)
    : matchWinner(m.player_pair1_score, m.player_pair2_score, m.score_threshold ?? DEFAULT_MATCH_THRESHOLD);
}
