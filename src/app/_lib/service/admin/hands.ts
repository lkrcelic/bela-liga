import {Prisma} from "@prisma/client";
import {prisma} from "@/app/_lib/prisma";
import {AdminHand, HandKind, PadHand, PadMatch, TablePad} from "@/app/_interfaces/adminHand";
import {BelaResultCreateRequest} from "@/app/_interfaces/belaResult";
import {isByeTeam, teamLabel} from "@/app/_lib/bye";
import {DEFAULT_MATCH_THRESHOLD, matchWinner} from "@/app/_lib/bela/scoring";
import {declarationsError, InvalidResultError, NoWinnerWarning, normalizeBelaResult} from "@/app/_lib/validation/validateResult";
import {transformBelaResult} from "@/app/_lib/helpers/databaseHelpers";
import {createBelaResult} from "@/app/_lib/service/ongoingBelaResult/create";
import {matchDeadline, timeWinner} from "@/app/_lib/gameTime";
import {leagueNight} from "@/app/_lib/dates";
import {gameMinutesOf} from "@/app/_lib/service/match/timeLimit";
import {lockKind} from "@/app/_lib/tableLock";
import {updateOngoingBelaResult} from "@/app/_lib/service/ongoingBelaResult/update";
import {createOngoingMatch} from "@/app/_lib/service/ongoingMatch/create";
import {finishOngoingMatch, FinishMatchOutcome} from "@/app/_lib/service/match/finishOngoingMatch";
import {lockRound} from "@/app/_lib/service/round/finish";
import {ROUND_NOT_PUBLISHED} from "@/app/_lib/roundStatus";
import {isRatedRound, recalcTeamScores, replayRatings} from "./recalc";
import {NotFoundError, refuseUnlessMyTable} from "./tables";
import type {Viewer} from "@/app/_lib/players/privacy";
import {matchWinner as playoffMatchWinner} from "@/app/_lib/tournamentStages";
import {afterStagedCorrection} from "@/app/_lib/service/tournament/kola";

// The admin scorepad of a Daily table: every hand of the match being played and of the finished matches can be
// added, changed or deleted. Changing a finished match recounts its score, the round's wins, the standings and,
// when the round's outcome changed, the ratings.

type Tx = Prisma.TransactionClient;

// A hand as the server stores it. A manual hand keeps its points as game points and totals, without a caller.
export function adminHandToResult(hand: AdminHand, matchId: number): BelaResultCreateRequest {
  if (hand.manual) {
    if (hand.points1 === 0 && hand.points2 === 0) throw new InvalidResultError("Upiši bodove za barem jednu ekipu.");
    return {
      match_id: matchId,
      player_pair1_game_points: hand.points1,
      player_pair2_game_points: hand.points2,
      player_pair1_announcement_points: 0,
      player_pair2_announcement_points: 0,
      player_pair1_total_points: hand.points1,
      player_pair2_total_points: hand.points2,
      trump_caller_team: null as unknown as 1,
      pass: true,
      complete_victory: false,
      announcements: [],
    };
  }
  const {manual: _manual, ...rest} = hand;
  void _manual;
  return normalizeBelaResult({...rest, match_id: matchId});
}

type StoredHand = {
  result_id: number;
  player_pair1_total_points: number;
  player_pair2_total_points: number;
  player_pair1_game_points: number;
  player_pair2_game_points: number;
  trump_caller_team: number | null;
  complete_victory: boolean;
  belaPlayerAnnouncements: {team: number; announcement_type: string}[];
};

const handInclude = {belaPlayerAnnouncements: {select: {team: true, announcement_type: true}}} as const;

function toPadHand(h: StoredHand): PadHand {
  return {
    id: h.result_id,
    total1: h.player_pair1_total_points,
    total2: h.player_pair2_total_points,
    game1: h.player_pair1_game_points,
    game2: h.player_pair2_game_points,
    caller: h.trump_caller_team === 1 || h.trump_caller_team === 2 ? h.trump_caller_team : null,
    completeVictory: h.complete_victory,
    manual: h.trump_caller_team == null,
    announcements: h.belaPlayerAnnouncements.map((a) => ({team: a.team as 1 | 2, type: a.announcement_type})),
  };
}

