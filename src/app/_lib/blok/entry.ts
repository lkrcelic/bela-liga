// Upis igre (canvas BlokUpisIgre): one screen with the side the keypad types for, who called, the zvanja and the game
// points. The same keys as the league's hand entry (_store/bela/resultStore.ts): a digit is appended to the picked
// side's points and the other side gets the rest of 162; Štiglja gives the picked side 252 and the other 0; X clears
// the points. A 0 typed for the side that didn't call is the caller's štiglja too (typeDigit). Until Tko je zvao is
// picked the zvanja and the keypad are off (entryLocked); a side's box picks the caller then (canvas A5, DECISIONS 126).
// Pure, so the rules are tested without a screen.

import {COMPLETE_VICTORY_POINTS, HAND_POINTS, handPreview, type Side} from "@/app/_lib/bela/scoring";
import {zvanjeBlocked} from "@/app/_lib/bela/declarations";
import {blokHandError, type BlokHandInput, type Pair} from "./rules";

export type HandEntry = {
  gamePoints: Pair<number>;
  zvanja: Pair<number[]>;
  caller: Side | null;
  stiglja: boolean;
  // the side the keypad and the zvanja buttons write to
  active: Side;
  // the next digit starts a new number (after picking a side or opening a saved hand)
  fresh: boolean;
  // the side a 0 was typed for, while it stands: what it means goes by who called (typedZero)
  zero: Side | null;
};

export const CALLER_FIRST = "Prvo odaberi tko je zvao.";

const idx = (s: Side) => (s - 1) as 0 | 1;
const other = (s: Side): Side => (s === 1 ? 2 : 1);

// The zvanja and the keypad take no tap until the caller is picked (the user, 1.12., DECISIONS 123; 7.12., A5,
// DECISIONS 126): these rules leave the entry as it is. Tko je zvao and the sides' boxes are on from the start
export const entryLocked = (e: HandEntry) => e.caller == null;

export function newEntry(active: Side): HandEntry {
  return {gamePoints: [0, 0], zvanja: [[], []], caller: null, stiglja: false, active, fresh: true, zero: null};
}

// a saved hand opened again for a correction
export function entryOf(hand: BlokHandInput, active: Side): HandEntry {
  return {gamePoints: [...hand.gamePoints], zvanja: [[...hand.zvanja[0]], [...hand.zvanja[1]]], caller: hand.caller, stiglja: hand.stiglja, active, fresh: true, zero: null};
}

// A side's box: the side the keypad and the zvanja write to. With no caller yet it also makes that side the caller (A5);
// once there is one, it only switches the side and the caller stays.
export function pickSide(e: HandEntry, side: Side): HandEntry {
  if (entryLocked(e)) return pickCaller(e, side);
  return {...e, active: side, fresh: true};
}

// Tko je zvao. The first pick also moves the keypad to the calling side (no side was picked before it, as on the
// canvas); a later pick changes only the caller, and with it what a typed 0 means (typedZero).
export function pickCaller(e: HandEntry, side: Side): HandEntry {
  if (e.caller == null) return {...e, caller: side, active: side, fresh: true};
  return e.zero == null ? {...e, caller: side} : typedZero({...e, caller: side}, e.zero);
}

// A 0 typed for the side that didn't call: it took no points, so the caller made štiglja (the user, 26.12., DECISIONS
// 232), as the Štiglja key would give the caller; X takes it back. A 0 for the caller is a pad, and 162 typed for the
// caller stays 162 : 0 (the others took a trick worth nothing).
function typedZero(e: HandEntry, side: Side): HandEntry {
  const stiglja = side !== e.caller;
  const rest = stiglja ? COMPLETE_VICTORY_POINTS : HAND_POINTS;
  return {...e, gamePoints: side === 1 ? [0, rest] : [rest, 0], stiglja, fresh: true, zero: side};
}

export function typeDigit(e: HandEntry, digit: number): HandEntry {
  if (entryLocked(e) || e.stiglja) return e;
  const n = (e.fresh ? 0 : e.gamePoints[idx(e.active)]) * 10 + digit;
  if (n > HAND_POINTS) return e;
  if (n === 0) return typedZero(e, e.active);
  const points: Pair<number> = e.active === 1 ? [n, HAND_POINTS - n] : [HAND_POINTS - n, n];
  return {...e, gamePoints: points, fresh: false, zero: null};
}

