import {Prisma} from "@prisma/client";
import {prisma} from "@/app/_lib/prisma";
import {BYE_TEAM_ID, isByeTeam} from "@/app/_lib/bye";
import {InvalidResultError} from "@/app/_lib/validation/validateResult";
import {NotFoundError} from "@/app/_lib/service/admin/tables";
import {KoloPair} from "@/app/_lib/matching/tournamentPairing";
import {TableResult} from "@/app/_lib/tournaments";
import {formatSettingsOf, TournamentFormat} from "@/app/_lib/tournamentFormat";
import {
  firstPlayoffTables,
  koloCount,
  koloStage,
  nextPlayoffTables,
  nextSwissTables,
  PlannedTable,
  playoffSeeds,
  playoffWinnerOf,
  repechageSwitch,
  seedsOfFirstRound,
  StageEntry,
  StageState,
  stageState,
  StageTournament,
  teamStage,
} from "@/app/_lib/tournamentStages";
import {BracketTable, nextBracketTables, PlannedBracketTable, repechageKolos, repechageOffer, repechageOn, RepechageTournament} from "@/app/_lib/tournamentRepechage";
import {absentOf} from "@/app/_lib/tournamentStageView";
import {lockTournament} from "./lock";
import {TOURNAMENT_NOT_FOUND} from "./tournaments";

// Švicarac + playoff in the database (phase 2, DECISIONS 168): reads a tournament's Glavna, Repasaž and playoff from
// its tables and three facts per team (_lib/tournamentStages.ts), makes its next Kolo's tables, stores who dropped out
// when the next Kolo is published, and switches a team's Repasaž (Prijave). The Kolos themselves (Složi, Objavi,
// Obriši) are in kola.ts, which calls in here for this format. A Playoff (DECISIONS 179) is read the same way, with no
// Swiss Kolos: its rounds after the first come from the round before. Playoff s repasažom (DECISIONS 189) adds the
// Repasaž bracket's tables (repechage) to the same Kolos, then Veliko finale and Revanš (_lib/tournamentRepechage.ts).

type Tx = Prisma.TransactionClient;

export const isStaged = (t: {format: TournamentFormat | string}) => t.format === "SWISS_PLAYOFF";

// The formats whose Kolos after the first are made from the stages (planStageKolo): Švicarac + playoff, and Playoff,
// whose Kolo 1 is the bracket drawn (DECISIONS 179). The screens still read only Švicarac + playoff as staged (isStaged)
// until a Playoff's own are built (package 3 of FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md).
export const hasBracket = (t: {format: TournamentFormat | string}) => t.format === "SWISS_PLAYOFF" || t.format === "PLAYOFF";

// A Playoff: its Kolo 1 is the draw into the bracket, which writes the bracket's size (DECISIONS 179)
export const drawsBracket = (t: {format: TournamentFormat | string}) => t.format === "PLAYOFF";

// A tournament's table as the stages read it
export type StageRound = {
  id: number;
  round_number: number | null;
  status: string;
  open: boolean;
  team1_id: number;
  team2_id: number;
  team1_wins: number;
  team2_wins: number;
  attendance: string | null;
  matches_per_round: number;
  majority: boolean;
  bracket_slot: number | null;
  // a table of the Repasaž bracket (Playoff s repasažom)
  repechage: boolean;
  matches: {player_pair1_score: number; player_pair2_score: number}[];
};

type StageRow = {
  format: TournamentFormat;
  playoff_size: number | null;
  repechage: boolean;
  repechage_fee: number;
  playoff_best_of: number[];
  third_place_best_of: number | null;
  rounds: number;
  matches_per_round: number;
  // Playoff s repasažom: Repasaž do, Ekstra život and the games of Repasaž's own Kolos
  repechage_until?: number | null;
  extra_life?: boolean;
  repechage_best_of?: number[];
};

export function stageTournamentOf(t: StageRow): RepechageTournament & {matches_per_round: number} {
  const f = formatSettingsOf(t);
  return {
    ...f,
    rounds: t.rounds,
    matches_per_round: t.matches_per_round,
    repechage_until: t.repechage_until ?? null,
    extra_life: t.extra_life ?? false,
    repechage_best_of: t.repechage_best_of ?? [],
  };
}

