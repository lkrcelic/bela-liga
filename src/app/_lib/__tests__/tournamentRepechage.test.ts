// Playoff s repasažom (DECISIONS 186, package 6 of FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md): its Kolos with the main
// bracket and Repasaž together, the crossing that keeps a team coming into Repasaž from a team it has played, the free
// passes when fewer teams pay, Veliko finale and Revanš, who may buy a repasaž and until when, and the final standings
// (PR8, PR8b).
import assert from "node:assert/strict";
import {test} from "node:test";
import {BYE_TEAM_ID, isByeTeam} from "@/app/_lib/bye";
import {firstPlayoffTables, majority, seedsOfFirstRound} from "@/app/_lib/tournamentStages";
import {
  BracketTable,
  metKey,
  nextBracketTables,
  PlannedBracketTable,
  repechageCut,
  repechageKolos,
  repechageOffer,
  repechageOn,
  repechagePlaces,
  repechagePairs,
  repechagePlan,
  repechageRounds,
  repechageSwitchOf,
  RepechageTournament,
} from "@/app/_lib/tournamentRepechage";

const BYE = BYE_TEAM_ID;

// Repasaž do counted from the final, as the form stores it
const UNTIL = {finale: 0, "1/2": 1, "1/4": 2, "1/8": 3} as const;

const tournament = (size: number | null, until: keyof typeof UNTIL, {extra = false, bestOf = [1, 1, 3, 3, 5], own}: {extra?: boolean; bestOf?: number[]; own?: number[]} = {}): RepechageTournament => ({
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

const names = (t: RepechageTournament) => repechageKolos(t).map((k) => k.name);

// ---------- a whole tournament, Kolo by Kolo ----------

type Play = {
  // the winner of a table: the stronger team (the lower id) unless a test says otherwise
  wins?: (x: PlannedBracketTable, kolo: number) => number;
  // whether a team pays for the repasaž it is offered (every team unless a test says otherwise)
  pays?: (team: number, offer: {kolo: number; extraLife: boolean}) => boolean;
  // a team that doesn't come to its table in a Kolo (it loses it, and is out of the tournament)
  absent?: (team: number, kolo: number, repechage: boolean) => boolean;
  // a team that leaves the tournament after a Kolo (Odlazimo between Kolos), after paying for anything it would
  leaves?: (team: number, kolo: number) => boolean;
};

function run(t: RepechageTournament, teams: number, play: Play = {}) {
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
    if (kolo >= last) break;
    const next = nextBracketTables(t, kolo + 1, tables, seeds, paid, BYE, out);
    assert.ok(next, `Kolo ${kolo + 1} can be made`);
    kolos.push(next);
    planned = next;
  }
  return {tables, paid, out, kolos};
}

const repasazOf = (tables: BracketTable[], kolo: number) => tables.filter((x) => x.kolo === kolo && x.repechage);
const teamsOf = (x: {team1: number; team2: number}) => [x.team1, x.team2].filter((id) => !isByeTeam(id));
const passes = (tables: BracketTable[]) => tables.filter((x) => isByeTeam(x.team2)).map((x) => x.team1);
const winnerOf = (x: BracketTable) => (x.team1Wins > x.team2Wins || isByeTeam(x.team2) ? x.team1 : x.team2);
const loserOf = (x: BracketTable) => (winnerOf(x) === x.team1 ? x.team2 : x.team1);
const lostAt = (tables: BracketTable[], kolo: number) =>
  tables.filter((x) => x.kolo === kolo && !x.repechage).map((x) => (x.team1Wins > x.team2Wins ? x.team2 : x.team1)).filter((id) => !isByeTeam(id));

// a random number in [0, 1) from a seed, so a test sees the same tournament every run
const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
  return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
};

// ---------- the Kolos ----------

