// Bela blok's rules of play (REDESIGN_PLAN.md package 5): a hand ("igra") is scored with the league's own helpers
// (_lib/bela/scoring.ts), a partija runs to its serija's target, and a serija counts the partije each side won.
// Framework free: the server saves what these say, the screens and a guest's phone draw from the same functions.

import {zvanjaChoices} from "@/app/_lib/bela/declarations";
import {computeHandTotals, gamePointsError, matchWinner, type Side} from "@/app/_lib/bela/scoring";

export const BLOK_TARGETS = [501, 701, 1001] as const;
export type BlokTarget = (typeof BLOK_TARGETS)[number];
export const DEFAULT_TARGET: BlokTarget = 1001;

export const isBlokTarget = (n: unknown): n is BlokTarget => BLOK_TARGETS.includes(n as BlokTarget);

export type Pair<T> = [T, T];

// A hand as Upis igre enters it: each side's game points (162 together, or 252 : 0 for a štiglja), the zvanja each
// side called by their points, and who called trumps
export type BlokHandInput = {
  gamePoints: Pair<number>;
  zvanja: Pair<number[]>;
  caller: Side;
  stiglja: boolean;
};

// The hand with what it counts: each side's total (pad and štiglja applied) and whether the caller passed
export type BlokHand = BlokHandInput & {totals: Pair<number>; pass: boolean};

export const SAMO_BELA_ERROR = "Igra se samo s belom: upisuje se samo bela (20).";
export const ONE_BELA_ERROR = "Bela se u igri zove samo jednom.";
export const ZVANJE_ERROR = "Zvanje može biti 20, 50, 100, 150 ili 200.";
const CALLER_ERROR = "Odaberi tko je zvao.";

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

// Why the hand can't be saved, or null. declarations false is Samo Bela: only one bela (20) in a hand, as a
// tournament "bez zvanja" (validateResult.ts declarationsError).
export function blokHandError(hand: BlokHandInput, declarations: boolean): string | null {
  if (hand.caller !== 1 && hand.caller !== 2) return CALLER_ERROR;
  const points = gamePointsError(hand.gamePoints[0], hand.gamePoints[1], hand.stiglja);
  if (points) return points;
  const all = [...hand.zvanja[0], ...hand.zvanja[1]];
  const allowed: readonly number[] = zvanjaChoices(true);
  if (all.some((v) => !allowed.includes(v))) return ZVANJE_ERROR;
  if (!declarations) {
    if (all.some((v) => !zvanjaChoices(false).includes(v as 20))) return SAMO_BELA_ERROR;
    if (all.length > 1) return ONE_BELA_ERROR;
  }
  return null;
}

// The hand's totals by the league's rule (computeHandTotals): a caller with no more than the others falls (pad) and
// the others take 162 and every zvanje; a štiglja takes 252 and every zvanje
export function scoreHand(hand: BlokHandInput): BlokHand {
  const t = computeHandTotals({
    gamePoints1: hand.gamePoints[0],
    gamePoints2: hand.gamePoints[1],
    announcementPoints1: sum(hand.zvanja[0]),
    announcementPoints2: sum(hand.zvanja[1]),
    trumpCaller: hand.caller,
    completeVictory: hand.stiglja,
  });
  return {...hand, totals: [t.totalPoints1, t.totalPoints2], pass: t.pass};
}

export const zvanjaPoints = (zvanja: number[]) => sum(zvanja);

// A partija's score: its hands added up
export function gameScore(hands: {totals: Pair<number>}[]): Pair<number> {
  return hands.reduce<Pair<number>>((s, h) => [s[0] + h.totals[0], s[1] + h.totals[1]], [0, 0]);
}

// Who won the partija by its score (1 or 2), or null while it is still played: a side reached the target and the two
// differ (matchWinner, as at a league table; level scores play on)
export function gameWinner(score: Pair<number>, target: number): Side | null {
  return matchWinner(score[0], score[1], target);
}

// The win screen's numbers (canvas BlokKraj, answer 20), per side: the zvanja it called (points), Padovi (hands it
// called and fell), Rušenja (hands the other side called and fell: it knocked them down, so one side's Rušenja are the
// other's Padovi), Zvao adut (hands it called) and Štiglje (hands it took whole)
export type SideStats = {zvanja: number; padovi: number; rusenja: number; zvaoAdut: number; stiglje: number};
export const NO_STATS: SideStats = {zvanja: 0, padovi: 0, rusenja: 0, zvaoAdut: 0, stiglje: 0};

export function handStats(hands: BlokHand[]): Pair<SideStats> {
  const side = (s: 0 | 1): SideStats => {
    const me = (s + 1) as Side;
    return hands.reduce<SideStats>(
      (acc, h) => ({
        zvanja: acc.zvanja + sum(h.zvanja[s]),
        padovi: acc.padovi + (h.caller === me && !h.pass ? 1 : 0),
        rusenja: acc.rusenja + (h.caller !== me && !h.pass ? 1 : 0),
        zvaoAdut: acc.zvaoAdut + (h.caller === me ? 1 : 0),
        stiglje: acc.stiglje + (h.stiglja && h.gamePoints[s] > 0 ? 1 : 0),
      }),
      NO_STATS
    );
  };
  return [side(0), side(1)];
}

export function addStats(a: Pair<SideStats>, b: Pair<SideStats>): Pair<SideStats> {
  const add = (x: SideStats, y: SideStats): SideStats => ({
    zvanja: x.zvanja + y.zvanja,
    padovi: x.padovi + y.padovi,
    rusenja: x.rusenja + y.rusenja,
    zvaoAdut: x.zvaoAdut + y.zvaoAdut,
    stiglje: x.stiglje + y.stiglje,
  });
  return [add(a[0], b[0]), add(a[1], b[1])];
}

// A serija's standing over its finished partije: the partije each side won (the tally, "7 : 5") and the points each
// scored in them ("10 438"). An unfinished partija doesn't count yet.
export type Tally = {wins: Pair<number>; points: Pair<number>; games: number};

export function seriesTally(games: {winner: Side | null; score: Pair<number>}[]): Tally {
  return games.reduce<Tally>(
    (t, g) =>
      g.winner == null
        ? t
        : {
            wins: [t.wins[0] + (g.winner === 1 ? 1 : 0), t.wins[1] + (g.winner === 2 ? 1 : 0)],
            points: [t.points[0] + g.score[0], t.points[1] + g.score[1]],
            games: t.games + 1,
          },
    {wins: [0, 0], points: [0, 0], games: 0}
  );
}

// The tally after each finished partija, in the order they were finished (Povijest: "4 : 4" after the partija)
export function tallyAfterEach<G extends {winner: Side | null}>(games: G[]): {game: G; tally: Pair<number>}[] {
  let w1 = 0;
  let w2 = 0;
  return games
    .filter((g) => g.winner != null)
    .map((game) => {
      if (game.winner === 1) w1 += 1;
      else w2 += 1;
      return {game, tally: [w1, w2] as Pair<number>};
    });
}

// Flips a side's numbers for a viewer on side 2 (the viewer's own side is always on the left, in green, as at a
// league table)
export function forSide<T>(pair: Pair<T>, viewerSide: Side): Pair<T> {
  return viewerSide === 1 ? pair : [pair[1], pair[0]];
}