// What locked the table and, for a Nedolazak, the team that didn't come (Otključaj partiju, DECISIONS #89)
function padLock(round: {
  open: boolean;
  attendance: string | null;
  attendance_team_id: number | null;
  team1_id: number;
  team2_id: number;
  team1: {team_id: number; team_name: string};
  team2: {team_id: number; team_name: string};
  matches: {time_expired: boolean}[];
  _count: {ongoingMatches: number};
}): TablePad["lock"] {
  const kind = lockKind({open: round.open, attendance: round.attendance, matches: round.matches, ongoing: round._count.ongoingMatches});
  if (!kind) return null;
  const absentId = round.attendance_team_id == null ? null : round.attendance_team_id === round.team1_id ? round.team2_id : round.team1_id;
  const absent = absentId == null ? null : teamLabel(absentId, (absentId === round.team1.team_id ? round.team1 : round.team2).team_name);
  return {kind, absent: kind === "no_show" ? absent : null};
}

export async function getTablePad(roundId: number): Promise<TablePad> {
  const round = await prisma.round.findUnique({
    where: {id: roundId},
    include: {
      team1: {select: {team_id: true, team_name: true}},
      team2: {select: {team_id: true, team_name: true}},
      leagueRounds: {select: {league_id: true}},
      tournamentRounds: {select: {tournament_id: true}},
      matches: {orderBy: {id: "asc"}, include: {belaResults: {orderBy: {result_id: "asc"}, include: handInclude}}},
      ongoingMatches: {orderBy: {id: "desc"}, take: 1, include: {belaResults: {orderBy: {result_id: "asc"}, include: handInclude}}},
      _count: {select: {roundPlayers: true, ongoingMatches: true}},
    },
  });
  if (!round) throw new NotFoundError("Stol ne postoji.");

  const matches: PadMatch[] = round.matches.map((m, i) => {
    const threshold = m.score_threshold ?? DEFAULT_MATCH_THRESHOLD;
    return {
      kind: "finished",
      id: m.id,
      number: i + 1,
      score1: m.player_pair1_score,
      score2: m.player_pair2_score,
      threshold,
      // a match closed by Vrijeme partije is won by the team with more points
      winner: finishedMatchWinner(m),
      hands: m.belaResults.map(toPadHand),
    };
  });
  const ongoing = round.ongoingMatches[0];
  if (ongoing) {
    const threshold = ongoing.score_threshold ?? DEFAULT_MATCH_THRESHOLD;
    matches.push({
      kind: "ongoing",
      id: ongoing.id,
      number: matches.length + 1,
      score1: ongoing.player_pair1_score,
      score2: ongoing.player_pair2_score,
      threshold,
      winner: matchWinner(ongoing.player_pair1_score, ongoing.player_pair2_score, threshold),
      hands: ongoing.belaResults.map(toPadHand),
    });
  }

  return {
    roundId: round.id,
    leagueId: round.leagueRounds[0]?.league_id ?? 0,
    tournamentId: round.tournamentRounds[0]?.tournament_id ?? null,
    matchesPerRound: round.matches_per_round,
    declarations: round.declarations,
    roundNumber: round.round_number,
    date: round.round_date ? round.round_date.toISOString().slice(0, 10) : null,
    table: round.table_number,
    smoking: round.smoking_table,
    team1: {id: round.team1.team_id, name: teamLabel(round.team1.team_id, round.team1.team_name)},
    team2: {id: round.team2.team_id, name: teamLabel(round.team2.team_id, round.team2.team_name)},
    done: !round.open,
    bye: isByeTeam(round.team1_id) || isByeTeam(round.team2_id),
    hasLineup: round._count.roundPlayers > 0,
    // what locked the table, for Otključaj partiju (DECISIONS #89)
    lock: padLock(round),
    gameMinutes: await gameMinutesOf(prisma, round.id),
    matches,
  };
}