test("bracket 16: the main bracket's round w in Kolo w + 1 and Repasaž's round j in Kolo j + 1, Veliko finale after (PR2, PR3)", () => {
  assert.deepEqual(names(tournament(16, "1/2")), [
    "1/8 finala",
    "1/4 finala · Repasaž 1",
    "1/2 finala · Repasaž 2",
    "Finale glavnog · Repasaž 3",
    "Repasaž 4",
    "Finale repasaža",
    "Veliko finale",
  ]);
  assert.deepEqual(names(tournament(16, "finale", {extra: true})), [
    "1/8 finala",
    "1/4 finala · Repasaž 1",
    "1/2 finala · Repasaž 2",
    "Finale glavnog · Repasaž 3",
    "Repasaž 4",
    "Repasaž 5",
    "Finale repasaža",
    "Veliko finale",
    "Revanš",
  ]);
  // Revanš only with Ekstra život
  assert.equal(names(tournament(16, "finale")).at(-1), "Veliko finale");
  // a Kolo with a main round plays its games, both brackets; the rest their own: Repasaž alone 3, its final 5, Veliko
  // finale 7
  assert.deepEqual(
    repechageKolos(tournament(16, "1/2")).map((k) => k.bestOf),
    [1, 3, 3, 5, 3, 5, 7]
  );
  // its rounds' places when every loser pays, and the main round whose losers come into each
  assert.deepEqual(
    repechageRounds(16, 2).map((r) => [r.places, r.entry]),
    [[4, 0], [4, 1], [2, null], [2, 2], [1, null]]
  );
});

test("Repasaž has cut + R − 1 rounds, Finale repasaža last, Veliko finale after it (brackets 4, 8, 32)", () => {
  assert.deepEqual(names(tournament(4, "1/2")), ["1/2 finala", "Finale glavnog · Finale repasaža", "Veliko finale"]);
  assert.deepEqual(names(tournament(4, "finale")), ["1/2 finala", "Finale glavnog · Repasaž 1", "Finale repasaža", "Veliko finale"]);
  assert.deepEqual(names(tournament(8, "finale", {extra: true})), [
    "1/4 finala",
    "1/2 finala · Repasaž 1",
    "Finale glavnog · Repasaž 2",
    "Repasaž 3",
    "Finale repasaža",
    "Veliko finale",
    "Revanš",
  ]);
  assert.deepEqual(names(tournament(32, "1/4")), [
    "1/16 finala",
    "1/8 finala · Repasaž 1",
    "1/4 finala · Repasaž 2",
    "1/2 finala · Repasaž 3",
    "Finale glavnog · Repasaž 4",
    "Repasaž 5",
    "Finale repasaža",
    "Veliko finale",
  ]);
  assert.deepEqual(
    repechageRounds(32, 2).map((r) => r.places),
    [8, 8, 4, 4, 2, 1]
  );
});

test("Finale repasaža in the Kolo of the main final plays that Kolo's games (the user, 19.12.)", () => {
  const t = tournament(4, "1/2", {bestOf: [1, 1, 1, 3, 5], own: [1, 7, 9]});
  const kolo2 = repechageKolos(t)[1];
  assert.equal(kolo2.repasaz?.name, "Finale repasaža");
  assert.equal(kolo2.bestOf, 5);
  const {tables} = run(t, 4);
  assert.deepEqual(
    tables.filter((x) => x.kolo === 2).map((x) => [x.repechage, x.matches]),
    [[false, 5], [true, 5]]
  );
  // Veliko finale its own
  assert.deepEqual(tables.filter((x) => x.kolo === 3).map((x) => x.matches), [9]);
});