export function clearPoints(e: HandEntry): HandEntry {
  if (entryLocked(e)) return e;
  return {...e, gamePoints: [0, 0], stiglja: false, fresh: true, zero: null};
}

// Štiglja for the picked side. Asks for the caller first, as the league's entry does (CALLER_FIRST).
export function stiglja(e: HandEntry): HandEntry | {error: string} {
  if (entryLocked(e)) return {error: CALLER_FIRST};
  const points: Pair<number> = e.active === 1 ? [COMPLETE_VICTORY_POINTS, 0] : [0, COMPLETE_VICTORY_POINTS];
  return {...e, gamePoints: points, stiglja: true, fresh: true, zero: null};
}

// how many twenties (bele) the hand holds now, for Samo Bela's one bela a hand
export const twentiesOf = (e: HandEntry) => [...e.zvanja[0], ...e.zvanja[1]].filter((v) => v === 20).length;

export function addZvanje(e: HandEntry, value: number, declarations: boolean): HandEntry {
  if (entryLocked(e) || zvanjeBlocked(declarations, twentiesOf(e))) return e;
  const zvanja: Pair<number[]> = [[...e.zvanja[0]], [...e.zvanja[1]]];
  zvanja[idx(e.active)].push(value);
  return {...e, zvanja};
}

export function clearZvanja(e: HandEntry): HandEntry {
  if (entryLocked(e)) return e;
  const zvanja: Pair<number[]> = [[...e.zvanja[0]], [...e.zvanja[1]]];
  zvanja[idx(e.active)] = [];
  return {...e, zvanja};
}

// how many of each zvanje the side has (the counts on the buttons)
// the zvanja of each side added up (the pill on the sides' boxes)
export function zvanjaSums(e: HandEntry): Pair<number> {
  return [e.zvanja[0].reduce((a, b) => a + b, 0), e.zvanja[1].reduce((a, b) => a + b, 0)];
}

export function zvanjaCounts(e: HandEntry, side: Side): Partial<Record<number, number>> {
  return e.zvanja[idx(side)].reduce<Partial<Record<number, number>>>((c, v) => ({...c, [v]: (c[v] ?? 0) + 1}), {});
}

// the hand as it is saved, or null while it isn't one yet (no caller, no points)
export function entryHand(e: HandEntry): BlokHandInput | null {
  if (e.caller == null) return null;
  if (e.gamePoints[0] === 0 && e.gamePoints[1] === 0) return null;
  return {gamePoints: [...e.gamePoints], zvanja: [[...e.zvanja[0]], [...e.zvanja[1]]], caller: e.caller, stiglja: e.stiglja};
}

// Spremi: the hand, or why it can't be saved yet
export function entryToSave(e: HandEntry, declarations: boolean): {hand: BlokHandInput} | {error: string} {
  if (e.caller == null) return {error: CALLER_FIRST};
  const hand = entryHand(e);
  if (!hand) return {error: "Upiši bodove igre."};
  const error = blokHandError(hand, declarations);
  return error ? {error} : {hand};
}

// The Σ line under each side: what Spremi will save (pad and štiglja applied), the side that falls and the side that
// made štiglja, if any
export function entryPreview(e: HandEntry): {sums: Pair<number>; fell: Side | null; stiglja: Side | null} {
  const z = zvanjaSums(e);
  const p = handPreview({
    gamePoints1: e.gamePoints[0],
    gamePoints2: e.gamePoints[1],
    announcementPoints1: z[0],
    announcementPoints2: z[1],
    trumpCaller: e.caller,
    completeVictory: e.stiglja,
  });
  // Štiglja gives the picked side all the game points and the other none
  const stiglja = e.stiglja ? (e.gamePoints[0] > 0 ? 1 : 2) : null;
  return {sums: p.sums, fell: p.fell, stiglja};
}

// What a side's box says over its total (canvas A6.1, the user 8.12.: "for ukupno add the text pad and štiglja when those
// are the cases"): Pad for the caller who fell, Štiglja for the side that made it, else Ukupno. One word in place of
// Ukupno, because "Ukupno · štiglja" and a total of three digits don't fit the box's strip on a phone.
export function totalLabel(p: {fell: Side | null; stiglja: Side | null}, side: Side): "Ukupno" | "Pad" | "Štiglja" {
  if (p.fell === side) return "Pad";
  if (p.stiglja === side) return "Štiglja";
  return "Ukupno";
}

export {other as otherSide};