async function assertEditableTable(roundId: number): Promise<{declarations: boolean}> {
  const round = await prisma.round.findUnique({where: {id: roundId}, select: {team1_id: true, team2_id: true, status: true, declarations: true}});
  if (!round) throw new NotFoundError("Stol ne postoji.");
  if (isByeTeam(round.team1_id) || isByeTeam(round.team2_id)) throw new InvalidResultError("Za stolom sa slobodnom rundom nema igara za uređivanje.");
  // nothing is played in a round before it is published
  if (round.status !== "PUBLISHED") throw new InvalidResultError(ROUND_NOT_PUBLISHED);
  return {declarations: round.declarations};
}

// A finished match's hand at a table of a tournament "bez zvanja" takes only bela (the running match's hands are
// checked where they are saved, createBelaResult and updateOngoingBelaResult)
function assertDeclarations(declarations: boolean, result: BelaResultCreateRequest) {
  const error = declarationsError(declarations, result.announcements);
  if (error) throw new InvalidResultError(error);
}

type FinishedScore = {player_pair1_score: number; player_pair2_score: number; score_threshold: number | null; time_expired: boolean};

// The winner of a finished match: the team over the threshold with more points, or for one closed by Vrijeme partije
// the team with more points
export function finishedMatchWinner(m: FinishedScore): 1 | 2 | null {
  return m.time_expired
    ? timeWinner(m.player_pair1_score, m.player_pair2_score)
    : matchWinner(m.player_pair1_score, m.player_pair2_score, m.score_threshold ?? DEFAULT_MATCH_THRESHOLD);
}

// A change of a finished match's hands that leaves a match that had a winner without one: the warning the admin
// confirms first, since the round then counts that match for neither team (a 2:0 can turn into a draw). Moving the win
// to the other team, or correcting a match that already had no winner, needs no warning.
export function noWinnerWarning(before: FinishedScore, after: FinishedScore): string | null {
  if (finishedMatchWinner(before) == null || finishedMatchWinner(after) != null) return null;
  const score = `${after.player_pair1_score}:${after.player_pair2_score}`;
  const why = after.player_pair1_score === after.player_pair2_score ? score : `${score} i nitko nema ${after.score_threshold ?? DEFAULT_MATCH_THRESHOLD}`;
  return `Nakon ove promjene meč je ${why}, pa se ne broji nijednoj ekipi. Rezultat stola, poredak i rejting ponovno se računaju.`;
}

// The warning when a finished match can't go back in play (reopenCheck says why): it stays without a winner until the
// admin adds the hands that were played
export function noWinnerAddHandsWarning(after: FinishedScore, why: string): string {
  const score = `${after.player_pair1_score}:${after.player_pair2_score}`;
  return `Nakon ove promjene meč je ${score} i nitko nema ${after.score_threshold ?? DEFAULT_MATCH_THRESHOLD}. ${why}, pa se ne može ponovno otvoriti igračima: ostaje bez pobjednika dok ne dopišeš igre koje su odigrane. Rezultat stola, poredak i rejting ponovno se računaju.`;
}

// Options of a change of a finished match: allowNoWinner, the admin confirmed the "Meč ostaje bez pobjednika" warning
export type HandEditOptions = {allowNoWinner?: boolean};

// What a change of a finished match did: reopened, the match is back in play at its table (reopenMatch)
export type HandEditOutcome = {reopened: boolean};

const finishedMatchSelect = {
  id: true,
  round_id: true,
  player_pair1_score: true,
  player_pair2_score: true,
  score_threshold: true,
  time_expired: true,
  match_date: true,
  start_time: true,
  end_time: true,
  belaResults: {
    orderBy: {result_id: "asc"},
    select: {
      player_pair1_game_points: true,
      player_pair2_game_points: true,
      player_pair1_announcement_points: true,
      player_pair2_announcement_points: true,
      player_pair1_total_points: true,
      player_pair2_total_points: true,
      trump_caller_team: true,
      pass: true,
      complete_victory: true,
      belaPlayerAnnouncements: {select: {team: true, announcement_type: true}},
    },
  },
} as const;

type FinishedMatchRow = Prisma.MatchGetPayload<{select: typeof finishedMatchSelect}>;

// The table's won matches per team: a match without a winner counts for neither team
function roundWins(matches: FinishedScore[]) {
  const winners = matches.map(finishedMatchWinner);
  return {team1_wins: winners.filter((w) => w === 1).length, team2_wins: winners.filter((w) => w === 2).length};
}