test("Repasaž do a round the bracket doesn't have: no repasaž, nobody buys one, the main final gives 1st and 2nd (the user, 19.12.)", () => {
  const t = tournament(8, "1/8");
  assert.equal(repechageCut(8, UNTIL["1/8"]), -1);
  assert.equal(repechageOn(t), false);
  assert.deepEqual(repechageKolos(t), []);
  assert.equal(repechagePlan(t, 6), null);
  assert.ok(repechagePlan(t, 9), "bracket 16 has the 1/8 finala");
  const tables: BracketTable[] = [{kolo: 1, slot: 1, repechage: false, team1: 1, team2: 2, team1Wins: 1, team2Wins: 0, matches: 1, decided: true}];
  assert.equal(repechageOffer(t, tables, 2), null);
  // bracket 4 with Repasaž do 1/4: the final gives 1st and 2nd, the 1/2 finala's losers share 3rd
  const four = tournament(4, "1/4");
  const row = (kolo: number, slot: number, team1: number, team2: number): BracketTable => ({kolo, slot, repechage: false, team1, team2, team1Wins: 1, team2Wins: 0, matches: 1, decided: true});
  const played = [row(1, 1, 1, 4), row(1, 2, 2, 3), row(2, 1, 1, 2)];
  assert.deepEqual(
    repechagePlaces(four, played, new Set())!.map((g) => [g.place, [...g.teams].sort((a, b) => a - b)]),
    [[1, [1]], [2, [2]], [3, [3, 4]]]
  );
});

test("Vremenska simulacija: every loser buys a repasaž, and Repasaž 1 has fewer teams when the bracket has free passes", () => {
  const t = tournament(null, "1/2");
  const plan = repechagePlan(t, 16)!;
  assert.equal(plan.size, 16);
  assert.deepEqual(
    plan.kolos.map((k) => [k.main?.tables ?? 0, k.repasaz?.tables ?? 0, k.repasaz?.byes ?? 0]),
    [[8, 0, 0], [4, 4, 0], [2, 4, 0], [1, 2, 0], [0, 2, 0], [0, 1, 0], [0, 0, 0]]
  );
  // 13 teams: 3 free passes in the 1/8 finala, so 5 losers: 2 tables and a free pass in Repasaž 1, then 3 + 4 = 7 in
  // Repasaž 2: 3 tables and a free pass
  const thirteen = repechagePlan(t, 13)!;
  assert.deepEqual(thirteen.kolos[0].main, {name: "1/8 finala", tables: 5, byes: 3});
  assert.deepEqual(thirteen.kolos[1].repasaz, {name: "Repasaž 1", tables: 2, byes: 1});
  assert.deepEqual(thirteen.kolos[2].repasaz, {name: "Repasaž 2", tables: 3, byes: 1});
  assert.equal(thirteen.kolos.length, 7);
});

// ---------- crossing ----------

test("crossing: a team coming into Repasaž never meets a team it has played (FORMAT_PLAYOFF_PLAN.md 18), and the bracket crosses by pair flip (1↔2, 3↔4)", () => {
  for (const size of [8, 16, 32, 64]) {
    const t = tournament(size, "finale");
    const kolos = repechageKolos(t);
    for (let seed = 1; seed <= 25; seed++) {
      const rnd = random(size * 100 + seed);
      const {tables} = run(t, size, {wins: (x) => (rnd() < 0.5 ? x.team1 : x.team2)});
      // (a round of one table, Finale repasaža with the main final's loser, has no other team to meet)
      for (const k of kolos.filter((k) => k.repasaz?.entry && k.repasaz.places > 1)) {
        const before = tables.filter((x) => x.kolo < k.kolo);
        const met = (a: number, b: number) => before.some((x) => teamsOf(x).includes(a) && teamsOf(x).includes(b));
        for (const x of repasazOf(tables, k.kolo)) assert.equal(met(x.team1, x.team2), false, `bracket ${size}, Kolo ${k.kolo}: ${x.team1} and ${x.team2} met before`);
      }
      // everyone pays, so every round of Repasaž is full (its places, no free pass) and is the standard bracket: a
      // round with teams coming in has, at table i, the winner of table i before against the loser of the main
      // round's table next to i; a round without halves the one before
      for (const r of repechageRounds(size, Math.log2(size) - 1)) {
        const now = repasazOf(tables, r.kolo);
        assert.equal(now.length, r.places);
        assert.deepEqual(passes(now), []);
        if (r.round === 1) continue;
        const before = repasazOf(tables, r.kolo - 1);
        now.forEach((x, i) => {
          if (r.entry == null) return assert.deepEqual([x.team1, x.team2], [winnerOf(before[2 * i]), winnerOf(before[2 * i + 1])]);
          const slot = r.places < 2 ? 1 : i % 2 === 0 ? i + 2 : i;
          const main = tables.find((y) => !y.repechage && y.kolo === r.entry! + 1 && y.slot === slot)!;
          assert.deepEqual([x.team1, x.team2], [winnerOf(before[i]), loserOf(main)]);
        });
      }
    }
  }
});