// Every Kolo of a tournament with a bracket: Playoff s repasažom's (both brackets, Veliko finale, Revanš with Ekstra
// život, DECISIONS 189), else koloCount's
export const bracketKoloCount = (t: RepechageTournament) => (repechageOn(t) ? repechageKolos(t).length : koloCount(t));

// Every published table of a bracket (both brackets, Veliko finale, Revanš) as Playoff s repasažom reads it: decided
// once played to the end, or skipped (both teams out); absent its teams that didn't play it
export function bracketTablesOf(rounds: StageRound[]): BracketTable[] {
  return rounds
    .filter((r) => r.status === "PUBLISHED" && r.bracket_slot != null)
    .map((r) => ({
      kolo: r.round_number ?? 0,
      slot: r.bracket_slot!,
      repechage: r.repechage,
      team1: r.team1_id,
      team2: r.team2_id,
      team1Wins: r.team1_wins,
      team2Wins: r.team2_wins,
      matches: r.matches_per_round,
      decided: !r.open,
      absent: absentOf({attendance: r.attendance, open: r.open, team1Id: r.team1_id, team2Id: r.team2_id, team1Wins: r.team1_wins, team2Wins: r.team2_wins}),
    }));
}

// Every published table as the standings read it (the playoff's too: stageState keeps to the Swiss ones)
export function tableResults(rounds: StageRound[]): TableResult[] {
  return rounds
    .filter((r) => r.status === "PUBLISHED")
    .map((r) => ({
      kolo: r.round_number ?? 0,
      team1Id: r.team1_id,
      team2Id: r.team2_id,
      team1Wins: r.team1_wins,
      team2Wins: r.team2_wins,
      open: r.open,
      started: true,
      diff: r.matches.reduce((sum, m) => sum + m.player_pair1_score - m.player_pair2_score, 0),
      scored: r.attendance !== "SKIPPED",
      matches: r.matches_per_round,
    }));
}

export const lastPublishedKolo = (rounds: Pick<StageRound, "status" | "round_number">[]) =>
  Math.max(0, ...rounds.filter((r) => r.status === "PUBLISHED").map((r) => r.round_number ?? 0));

// The tournament's teams as the stages read them. outAfter: a team that doesn't play now (left with Odlazimo or
// Otišli, excluded, inactive) left after the last Swiss Kolo it has a table in; playing: the teams that do (koloTeams)
export async function stageEntries(tx: Tx, tournamentId: number, rounds: StageRound[], playing: number[], swissKolos: number): Promise<StageEntry[]> {
  const rows = await tx.tournamentTeam.findMany({
    where: {tournament_id: tournamentId, status: "REGISTERED"},
    select: {team_id: true, eliminated_kolo: true, repechage_from: true, team: {select: {team_name: true}}},
  });
  const playingNow = new Set(playing);
  const lastTable = new Map<number, number>();
  for (const r of rounds) {
    const k = r.round_number ?? 0;
    if (r.status !== "PUBLISHED" || k > swissKolos) continue;
    for (const id of [r.team1_id, r.team2_id]) lastTable.set(id, Math.max(lastTable.get(id) ?? 0, k));
  }
  return rows.map((e) => ({
    teamId: e.team_id,
    name: e.team.team_name,
    eliminatedKolo: e.eliminated_kolo,
    repechageFrom: e.repechage_from,
    outAfter: playingNow.has(e.team_id) ? null : lastTable.get(e.team_id) ?? 0,
  }));
}

export type StageInputs = {
  t: RepechageTournament & {matches_per_round: number};
  entries: StageEntry[];
  results: TableResult[];
  published: number;
  state: StageState;
};

