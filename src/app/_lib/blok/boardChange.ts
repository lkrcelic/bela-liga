// Bela blok's scorepad after Upis igre, as the league's: what the board showed before the hand entry was opened, so the
// totals count up from it and the new or corrected hand's row is animated. Pure; the scorepad keeps the memory.

import type {Side} from "@/app/_lib/bela/scoring";
import {forSide, type Pair} from "./rules";

export type BoardState = {score: Pair<number>; hands: {id: number; totals: Pair<number>}[]};
export type BoardChange = {
  // the totals the count-up starts from, the viewer's side first (as the board draws them)
  from: Pair<number>;
  // the hand whose row slides in (the last one, when it is new)
  added: number | null;
  // the hand whose row flashes (corrected)
  changed: number | null;
};

// null: nothing to animate (the board opened for the first time, an empty partija, or nothing changed)
export function boardChange(before: BoardState | undefined, now: BoardState, viewerSide: Side): BoardChange | null {
  if (!before || now.hands.length === 0) return null;
  const old = new Map(before.hands.map((h) => [h.id, h.totals]));
  const last = now.hands[now.hands.length - 1];
  const added = old.has(last.id) ? null : last.id;
  const changed = now.hands.find((h) => {
    const was = old.get(h.id);
    return was != null && (was[0] !== h.totals[0] || was[1] !== h.totals[1]);
  });
  if (added == null && !changed) return null;
  return {from: forSide(before.score, viewerSide), added, changed: changed?.id ?? null};
}