// ---------- free passes ----------

test("fewer teams pay: every team that can plays, and the team out of the main bracket latest has the free pass (answer 17, PR3)", () => {
  const t = tournament(16, "1/2");
  const firstLosers = [9, 10, 11, 12, 13, 14, 15, 16];
  // two losers of the 1/8 finala don't pay: 6 play Repasaž 1 at 3 tables
  const {tables, kolos} = run(t, 16, {pays: (id) => id !== 12 && id !== 16});
  assert.deepEqual(lostAt(tables, 1).sort((a, b) => a - b), firstLosers);
  const r1 = repasazOf(tables, 2);
  assert.equal(r1.length, 3);
  assert.deepEqual(passes(r1), []);
  // Repasaž 2: their 3 winners and the 4 losers of the 1/4 finala, so 3 tables and a free pass for a loser of the 1/4
  // finala (the latest out)
  const r2 = repasazOf(tables, 3);
  assert.equal(r2.length, 4);
  const quarterLosers = lostAt(tables, 2);
  assert.equal(passes(r2).length, 1);
  assert.ok(quarterLosers.includes(passes(r2)[0]));
  // the teams that didn't pay are in no table of Repasaž
  for (const id of [12, 16]) assert.ok(!kolos.flat().some((x) => x.repechage && teamsOf(x).includes(id)));
});

test("one team pays: it reaches Veliko finale by free passes; nobody pays: no Repasaž, no Veliko finale, the main winner is 1st (the user, 19.12.)", () => {
  const t = tournament(16, "1/2");
  const one = run(t, 16, {pays: (id) => id === 9});
  for (const kolo of [2, 3, 4, 5, 6]) assert.deepEqual(repasazOf(one.tables, kolo).map((x) => [x.team1, isByeTeam(x.team2)]), [[9, true]]);
  const grand = one.tables.filter((x) => x.kolo === 7);
  assert.deepEqual(grand.map((x) => [x.team1, x.team2, x.repechage]), [[1, 9, false]]);

  const none = run(t, 16, {pays: () => false});
  assert.deepEqual(none.tables.filter((x) => x.repechage || x.kolo > 4), []);
  const places = repechagePlaces(t, none.tables, none.paid)!;
  assert.deepEqual(
    places.map((g) => [g.place, g.teams.length, g.kind]),
    [[1, 1, "final"], [2, 1, "final"], [3, 2, "without"], [5, 4, "without"], [9, 8, "without"]]
  );
  assert.deepEqual(places[0].teams, [1]);
});

test("a team coming into Repasaž that would meet a team it has played swaps with the nearest team coming in that hasn't", () => {
  const staying = [1, 2, 3].map((id, i) => ({id, key: i + 1, out: 0, entrant: false}));
  const coming = [11, 12, 13].map((id, i) => ({id, key: i + 1, out: 1, entrant: true}));
  assert.deepEqual(repechagePairs(staying, coming, new Set()).pairs, [[1, 11], [2, 12], [3, 13]]);
  // 12 has played 2: it swaps with 11 (as near as 13, and first)
  assert.deepEqual(repechagePairs(staying, coming, new Set([metKey(2, 12)])).pairs, [[1, 12], [2, 11], [3, 13]]);
  // 11 has played 1, and 12 has played 2 and 1: 11 swaps with 13 (12 has played 1 too), then 12 with 11
  assert.deepEqual(repechagePairs(staying, coming, new Set([metKey(1, 11), metKey(2, 12), metKey(1, 12)])).pairs, [[1, 13], [2, 11], [3, 12]]);
  // nobody to swap with: the pair stays
  assert.deepEqual(repechagePairs(staying.slice(0, 1), coming.slice(0, 1), new Set([metKey(1, 11)])).pairs, [[1, 11]]);
  // an odd number: the free pass goes to the team coming in, the top one
  assert.deepEqual(repechagePairs(staying, coming.slice(0, 2), new Set()), {pairs: [[1, 12], [2, 3]], pass: 11});
});