// The clock of a match going back in play: its start moved on by the time it stood closed, so it has the time it had
// left when it was closed
type ReopenClock = {startedAt: Date; endsAt: Date};

/**
 * Whether a finished match left without a winner can go back in play: the reason it can't, or its clock. The players
 * go on with it only at a table of tonight (a league night, a tournament day) while nothing came after it: no later
 * match at the table (one already opened is fine while it has no hand), and no next Kolo of its league or tournament
 * made yet, not even a draft. A match without a time it had left (no start or end stored, or none left when it was
 * closed) isn't reopened either. Otherwise only the admin adds its hands (or unlocks a tournament table, Otključaj
 * partiju).
 *
 * The table's open match is locked first, so a player's hand saved into it at the same moment is either counted here
 * or waits until this change is done (and then finds its match gone).
 */
async function reopenCheck(tx: Tx, match: FinishedMatchRow): Promise<{why: string} | ReopenClock> {
  if (match.round_id == null) return {why: "Meč nije ni za jednim stolom"};
  const round = await tx.round.findUnique({
    where: {id: match.round_id},
    select: {
      round_number: true,
      round_date: true,
      location_slot: true,
      status: true,
      attendance: true,
      leagueRounds: {select: {league_id: true}},
      tournamentRounds: {select: {tournament_id: true}},
    },
  });
  if (!round || round.status !== "PUBLISHED") return {why: "Stol nije objavljen"};
  if (round.attendance === "NO_SHOW" || round.attendance === "SKIPPED") return {why: "Stol nije odigran"};
  if (round.round_date?.getTime() !== leagueNight().getTime()) return {why: "Stol nije od večeras"};
  if ((await tx.match.count({where: {round_id: match.round_id, id: {gt: match.id}}})) > 0) return {why: "Za stolom je već odigran sljedeći meč"};
  await tx.$queryRaw`SELECT id FROM "OngoingMatch" WHERE round_id = ${match.round_id} FOR UPDATE`;
  if ((await tx.ongoingBelaResult.count({where: {match: {round_id: match.round_id}}})) > 0) return {why: "Za stolom se već igra sljedeći meč"};
  const leagues = round.leagueRounds.map((l) => l.league_id);
  const tournaments = round.tournamentRounds.map((t) => t.tournament_id);
  const nextKolo = await tx.round.count({
    where: {
      round_number: {gt: round.round_number ?? 0},
      // at a place of a two-place night, that place's next Kolo (the other place goes at its own pace)
      OR: [{leagueRounds: {some: {league_id: {in: leagues}}}, ...(round.location_slot != null && {location_slot: round.location_slot})}, {tournamentRounds: {some: {tournament_id: {in: tournaments}}}}],
    },
  });
  if (nextKolo > 0) return {why: "Sljedeće kolo je već složeno"};

  if (!match.start_time || !match.end_time) return {why: "Meč nema zapisano vrijeme"};
  const startedAt = new Date(Date.now() - (match.end_time.getTime() - match.start_time.getTime()));
  const endsAt = matchDeadline(startedAt, await gameMinutesOf(tx, match.round_id));
  if (endsAt.getTime() <= Date.now()) return {why: "Meču je vrijeme već isteklo"};
  return {startedAt, endsAt};
}

/**
 * Puts a finished match back in play at its table (reopenCheck allowed it): it is the table's match being played
 * again, with its hands (and their zvanja) and the time it had left. The empty match its closing opened is dropped, and
 * a closed table opens again: it no longer counts in the standings and the ratings until it closes.
 */