export async function stageInputs(tx: Tx, tournamentId: number, row: StageRow, rounds: StageRound[], playing: number[]): Promise<StageInputs> {
  const t = stageTournamentOf(row);
  const entries = await stageEntries(tx, tournamentId, rounds, playing, t.rounds);
  const results = tableResults(rounds);
  const published = lastPublishedKolo(rounds);
  return {t, entries, results, published, state: stageState(t, entries, results, published)};
}

// The playoff's tables of a Kolo as the next round reads them (the main bracket's, not Repasaž's)
function playoffTablesOf(rounds: StageRound[], kolo: number) {
  return rounds
    .filter((r) => r.round_number === kolo && r.status === "PUBLISHED" && r.bracket_slot != null && !r.repechage)
    .map((r) => ({
      slot: r.bracket_slot!,
      team1: r.team1_id,
      team2: r.team2_id,
      team1Wins: r.team1_wins,
      team2Wins: r.team2_wins,
      matches: r.matches_per_round,
      // played to the end, or skipped (both teams out: nobody goes on)
      decided: !r.open,
    }));
}

// The playoff's seed of every team in it (from its first round's places), empty before the playoff
export function playoffSeedMap(t: StageTournament, rounds: StageRound[]): Map<number, number> {
  const size = t.playoff_size;
  if (size == null) return new Map();
  return seedsOfFirstRound(playoffTablesOf(rounds, t.rounds + 1), size);
}

export type StageKolo = {number: number; tables: (PlannedTable | PlannedBracketTable)[]; repeats: KoloPair[]};

// Playoff s repasažom: a Kolo with no table to play (nobody in Repasaž any more, or in Veliko finale's place): the
// tournament is over (DECISIONS 189)
export const noTablesError = (number: number) => `U Kolu ${number} nitko ne igra: turnir je gotov.`;

// The teams that paid for a repasaž (Platili repasaž), and the teams out of the tournament (not seated again)
const paidOf = (i: StageInputs) => new Set(i.entries.filter((e) => e.repechageFrom != null).map((e) => e.teamId));
const outOf = (i: StageInputs) => new Set(i.entries.filter((e) => e.outAfter != null).map((e) => e.teamId));

// The tables of the tournament's next Kolo (number: the last published + 1), Kolo 2 on; Kolo 1 is drawn as in any
// tournament, a Playoff's into its bracket (kola.ts). Throws when it can't be made yet.
export function planStageKolo(i: StageInputs, rounds: StageRound[], number: number): StageKolo {
  const {t, state} = i;
  if (repechageOn(t)) return planBracketKolo(i, rounds, number);
  if (number > koloCount(t)) throw new InvalidResultError("Sva kola su već objavljena.");
  const stage = koloStage(t, number);
  if (stage.kind === "swiss") {
    if (!state.next) throw new InvalidResultError(`Kolo ${number - 1} još traje: sljedeće se slaže kad svi stolovi završe.`);
    const {tables, repeats} = nextSwissTables(t, i.entries, i.results, state.next);
    return {number, tables: tables.map((x) => (isByeTeam(x.team2) ? {...x, team2: BYE_TEAM_ID} : x)), repeats};
  }
  if (stage.round === 0) {
    const seeds = playoffSeeds(t, state);
    if (!seeds) throw new InvalidResultError(`Kolo ${t.rounds} još traje: playoff se slaže kad svi stolovi završe.`);
    if (seeds.length < 2) throw new InvalidResultError("Za playoff trebaju barem dvije ekipe.");
    return {number, tables: firstPlayoffTables(t, seeds, BYE_TEAM_ID), repeats: []};
  }
  const before = playoffTablesOf(rounds, number - 1);
  // the teams out of the tournament (a no-show at their table, Isključi, Otišli) aren't seated again (DECISIONS 174)
  const out = new Set(i.entries.filter((e) => e.outAfter != null).map((e) => e.teamId));
  const tables = before.length === 0 ? null : nextPlayoffTables(t, number, before, playoffSeedMap(t, rounds), BYE_TEAM_ID, out);
  if (!tables) throw new InvalidResultError(`${stage.round === 1 ? "Prva runda" : "Runda prije"} playoffa još traje: sljedeća se slaže kad svi mečevi završe.`);
  return {number, tables, repeats: []};
}