// ---------- who may buy, Veliko finale and Revanš ----------

test("who may buy a repasaž and until when: a loser of the main bracket up to Repasaž do, until its Kolo in Repasaž is published (PR5, PR6)", () => {
  const t = tournament(16, "1/2");
  const {tables} = run(t, 16, {pays: () => false});
  const [eighth, quarter, semi, final] = [1, 2, 3, 4].map((kolo) => lostAt(tables, kolo)[0]);
  assert.deepEqual(repechageOffer(t, tables, eighth), {kolo: 2, extraLife: false});
  assert.deepEqual(repechageOffer(t, tables, quarter), {kolo: 3, extraLife: false});
  assert.deepEqual(repechageOffer(t, tables, semi), {kolo: 5, extraLife: false});
  // Repasaž do 1/2: the main final's loser has none, nor the winner
  assert.equal(repechageOffer(t, tables, final), null);
  assert.equal(repechageOffer(t, tables, 1), null);
  // a team out of the tournament has none
  assert.equal(repechageOffer(t, tables, eighth, new Set([eighth])), null);
  // the switch: open until its Kolo is published, then locked on if paid, off if not
  const offer = repechageOffer(t, tables, semi);
  assert.equal(repechageSwitchOf(offer, false, 4), "open");
  assert.equal(repechageSwitchOf(offer, true, 4), "open");
  assert.equal(repechageSwitchOf(offer, true, 5), "locked");
  assert.equal(repechageSwitchOf(offer, false, 5), "off");
  assert.equal(repechageSwitchOf(null, false, 1), "off");
});

test("a team that didn't come to its table in the main bracket is out without a repasaž", () => {
  const t = tournament(8, "finale");
  const {tables} = run(t, 8, {absent: (id, kolo) => id === 2 && kolo === 1});
  assert.equal(repechageOffer(t, tables, 2), null);
});

test("a team that paid and left before its Kolo in Repasaž isn't seated there", () => {
  const t = tournament(8, "finale");
  // 8 loses the 1/4 finala to 1 and pays
  const stays = run(t, 8);
  assert.ok(repasazOf(stays.tables, 2).some((x) => teamsOf(x).includes(8)));
  const leaves = run(t, 8, {leaves: (id, kolo) => id === 8 && kolo === 1});
  assert.ok(leaves.paid.has(8));
  assert.ok(!leaves.kolos.flat().some((x) => x.repechage && teamsOf(x).includes(8)));
  assert.equal(repechageOffer(t, leaves.tables, 8, leaves.out), null);
});

test("without Veliko finale a finalist who left before the final is 2nd (DECISIONS 174)", () => {
  const t = tournament(8, "1/2");
  const {tables, paid, out} = run(t, 8, {pays: () => false, leaves: (id, kolo) => id === 2 && kolo === 2});
  assert.deepEqual(tables.filter((x) => x.kolo === 3).map((x) => [x.team1, isByeTeam(x.team2)]), [[1, true]]);
  const places = repechagePlaces(t, tables, paid, out)!;
  assert.deepEqual(places.slice(0, 2).map((g) => [g.place, g.teams]), [[1, [1]], [2, [2]]]);
});

test("a team that left Repasaž no longer keeps the tournament open: with nobody else in it, the main final ends it", () => {
  const t = tournament(16, "1/2");
  const {tables, paid, out} = run(t, 16, {pays: (id) => id === 9, leaves: (id, kolo) => id === 9 && kolo === 3});
  assert.deepEqual(tables.filter((x) => x.kolo > 4), []);
  assert.equal(repechagePlaces(t, tables, paid), null, "9 still counts as in Repasaž unless it is gone");
  const places = repechagePlaces(t, tables, paid, out)!;
  assert.deepEqual(places.slice(0, 2).map((g) => g.teams), [[1], [2]]);
  assert.ok(places.some((g) => g.kind === "repasaz" && g.teams.includes(9)));
});