async function reopenMatch(tx: Tx, match: FinishedMatchRow, score: {player_pair1_score: number; player_pair2_score: number}, clock: ReopenClock) {
  const roundId = match.round_id!;
  await tx.ongoingMatch.deleteMany({where: {round_id: roundId}});
  await tx.ongoingMatch.create({
    data: {
      round_id: roundId,
      ...score,
      score_threshold: match.score_threshold,
      match_date: match.match_date ?? clock.startedAt,
      start_time: clock.startedAt,
      started_at: clock.startedAt,
      ends_at: clock.endsAt,
      belaResults: {
        create: match.belaResults.map((r) => ({
          player_pair1_game_points: r.player_pair1_game_points,
          player_pair2_game_points: r.player_pair2_game_points,
          player_pair1_announcement_points: r.player_pair1_announcement_points,
          player_pair2_announcement_points: r.player_pair2_announcement_points,
          player_pair1_total_points: r.player_pair1_total_points,
          player_pair2_total_points: r.player_pair2_total_points,
          trump_caller_team: r.trump_caller_team,
          pass: r.pass,
          complete_victory: r.complete_victory,
          belaPlayerAnnouncements: {create: r.belaPlayerAnnouncements.map((a) => ({team: a.team, announcement_type: a.announcement_type}))},
        })),
      },
    },
  });
  await tx.match.delete({where: {id: match.id}});

  const round = await tx.round.findUniqueOrThrow({
    where: {id: roundId},
    select: {
      open: true,
      team1_id: true,
      team2_id: true,
      attendance: true,
      leagueRounds: {select: {league_id: true}},
      matches: {select: {player_pair1_score: true, player_pair2_score: true, score_threshold: true, time_expired: true}},
    },
  });
  await tx.round.update({where: {id: roundId}, data: {open: true, active: true, ...roundWins(round.matches)}});
  if (round.open) return;
  for (const {league_id} of round.leagueRounds) {
    await recalcTeamScores(tx, league_id, [round.team1_id, round.team2_id]);
  }
  if (isRatedRound(round)) await replayRatings(tx);
}

/**
 * After a finished match's hands changed: its score, the round's wins, and for a finished round the standings (and
 * the ratings when the round's outcome changed).
 *
 * A match closed by Vrijeme partije goes to the team with more points, as it did when the time ran out; a level score
 * leaves it without a winner. A match closed with time left that no team has won any more (nobody over 1001) goes back
 * in play (reopenMatch) when nothing came after it; otherwise it is left without a winner until the admin adds its
 * hands. A match left without a winner that had one needs the admin's confirmation.
 */
async function recountFinishedMatch(tx: Tx, matchId: number, allowNoWinner: boolean): Promise<HandEditOutcome> {
  const sums = await tx.belaResult.aggregate({
    where: {match_id: matchId},
    _sum: {player_pair1_total_points: true, player_pair2_total_points: true},
  });
  const before = await tx.match.findUniqueOrThrow({where: {id: matchId}, select: finishedMatchSelect});
  const score = {player_pair1_score: sums._sum.player_pair1_total_points ?? 0, player_pair2_score: sums._sum.player_pair2_total_points ?? 0};
  const after = {...before, ...score};
  if (!before.time_expired && finishedMatchWinner(after) == null) {
    const check = await reopenCheck(tx, before);
    if (!("why" in check)) {
      await reopenMatch(tx, before, score, check);
      return {reopened: true};
    }
    if (!allowNoWinner && finishedMatchWinner(before) != null) throw new NoWinnerWarning(noWinnerAddHandsWarning(after, check.why));
  }
  const warning = allowNoWinner ? null : noWinnerWarning(before, after);
  if (warning) throw new NoWinnerWarning(warning);
  const match = await tx.match.update({
    where: {id: matchId},
    data: score,
    select: {round_id: true},
  });
  if (match.round_id == null) return {reopened: false};

  const round = await tx.round.findUniqueOrThrow({
    where: {id: match.round_id},
    select: {
      id: true,
      open: true,
      team1_id: true,
      team2_id: true,
      team1_wins: true,
      team2_wins: true,
      attendance: true,
      round_number: true,
      matches_per_round: true,
      majority: true,
      leagueRounds: {select: {league_id: true}},
      tournamentRounds: {select: {tournament_id: true}},
      matches: {select: {player_pair1_score: true, player_pair2_score: true, score_threshold: true, time_expired: true}},
    },
  });
  // a match without a winner (the admin confirmed it) counts for neither team
  const wins = roundWins(round.matches);
  if (round.majority) await refusePlayoffChange(tx, round, wins);
  await tx.round.update({where: {id: round.id}, data: wins});

  if (round.open) return {reopened: false};
  for (const {league_id} of round.leagueRounds) {
    await recalcTeamScores(tx, league_id, [round.team1_id, round.team2_id]);
  }
  const outcome = (a: number, b: number) => Math.sign(a - b);
  if (isRatedRound(round) && outcome(round.team1_wins, round.team2_wins) !== outcome(wins.team1_wins, wins.team2_wins)) {
    await replayRatings(tx);
  }
  return {reopened: false};
}