// Playoff s repasažom's Kolo 2 on (DECISIONS 189): the main round from the round before, the round of Repasaž from its
// round before and the losers who paid, Veliko finale, Revanš (nextBracketTables)
function planBracketKolo(i: StageInputs, rounds: StageRound[], number: number): StageKolo {
  const {t} = i;
  if (number > repechageKolos(t).length) throw new InvalidResultError("Sva kola su već objavljena.");
  const tables = nextBracketTables(t, number, bracketTablesOf(rounds), playoffSeedMap(t, rounds), paidOf(i), BYE_TEAM_ID, outOf(i));
  if (!tables) throw new InvalidResultError(`Kolo ${number - 1} još traje: sljedeće se slaže kad svi mečevi završe.`);
  if (tables.length === 0) throw new InvalidResultError(noTablesError(number));
  return {number, tables, repeats: []};
}

// The teams a Kolo's tables seat (not the bye)
export const seatedTeams = (tables: {team1: number; team2: number}[]) => Array.from(new Set(tables.flatMap((x) => [x.team1, x.team2]).filter((id) => !isByeTeam(id))));

// Objavi Kolo number: the drops after the Kolo before it are stored (eliminated_kolo), so a result corrected from now on
// changes the standings only; a repasaž of a team that didn't drop (a correction kept it in Glavna) is taken away.
// The first playoff round stores the last Swiss Kolo's drops.
export async function storeDrops(tx: Tx, tournamentId: number, i: StageInputs, number: number): Promise<void> {
  const k = number - 1;
  if (k < 1 || k > i.t.rounds) return;
  const kolo = i.state.kolos.find((x) => x.kolo === k);
  if (!kolo || kolo.frozen) return;
  await tx.tournamentTeam.updateMany({where: {tournament_id: tournamentId, eliminated_kolo: k}, data: {eliminated_kolo: null}});
  if (kolo.drops.length > 0) await tx.tournamentTeam.updateMany({where: {tournament_id: tournamentId, team_id: {in: kolo.drops}}, data: {eliminated_kolo: k}});
  const dropped = i.state.kolos.flatMap((x) => x.drops);
  await tx.tournamentTeam.updateMany({
    where: {tournament_id: tournamentId, repechage_from: {not: null}, team_id: {notIn: dropped}},
    data: {repechage_from: null, repechage_at: null, repechage_by: null},
  });
}

// Obriši a published Kolo: the drops after the Kolo before it are counted from the standings again, and a repasaž
// from it is open again (it isn't published any more)
export async function unstoreDrops(tx: Tx, tournamentId: number, t: StageTournament, number: number): Promise<void> {
  const k = number - 1;
  if (k < 1 || k > t.rounds) return;
  await tx.tournamentTeam.updateMany({where: {tournament_id: tournamentId, eliminated_kolo: {gte: k}}, data: {eliminated_kolo: null}});
}

export const REPECHAGE_LOCKED = (from: number, name: string) => `Repasaž je zaključan: ekipa igra u Repasažu od ${name}.`;
export const REPECHAGE_NOT_DROPPED = "Ekipa je u Glavnoj: repasaž se uključuje tek kad ispadne, kad svi stolovi kola završe.";