test("Repasaž do finala: the main final's loser comes straight into Finale repasaža", () => {
  const t = tournament(8, "finale");
  const {tables} = run(t, 8);
  const finalLoser = lostAt(tables, 3)[0];
  assert.deepEqual(repechageOffer(t, tables, finalLoser), {kolo: 5, extraLife: false});
  const last = repasazOf(tables, 5);
  assert.equal(last.length, 1);
  assert.ok(teamsOf(last[0]).includes(finalLoser));
});

// Ekstra život's tournament: bracket 8, Repasaž do finala; lbWins: the Repasaž's winner beats the main winner (1) in
// Veliko finale (Kolo 6), the stronger team wins every other table
const extraLife = tournament(8, "finale", {extra: true});
const lbWins = (x: PlannedBracketTable, kolo: number) => (kolo === 6 ? x.team2 : Math.min(x.team1, x.team2));

test("Ekstra život: the main winner who lost Veliko finale may buy Revanš until it is published; without paying the tournament ends with it 2nd (PR7)", () => {
  const t = extraLife;
  const noPay = run(t, 8, {wins: lbWins, pays: (_, o) => !o.extraLife});
  const grand = noPay.tables.find((x) => x.kolo === 6)!;
  assert.equal(grand.team1, 1);
  const lb = grand.team2;
  assert.deepEqual(repechageOffer(t, noPay.tables, 1), {kolo: 7, extraLife: true});
  // the Repasaž's winner has no Ekstra život: only its repasaž, bought and locked
  assert.deepEqual(repechageOffer(t, noPay.tables, lb), {kolo: 5, extraLife: false});
  assert.equal(repechageSwitchOf(repechageOffer(t, noPay.tables, lb), true, 6), "locked");
  assert.deepEqual(noPay.tables.filter((x) => x.kolo === 7), []);
  const places = repechagePlaces(t, noPay.tables, noPay.paid)!;
  assert.deepEqual(places.slice(0, 2).map((g) => g.teams), [[lb], [1]]);
});

test("Revanš is the same two teams with its own games, the standings wait for it, and its winner is 1st", () => {
  const t = extraLife;
  const paid = run(t, 8, {wins: lbWins});
  const lb = paid.tables.find((x) => x.kolo === 6)!.team2;
  const rematch = paid.tables.filter((x) => x.kolo === 7);
  assert.deepEqual(rematch.map((x) => [x.team1, x.team2, x.matches]), [[1, lb, 9]]);
  assert.equal(repechagePlaces(t, paid.tables.filter((x) => x.kolo < 7).concat([{...rematch[0], team1Wins: 0, team2Wins: 0, decided: false}]), paid.paid), null);
  const after = repechagePlaces(t, paid.tables, paid.paid)!;
  assert.deepEqual(after.slice(0, 2).map((g) => g.teams), [[1], [lb]]);
});

test("the main winner who wins Veliko finale is 1st, with no Revanš to buy", () => {
  const t = extraLife;
  const mainWins = run(t, 8);
  assert.equal(repechageOffer(t, mainWins.tables, 1), null);
  assert.deepEqual(mainWins.tables.filter((x) => x.kolo === 7), []);
  assert.deepEqual(repechagePlaces(t, mainWins.tables, mainWins.paid)![0].teams, [1]);
});

test("the main winner who didn't come to Veliko finale loses it, has no Ekstra život, and is 2nd", () => {
  const t = extraLife;
  const noShow = run(t, 8, {absent: (id, kolo) => id === 1 && kolo === 6});
  assert.equal(repechageOffer(t, noShow.tables, 1), null);
  assert.deepEqual(repechagePlaces(t, noShow.tables, noShow.paid, noShow.out)!.slice(0, 2).map((g) => g.teams), [[noShow.tables.find((x) => x.kolo === 6)!.team2], [1]]);
});

