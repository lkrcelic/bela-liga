// Playoff s repasažom played Kolo by Kolo through its logic (tournamentRepechage.ts), for the unit tests of its logic
// and its screens: the stronger team (the lower id) wins unless a test says otherwise, every team pays unless it says
// otherwise; upTo stops after that Kolo is played (and paid for), before the next one is made.
import assert from "node:assert/strict";
import {BYE_TEAM_ID, isByeTeam} from "@/app/_lib/bye";
import {firstPlayoffTables, majority, seedsOfFirstRound} from "@/app/_lib/tournamentStages";
import {BracketTable, nextBracketTables, PlannedBracketTable, repechageKolos, repechageOffer, RepechageTournament} from "@/app/_lib/tournamentRepechage";

export const BYE = BYE_TEAM_ID;

// Repasaž do counted from the final, as the form stores it
export const UNTIL = {finale: 0, "1/2": 1, "1/4": 2, "1/8": 3} as const;

export const tournament = (size: number | null, until: keyof typeof UNTIL, {extra = false, bestOf = [1, 1, 3, 3, 5], own}: {extra?: boolean; bestOf?: number[]; own?: number[]} = {}): RepechageTournament => ({
  format: "PLAYOFF",
  playoff_size: size,
  repechage: true,
  playoff_best_of: bestOf,
  third_place_best_of: null,
  rounds: 0,
  repechage_until: UNTIL[until],
  extra_life: extra,
  repechage_best_of: own ?? (extra ? [3, 5, 7, 9] : [3, 5, 7]),
});

export const names = (t: RepechageTournament) => repechageKolos(t).map((k) => k.name);

// ---------- a whole tournament, Kolo by Kolo ----------

export type Play = {
  // stop after this Kolo is played (and paid for), before the next one is made
  upTo?: number;
  // the winner of a table: the stronger team (the lower id) unless a test says otherwise
  wins?: (x: PlannedBracketTable, kolo: number) => number;
  // whether a team pays for the repasaž it is offered (every team unless a test says otherwise)
  pays?: (team: number, offer: {kolo: number; extraLife: boolean}) => boolean;
  // a team that doesn't come to its table in a Kolo (it loses it, and is out of the tournament)
  absent?: (team: number, kolo: number, repechage: boolean) => boolean;
  // a team that leaves the tournament after a Kolo (Odlazimo between Kolos), after paying for anything it would
  leaves?: (team: number, kolo: number) => boolean;
};

export function run(t: RepechageTournament, teams: number, play: Play = {}) {
  const size = t.playoff_size!;
  const ids = Array.from({length: teams}, (_, i) => i + 1);
  const first = firstPlayoffTables(t, ids, BYE).map((x) => ({...x, repechage: false}));
  const seeds = seedsOfFirstRound(first, size);
  const tables: BracketTable[] = [];
  const paid = new Set<number>();
  const out = new Set<number>();
  const kolos: PlannedBracketTable[][] = [first];
  const last = repechageKolos(t).length;
  let planned: PlannedBracketTable[] = first;
  for (let kolo = 1; ; kolo++) {
    for (const x of planned) {
      const real = [x.team1, x.team2].filter((id) => !isByeTeam(id));
      const gone = real.filter((id) => play.absent?.(id, kolo, x.repechage));
      let winner = real.length === 1 ? real[0] : (play.wins ?? ((p) => Math.min(p.team1, p.team2)))(x, kolo);
      if (gone.length === 1) winner = real.find((id) => id !== gone[0])!;
      for (const id of gone) out.add(id);
      const need = majority(x.matches);
      const won = (id: number) => (real.length === 2 && id === winner ? need : 0);
      tables.push({kolo, slot: x.slot!, repechage: x.repechage, team1: x.team1, team2: x.team2, team1Wins: won(x.team1), team2Wins: won(x.team2), matches: x.matches, decided: true, absent: gone.length > 0 ? gone : undefined});
    }
    for (const id of ids) {
      const offer = repechageOffer(t, tables, id, out);
      if (offer && offer.kolo > kolo && !paid.has(id) && (play.pays?.(id, offer) ?? true)) paid.add(id);
    }
    for (const id of ids) if (play.leaves?.(id, kolo)) out.add(id);
    if (kolo >= last || kolo === play.upTo) break;
    const next = nextBracketTables(t, kolo + 1, tables, seeds, paid, BYE, out);
    assert.ok(next, `Kolo ${kolo + 1} can be made`);
    kolos.push(next);
    planned = next;
  }
  return {tables, paid, out, kolos};
}