// A playoff table's correction (DECISIONS 168 F): the match keeps a winner once it had one, a table being played isn't
// decided by it, and a correction that changes who goes on waits until the next round is deleted. A next round that is
// only a draft doesn't stop it (DECISIONS 205): the clock makes a deleted draft again at once, so it could never be
// deleted for long enough, and the draft is made again with the new winner (afterStagedCorrection)
export const PLAYOFF_NEXT_PUBLISHED = "Ispravak mijenja tko ide dalje, a sljedeća runda je već objavljena: obriši je pa ispravi rezultat.";

async function refusePlayoffChange(
  tx: Tx,
  round: {open: boolean; team1_wins: number; team2_wins: number; matches_per_round: number; round_number: number | null; tournamentRounds: {tournament_id: number}[]},
  wins: {team1_wins: number; team2_wins: number}
) {
  const before = playoffMatchWinner(round.team1_wins, round.team2_wins, round.matches_per_round);
  const after = playoffMatchWinner(wins.team1_wins, wins.team2_wins, round.matches_per_round);
  if (round.open) {
    if (after != null) throw new InvalidResultError("Ispravak bi odlučio meč playoffa dok se za stolom igra sljedeća partija.");
    return;
  }
  if (after == null) throw new InvalidResultError("Ispravak bi ostavio meč playoffa bez pobjednika.");
  if (after === before) return;
  const next = await tx.round.count({
    where: {
      round_number: {gt: round.round_number ?? 0},
      status: "PUBLISHED",
      tournamentRounds: {some: {tournament_id: {in: round.tournamentRounds.map((x) => x.tournament_id)}}},
    },
  });
  if (next > 0) throw new InvalidResultError(PLAYOFF_NEXT_PUBLISHED);
}

// Runs a change of a finished match's hands with the round locked, then recounts
async function changeFinishedMatch(matchId: number, change: (tx: Tx) => Promise<void>, options: HandEditOptions): Promise<HandEditOutcome> {
  let roundId: number | null = null;
  const outcome = await prisma.$transaction(async (tx) => {
    const match = await tx.match.findUnique({where: {id: matchId}, select: {round_id: true}});
    if (!match) throw new NotFoundError("Meč ne postoji.");
    roundId = match.round_id;
    if (match.round_id != null) await lockRound(tx, match.round_id);
    await change(tx);
    return recountFinishedMatch(tx, matchId, options.allowNoWinner === true);
  }, {timeout: 60000});
  // Švicarac + playoff: a corrected result can move the drop line, so a waiting draft seating other teams is made again
  await afterStagedCorrection(roundId);
  return outcome;
}

export type HandTarget = {kind: "ongoing"} | {kind: "finished"; matchId: number};

export async function addHand(roundId: number, target: HandTarget, hand: AdminHand, options: HandEditOptions = {}): Promise<HandEditOutcome> {
  const {declarations} = await assertEditableTable(roundId);
  if (target.kind === "ongoing") {
    // a table that hasn't started gets its first match here (refused when the round is over)
    const ongoing =
      (await prisma.ongoingMatch.findFirst({where: {round_id: roundId}, orderBy: {id: "desc"}, select: {id: true}})) ??
      (await createOngoingMatch({round_id: roundId}));
    const result = adminHandToResult(hand, ongoing.id);
    await createBelaResult(result, (r) => r, {admin: true});
    return {reopened: false};
  }

  const match = await prisma.match.findUnique({where: {id: target.matchId}, select: {round_id: true}});
  if (!match || match.round_id !== roundId) throw new NotFoundError("Taj meč nije za ovim stolom.");
  const result = adminHandToResult(hand, target.matchId);
  assertDeclarations(declarations, result);
  return changeFinishedMatch(target.matchId, async (tx) => {
    await tx.belaResult.create({data: transformBelaResult(result)});
  }, options);
}