test("a team out of the tournament since its last table isn't seated in Veliko finale or Revanš: the other has a free pass, but a main winner who paid for Revanš and left has none (DECISIONS 174, 186)", () => {
  const t = extraLife;
  // the main winner left after the main final: Veliko finale is a free pass for the Repasaž's winner, 1st, and it 2nd
  const left = run(t, 8, {leaves: (id, kolo) => id === 1 && kolo === 3});
  const pass = left.tables.filter((x) => x.kolo === 6);
  assert.deepEqual(pass.map((x) => isByeTeam(x.team2)), [true]);
  assert.deepEqual(repechagePlaces(t, left.tables, left.paid, left.out)!.slice(0, 2).map((g) => g.teams), [[pass[0].team1], [1]]);

  // the Repasaž's winner left after winning Veliko finale and the main winner paid: Revanš is its free pass, 1st
  const lb = run(t, 8, {wins: lbWins}).tables.find((x) => x.kolo === 6)!.team2;
  const gone = run(t, 8, {wins: lbWins, leaves: (id, kolo) => id === lb && kolo === 6});
  const walkover = gone.tables.filter((x) => x.kolo === 7);
  assert.deepEqual(walkover.map((x) => [x.team1, isByeTeam(x.team2)]), [[1, true]]);
  assert.deepEqual(repechagePlaces(t, gone.tables, gone.paid, gone.out)!.slice(0, 2).map((g) => g.teams), [[1], [lb]]);

  // the main winner paid for Revanš and left: Revanš is its own, so there is none and Veliko finale stands
  const paidLeft = run(t, 8, {wins: lbWins, leaves: (id, kolo) => id === 1 && kolo === 6});
  assert.ok(paidLeft.paid.has(1));
  assert.deepEqual(paidLeft.tables.filter((x) => x.kolo === 7), []);
  assert.deepEqual(repechagePlaces(t, paidLeft.tables, paidLeft.paid, paidLeft.out)!.slice(0, 2).map((g) => g.teams), [[lb], [1]]);
});

// ---------- the final standings ----------

test("final standings, Repasaž do 1/2 (PR8): Veliko finale, the main final's loser 3rd, then by the round out of Repasaž, then without one", () => {
  const t = tournament(16, "1/2");
  const lbWins = (x: PlannedBracketTable, kolo: number) => (kolo === 7 ? x.team2 : Math.min(x.team1, x.team2));
  const {tables, paid} = run(t, 16, {wins: lbWins, pays: (id) => id !== 12 && id !== 16});
  // nothing until Veliko finale is played
  assert.equal(repechagePlaces(t, tables.filter((x) => x.kolo < 7), paid), null);
  const places = repechagePlaces(t, tables, paid)!;
  assert.deepEqual(
    places.map((g) => [g.place, g.teams.length, g.kind, g.round]),
    [
      [1, 1, "final", 0],
      [2, 1, "final", 0],
      [3, 1, "main", 3],
      [4, 1, "repasaz", 5],
      [5, 2, "repasaz", 4],
      [7, 2, "repasaz", 3],
      [9, 3, "repasaz", 2],
      [12, 3, "repasaz", 1],
      [15, 2, "without", 0],
    ]
  );
  assert.deepEqual(places[1].teams, [1]);
  assert.deepEqual(places[2].teams, lostAt(tables, 4));
  assert.deepEqual(places.at(-1)!.teams.sort((a, b) => a - b), [12, 16]);
});