// Prijave's Repasaž switch (Platili repasaž; the app keeps no money). On: only for a team that dropped out of Glavna
// after a Kolo played to the end, and without a repasaž; it plays in Repasaž from the first Kolo not published yet (a
// team out after the last Swiss Kolo only joins Repasaž's standings, for the playoff). Off: while that Kolo isn't
// published; once it is, the switch is locked and the team leaves only by Otišli. A waiting draft is made again by the
// caller, so the team comes into it or out of it.
export async function setRepechageIn(tx: Tx, tournamentId: number, teamId: number, on: boolean, adminId: number, i: StageInputs): Promise<boolean> {
  const {t, state, published} = i;
  if (!t.repechage) throw new InvalidResultError("Ovaj turnir nema repasaž.");
  const entry = i.entries.find((e) => e.teamId === teamId);
  if (!entry) throw new NotFoundError("Ekipa nije prijavljena na ovaj turnir.");
  const stage = teamStage(state, entry, published);
  const now = repechageSwitch(stage);
  if (on) {
    if (stage?.kind === "repasaz") return false;
    if (published > t.rounds) throw new InvalidResultError("Playoff je počeo: repasaž se više ne uključuje.");
    if (stage?.kind === "gone") throw new InvalidResultError("Ekipa je otišla s turnira.");
    if (now !== "open") throw new InvalidResultError(REPECHAGE_NOT_DROPPED);
    await tx.tournamentTeam.update({
      where: {tournament_id_team_id: {tournament_id: tournamentId, team_id: teamId}},
      data: {repechage_from: published + 1, repechage_at: new Date(), repechage_by: adminId},
    });
    return true;
  }
  if (stage?.kind !== "repasaz") return false;
  if (stage.locked) throw new InvalidResultError(REPECHAGE_LOCKED(stage.from, stage.from > t.rounds ? "playoffa" : `Kola ${stage.from}`));
  await tx.tournamentTeam.update({
    where: {tournament_id_team_id: {tournament_id: tournamentId, team_id: teamId}},
    data: {repechage_from: null, repechage_at: null, repechage_by: null},
  });
  return true;
}

// For callers outside a Kolo's transaction: the tournament locked, its tables and stage read
export async function withStages<T>(tournamentId: number, run: (tx: Tx, row: NonNullable<Awaited<ReturnType<Tx["tournament"]["findUnique"]>>>) => Promise<T>): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await lockTournament(tx, tournamentId);
    const row = await tx.tournament.findUnique({where: {tournament_id: tournamentId}});
    if (!row) throw new NotFoundError(TOURNAMENT_NOT_FOUND);
    return run(tx, row);
  }, {timeout: 30_000});
}

// ---------- Playoff s repasažom (DECISIONS 189) ----------

export const REPECHAGE_NONE_IN_BRACKET = "Kostur nema rundu do koje vrijedi repasaž, pa repasaža nema.";
export const REPECHAGE_STILL_IN = "Ekipa je u glavnom kosturu: repasaž se uključuje kad izgubi.";
export const REPECHAGE_TOO_LATE_ROUND = "Ekipa je ispala poslije runde do koje vrijedi repasaž.";
export const REPECHAGE_ABSENT = "Ekipa nije igrala svoj stol: ispala je bez repasaža.";
export const REPECHAGE_NO_EXTRA_LIFE = "Turnir nema Ekstra život: pobjednik glavnog kostura nema revanš.";
export const repechageTooLate = (kolo: number) => `Kolo ${kolo} je objavljeno: repasaž se više ne uključuje.`;