/**
 * Whose hand it is. These two routes get only a hand's id, so the table it was played at is looked up through its
 * match, and the table says whose it is (refuseUnlessMyTable, DECISIONS #86). A hand with no table left (its round was
 * deleted) is nobody's but the admin's.
 */
export async function refuseUnlessMyHand(kind: HandKind, resultId: number, viewer: Viewer): Promise<void> {
  const roundId =
    kind === "ongoing"
      ? (await prisma.ongoingBelaResult.findUnique({where: {result_id: resultId}, select: {match: {select: {round_id: true}}}}))?.match.round_id
      : (await prisma.belaResult.findUnique({where: {result_id: resultId}, select: {match: {select: {round_id: true}}}}))?.match.round_id;
  if (roundId == null) throw new NotFoundError("Igra ne postoji.");
  await refuseUnlessMyTable(roundId, viewer);
}

export async function updateHand(kind: HandKind, resultId: number, hand: AdminHand, options: HandEditOptions = {}): Promise<HandEditOutcome> {
  if (kind === "ongoing") {
    const stored = await prisma.ongoingBelaResult.findUnique({where: {result_id: resultId}, select: {match_id: true}});
    if (!stored) throw new NotFoundError("Igra ne postoji.");
    const result = adminHandToResult(hand, stored.match_id);
    await updateOngoingBelaResult({result_id: resultId, resultData: result, normalize: (r) => r, admin: true});
    return {reopened: false};
  }

  const stored = await prisma.belaResult.findUnique({
    where: {result_id: resultId},
    select: {match_id: true, match: {select: {round: {select: {declarations: true}}}}},
  });
  if (!stored) throw new NotFoundError("Igra ne postoji.");
  const result = adminHandToResult(hand, stored.match_id);
  assertDeclarations(stored.match.round?.declarations ?? true, result);
  const {announcements, match_id: _matchId, ...data} = result;
  void _matchId;
  return changeFinishedMatch(stored.match_id, async (tx) => {
    await tx.belaResult.update({where: {result_id: resultId}, data});
    await tx.belaPlayerAnnouncement.deleteMany({where: {result_id: resultId}});
    if (announcements?.length) {
      await tx.belaPlayerAnnouncement.createMany({
        data: announcements.map((a) => ({result_id: resultId, team: a.team, announcement_type: a.announcement_type})),
      });
    }
  }, options);
}

export async function deleteHand(kind: HandKind, resultId: number, options: HandEditOptions = {}): Promise<HandEditOutcome> {
  if (kind === "ongoing") {
    await prisma.$transaction(async (tx) => {
      const [hand] = await tx.$queryRaw<{match_id: number; player_pair1_total_points: number; player_pair2_total_points: number}[]>`
          SELECT match_id, player_pair1_total_points, player_pair2_total_points
          FROM "OngoingBelaResult" WHERE result_id = ${resultId} FOR UPDATE`;
      if (!hand) throw new NotFoundError("Igra ne postoji.");
      // the match row is locked by the update, so a hand saved at the same moment is applied before or after this
      await tx.ongoingMatch.update({
        where: {id: hand.match_id},
        data: {
          player_pair1_score: {decrement: hand.player_pair1_total_points},
          player_pair2_score: {decrement: hand.player_pair2_total_points},
        },
      });
      await tx.ongoingBelaResult.delete({where: {result_id: resultId}});
    });
    return {reopened: false};
  }

  const stored = await prisma.belaResult.findUnique({where: {result_id: resultId}, select: {match_id: true}});
  if (!stored) throw new NotFoundError("Igra ne postoji.");
  return changeFinishedMatch(stored.match_id, async (tx) => {
    await tx.belaResult.delete({where: {result_id: resultId}});
  }, options);
}

// Finishes the table's match in progress (as "Završi meč" on the scoreboard)
export async function finishTableMatch(roundId: number): Promise<FinishMatchOutcome> {
  const ongoing = await prisma.ongoingMatch.findFirst({where: {round_id: roundId}, orderBy: {id: "desc"}, select: {id: true}});
  if (!ongoing) throw new NotFoundError("Za ovim stolom se trenutno ne igra meč.");
  return finishOngoingMatch(ongoing.id);
}