test("final standings with Revanš (PR8b): Repasaž do finala, the main final's loser in Repasaž, Revanš gives 1st and 2nd", () => {
  const t = tournament(16, "finale", {extra: true});
  // the Repasaž's winner wins Veliko finale (Kolo 8) and Revanš (Kolo 9)
  const lbWins = (x: PlannedBracketTable, kolo: number) => (kolo >= 8 ? x.team2 : Math.min(x.team1, x.team2));
  const {tables, paid} = run(t, 16, {wins: lbWins, pays: (id) => id !== 12 && id !== 16});
  // the main final's loser paid and came straight into Finale repasaža (Kolo 7)
  const finalLoser = lostAt(tables, 4)[0];
  assert.ok(teamsOf(repasazOf(tables, 7)[0]).includes(finalLoser));
  assert.equal(tables.filter((x) => x.kolo === 9).length, 1);
  const places = repechagePlaces(t, tables, paid)!;
  assert.deepEqual(
    places.map((g) => [g.place, g.teams.length, g.kind, g.round]),
    [
      [1, 1, "final", 0],
      [2, 1, "final", 0],
      [3, 1, "repasaz", 6],
      [4, 1, "repasaz", 5],
      [5, 2, "repasaz", 4],
      [7, 2, "repasaz", 3],
      [9, 3, "repasaz", 2],
      [12, 3, "repasaz", 1],
      [15, 2, "without", 0],
    ]
  );
  assert.deepEqual(places[1].teams, [1]);
  assert.deepEqual(places[0].teams, teamsOf(tables.find((x) => x.kolo === 9)!).filter((id) => id !== 1));
});

test("the main final's loser who doesn't buy a repasaž (Repasaž do finala) is 3rd, right after Veliko finale (the user, 20.12.)", () => {
  const t = tournament(16, "finale");
  const {tables, paid} = run(t, 16, {pays: (id) => id !== 2});
  assert.deepEqual(lostAt(tables, 4), [2]);
  // Finale repasaža is a free pass then
  assert.deepEqual(passes(repasazOf(tables, 7)).length, 1);
  const places = repechagePlaces(t, tables, paid)!;
  assert.deepEqual(
    places.slice(0, 4).map((g) => [g.place, g.teams.length, g.kind, g.round]),
    [[1, 1, "final", 0], [2, 1, "final", 0], [3, 1, "main", 3], [4, 1, "repasaz", 5]]
  );
  assert.deepEqual(places[2].teams, [2]);
  assert.equal(places.reduce((n, g) => n + g.teams.length, 0), 16);
});

test("the main final's loser who buys a repasaž and loses Finale repasaža is 3rd as a team of Repasaž (PR8b)", () => {
  const t = tournament(16, "finale");
  const paying = run(t, 16, {wins: (x, kolo) => (kolo === 7 && x.repechage ? Math.max(x.team1, x.team2) : Math.min(x.team1, x.team2))});
  assert.ok(teamsOf(repasazOf(paying.tables, 7)[0]).includes(2));
  const third = repechagePlaces(t, paying.tables, paying.paid)![2];
  assert.deepEqual([third.place, third.teams, third.kind, third.round], [3, [2], "repasaz", 6]);
});

test("Repasaž do 1/4: the main final's loser 3rd and the 1/2 finala's losers share 4th, right after Veliko finale (the user, 19.12.)", () => {
  const t = tournament(16, "1/4");
  const {tables, paid} = run(t, 16);
  const places = repechagePlaces(t, tables, paid)!;
  assert.deepEqual(
    places.slice(0, 4).map((g) => [g.place, g.teams.length, g.kind]),
    [[1, 1, "final"], [2, 1, "final"], [3, 1, "main"], [4, 2, "main"]]
  );
  assert.deepEqual(places[3].teams.sort(), lostAt(tables, 3).sort());
  // every team has a place
  assert.equal(places.reduce((n, g) => n + g.teams.length, 0), 16);
});

test("a team that didn't come to its table of Repasaž is after the teams out in the same round who played (DECISIONS 174)", () => {
  const t = tournament(16, "1/2");
  // every loser pays; 15 doesn't come to its table of Repasaž 1
  const {tables, paid} = run(t, 16, {absent: (id, kolo, repechage) => id === 15 && kolo === 2 && repechage});
  const places = repechagePlaces(t, tables, paid)!;
  const r1 = places.filter((g) => g.kind === "repasaz" && g.round === 1);
  assert.deepEqual(
    r1.map((g) => [g.place, g.teams.length]),
    [[13, 3], [16, 1]]
  );
  assert.deepEqual(r1[1].teams, [15]);
});