// Prijave's Repasaž switch of a Playoff s repasažom (repechageOffer): on for a loser of the main bracket up to Repasaž
// do who played its table, and with Ekstra život for the main winner who lost Veliko finale, until the Kolo it would
// play in is published; it plays from that Kolo (repechage_from). Off until then; once it is published the switch is
// locked. A team buys once: one already in Repasaž (or that lost there) has nothing to switch on.
export async function setBracketRepechageIn(tx: Tx, tournamentId: number, teamId: number, on: boolean, adminId: number, i: StageInputs, rounds: StageRound[]): Promise<boolean> {
  const {t, published} = i;
  if (!repechageOn(t)) throw new InvalidResultError(REPECHAGE_NONE_IN_BRACKET);
  const entry = i.entries.find((e) => e.teamId === teamId);
  if (!entry) throw new NotFoundError("Ekipa nije prijavljena na ovaj turnir.");
  const where = {tournament_id_team_id: {tournament_id: tournamentId, team_id: teamId}};
  if (!on) {
    if (entry.repechageFrom == null) return false;
    if (published >= entry.repechageFrom) throw new InvalidResultError(REPECHAGE_LOCKED(entry.repechageFrom, `Kola ${entry.repechageFrom}`));
    await tx.tournamentTeam.update({where, data: {repechage_from: null, repechage_at: null, repechage_by: null}});
    return true;
  }
  if (entry.repechageFrom != null) return false;
  const tables = bracketTablesOf(rounds);
  const offer = repechageOffer(t, tables, teamId);
  if (offer && entry.outAfter != null) throw new InvalidResultError("Ekipa je otišla s turnira.");
  if (!offer) {
    const lost = tables.find((x) => !x.repechage && x.decided && [x.team1, x.team2].includes(teamId) && playoffWinnerOf(x) != null && playoffWinnerOf(x) !== teamId);
    if (lost?.absent?.includes(teamId)) throw new InvalidResultError(REPECHAGE_ABSENT);
    const final = tables.find((x) => !x.repechage && x.kolo === koloCount(t) && x.slot === 1);
    if (lost && !(final && playoffWinnerOf(final) === teamId)) throw new InvalidResultError(REPECHAGE_TOO_LATE_ROUND);
    if (final && playoffWinnerOf(final) === teamId && !t.extra_life) throw new InvalidResultError(REPECHAGE_NO_EXTRA_LIFE);
    throw new InvalidResultError(REPECHAGE_STILL_IN);
  }
  if (published >= offer.kolo) throw new InvalidResultError(repechageTooLate(offer.kolo));
  await tx.tournamentTeam.update({where, data: {repechage_from: offer.kolo, repechage_at: new Date(), repechage_by: adminId}});
  return true;
}

// Objavi a Kolo of Playoff s repasažom: a repasaž paid for a round the team no longer lost in (a result corrected or
// deleted since) is taken away; the ones of this Kolo are locked by its publishing (the switch reads it)
export async function clearStaleRepechage(tx: Tx, tournamentId: number, i: StageInputs, rounds: StageRound[]): Promise<void> {
  const tables = bracketTablesOf(rounds);
  const stale = i.entries.filter((e) => e.repechageFrom != null && repechageOffer(i.t, tables, e.teamId)?.kolo !== e.repechageFrom).map((e) => e.teamId);
  if (stale.length === 0) return;
  await tx.tournamentTeam.updateMany({where: {tournament_id: tournamentId, team_id: {in: stale}}, data: {repechage_from: null, repechage_at: null, repechage_by: null}});
}

// Whether a Kolo's draft of Playoff s repasažom is only free passes that nobody can still change: every table has the
// bye, and no team can still pay to play in it (its offer's Kolo), so it goes out by itself (ensureNextKoloDraft)
export async function passOnlyClosed(tournamentId: number, number: number): Promise<boolean> {
  return withStages(tournamentId, async (tx, row) => {
    const rounds: StageRound[] = await tx.round.findMany({
      where: {tournamentRounds: {some: {tournament_id: tournamentId}}},
      select: {
        id: true,
        round_number: true,
        status: true,
        open: true,
        team1_id: true,
        team2_id: true,
        team1_wins: true,
        team2_wins: true,
        attendance: true,
        matches_per_round: true,
        majority: true,
        bracket_slot: true,
        repechage: true,
        matches: {select: {player_pair1_score: true, player_pair2_score: true}},
      },
    });
    const draft = rounds.filter((r) => r.round_number === number && r.status !== "PUBLISHED");
    if (draft.length === 0 || draft.some((r) => !isByeTeam(r.team1_id) && !isByeTeam(r.team2_id))) return false;
    const t = stageTournamentOf(row);
    const tables = bracketTablesOf(rounds);
    // a team that went home can't pay (bracket 16: the 1/2 finala's losers, who come into Kolo 5, Repasaž 4 alone)
    const entries = await tx.tournamentTeam.findMany({
      where: {tournament_id: tournamentId, status: "REGISTERED"},
      select: {team_id: true, repechage_from: true, active: true, excluded_at: true, left_at: true},
    });
    const out = new Set(entries.filter((e) => !e.active || e.excluded_at != null || e.left_at != null).map((e) => e.team_id));
    return !entries.some((e) => e.repechage_from == null && repechageOffer(t, tables, e.team_id, out)?.kolo === number);
  });
}
