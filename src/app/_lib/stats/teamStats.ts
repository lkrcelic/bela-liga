// A team's statistics (STATISTIKA_PLAN.md package 1, O9–O43, O58, O60, O73–O84, O89; canvas Ekipa · redizajn S1, S2,
// D1): pure functions over finished partije (Match) and their dijeljenja (BelaResult). The loader
// (service/stats/load.ts) hands them every counted partija of a scope (O20, O61); the averages ("prosjek") are the
// pooled figures of every team in the same scope (O17).
import type {CompetitionKind} from "@/app/_interfaces/teamPage";
import {count, NOUN} from "@/app/_lib/ui/text";

export type Side = 1 | 2;
export type ZvanjeType = 20 | 50 | 100 | 150 | 200;
export const ZVANJA: ZvanjeType[] = [20, 50, 100, 150, 200];

// One dijeljenje: who called the trump (null: nobody, an old row), whether the caller passed, a štiglja, each side's
// game, zvanja and total points, and each side's zvanja by kind
export type StatHand = {
  caller: Side | null;
  pass: boolean;
  stiglja: boolean;
  game: [number, number];
  ann: [number, number];
  total: [number, number];
  zvanja: [ZvanjeType[], ZvanjeType[]];
};

// One finished partija of a table: the table's teams (team1 is side 1), its score, whether it ended on time, when it
// started and ended (null before the clock was kept), and its hands (none: only its score was entered)
export type StatMatch = {
  id: number;
  roundId: number;
  competition: {kind: CompetitionKind; id: number; name: string};
  date: string; // YYYY-MM-DD
  kolo: number;
  team1: number;
  team2: number;
  names: [string, string];
  score: [number, number];
  timeExpired: boolean;
  start: Date | null;
  end: Date | null;
  hands: StatHand[];
};

// Bela figures (Adut, Zvanja, Štiglje) show from this many partije with hands on (O16, O60)
export const STATS_THRESHOLD = 20;
// Tempo counts partije from October 2026 on, when the app started keeping their clock (O41)
export const TEMPO_FROM = "2026-10-01";

// ---------- what one side gathers ----------

type Acc = {
  partije: number;
  won: number;
  lost: number;
  pointsFor: number;
  pointsAgainst: number;
  // partije with hands on, and their dijeljenja
  belaPartije: number;
  hands: number;
  called: number;
  passed: number;
  oppCalled: number;
  oppFell: number;
  calledTotal: number;
  calledGame: number;
  notCalled: number;
  notCalledTotal: number;
  notCalledGame: number;
  annPoints: number;
  annCount: number;
  byKind: Record<ZvanjeType, number>;
  stiglje: number;
  stigljeAgainst: number;
  kontra: number;
  tempoPartije: number;
  tempoMinutes: number;
};

const emptyAcc = (): Acc => ({
  partije: 0,
  won: 0,
  lost: 0,
  pointsFor: 0,
  pointsAgainst: 0,
  belaPartije: 0,
  hands: 0,
  called: 0,
  passed: 0,
  oppCalled: 0,
  oppFell: 0,
  calledTotal: 0,
  calledGame: 0,
  notCalled: 0,
  notCalledTotal: 0,
  notCalledGame: 0,
  annPoints: 0,
  annCount: 0,
  byKind: {20: 0, 50: 0, 100: 0, 150: 0, 200: 0},
  stiglje: 0,
  stigljeAgainst: 0,
  kontra: 0,
  tempoPartije: 0,
  tempoMinutes: 0,
});

const sideIndex = (s: Side) => s - 1;
export const winnerOf = (m: Pick<StatMatch, "score">): Side | null => (m.score[0] > m.score[1] ? 1 : m.score[1] > m.score[0] ? 2 : null);

// a partija's minutes on the clock (null: no clock, or it ran out of time, which says nothing of the pace)
export const TEMPO_MIN = 5;
export function minutesOf(m: Pick<StatMatch, "start" | "end" | "timeExpired" | "date">): number | null {
  if (m.timeExpired || !m.start || !m.end || m.date < TEMPO_FROM) return null;
  const min = (m.end.getTime() - m.start.getTime()) / 60_000;
  // under 5 minutes the partija was written in afterwards, not played (no partija to 1001 is that quick)
  return min >= TEMPO_MIN && min < 240 ? min : null;
}

// The caller fell: it didn't pass, or the other side took every trick (a kontra štiglja is saved as passed, 252 : 0 for
// the side that took it, but for the caller it is a fall, O31)
export function callerFell(h: Pick<StatHand, "caller" | "pass" | "stiglja" | "game">): boolean {
  if (h.caller == null) return false;
  if (!h.pass) return true;
  const taker: Side | null = h.stiglja ? (h.game[0] > 0 ? 1 : h.game[1] > 0 ? 2 : null) : null;
  return taker != null && taker !== h.caller;
}

function addSide(acc: Acc, m: StatMatch, side: Side) {
  const me = sideIndex(side);
  const them = 1 - me;
  const winner = winnerOf(m);
  acc.partije++;
  if (winner === side) acc.won++;
  else if (winner != null) acc.lost++;
  acc.pointsFor += m.score[me];
  acc.pointsAgainst += m.score[them];
  const minutes = minutesOf(m);
  if (minutes != null) {
    acc.tempoPartije++;
    acc.tempoMinutes += minutes;
  }
  if (m.hands.length === 0) return;
  acc.belaPartije++;
  for (const h of m.hands) {
    acc.hands++;
    // the game points a side scored: when the caller falls, every trick's points go to the other side (O31)
    const fell = callerFell(h);
    const game = fell ? (h.caller === side ? 0 : h.game[0] + h.game[1]) : h.game[me];
    if (h.caller === side) {
      acc.called++;
      if (!fell) acc.passed++;
      acc.calledTotal += h.total[me];
      acc.calledGame += game;
    } else {
      acc.notCalled++;
      acc.notCalledTotal += h.total[me];
      acc.notCalledGame += game;
      if (h.caller != null) {
        acc.oppCalled++;
        if (fell) acc.oppFell++;
      }
    }
    acc.annPoints += h.ann[me];
    acc.annCount += h.zvanja[me].length;
    for (const z of h.zvanja[me]) acc.byKind[z]++;
    // a štiglja is the side that took every trick (it has game points, the other none); a kontra štiglja is one taken
    // when the other side called (O31: for the caller it is a fall)
    if (h.stiglja && h.game[me] > 0) {
      acc.stiglje++;
      if (h.caller != null && h.caller !== side) acc.kontra++;
    }
    if (h.stiglja && h.game[them] > 0) acc.stigljeAgainst++;
  }
}

function addAcc(a: Acc, b: Acc): Acc {
  const out = emptyAcc();
  for (const k of Object.keys(out) as (keyof Acc)[]) {
    if (k === "byKind") continue;
    (out[k] as number) = (a[k] as number) + (b[k] as number);
  }
  for (const z of ZVANJA) out.byKind[z] = a.byKind[z] + b.byKind[z];
  return out;
}

// every team's figures over the partije of a scope
export function accumulate(matches: StatMatch[]): Map<number, Acc> {
  const byTeam = new Map<number, Acc>();
  const of = (team: number) => {
    let a = byTeam.get(team);
    if (!a) byTeam.set(team, (a = emptyAcc()));
    return a;
  };
  for (const m of matches) {
    addSide(of(m.team1), m, 1);
    addSide(of(m.team2), m, 2);
  }
  return byTeam;
}

// ---------- what the screen shows ----------

const ratio = (a: number, b: number): number | null => (b > 0 ? a / b : null);
const pct = (a: number, b: number): number | null => (b > 0 ? Math.round((a / b) * 100) : null);
const round1 = (x: number | null) => (x == null ? null : Math.round(x * 10) / 10);
const round2 = (x: number | null) => (x == null ? null : Math.round(x * 100) / 100);
const whole = (x: number | null) => (x == null ? null : Math.round(x));

// a figure with the average of every team in the scope
export type Figure = {value: number | null; avg: number | null};

export type FormRow = {
  match_id: number;
  round_id: number;
  competition: {kind: CompetitionKind; id: number; name: string};
  opponent: string;
  opponent_id: number;
  won: boolean;
  score: [number, number]; // ours, theirs
  date: string;
  kolo: number;
};

export type StreakFact = {kind: "win" | "loss"; n: number};
export type LongestStreak = {n: number; month: string} | null;

export type RecordKind = "biggest" | "thinnest" | "zvanja" | "stiglje";
export type StatRecord = {
  kind: RecordKind;
  value: number;
  // the line under it: the score and the opponent, the date
  match: {id: number; round_id: number; competition: {kind: CompetitionKind; id: number; name: string}; opponent: string; date: string; score: [number, number]};
  extra?: string;
};

// The scope a team's statistics cover: every competition, or one league or tournament (package 2, O14)
export type StatsScope = {kind: "all"} | {kind: CompetitionKind; id: number; name: string};

export type TeamStats = {
  team_id: number;
  scope: StatsScope;
  // the blue counter on top, as Kuća slavnih's for this team (the user, 20.12., DECISIONS 206): the leagues and
  // tournaments it played, partije, dijeljenja, its štiglje, its points, its zvanja shown and the hours it played
  counter: {leagues: number; tournaments: number; partije: number; dijeljenja: number; stiglje: number; bodovi: number; broj_zvanja: number; sati: number};
  // partije with hands on: the threshold counts these (O60)
  bela_partije: number;
  threshold: number;
  unlocked: boolean;
  results: {
    partije: number;
    won: number;
    lost: number;
    win_pct: number | null;
    points_for: number;
    points_against: number;
    points_per: number | null;
    diff_total: number;
    diff_per: number | null;
    streak: StreakFact | null;
    longest_win: LongestStreak;
    longest_loss: LongestStreak;
    form: FormRow[];
  };
  adut: {
    zovete: Figure;
    prodjete: Figure;
    srusite: Figure;
    bodovi_zovete: Figure;
    bodovi_igre_zovete: Figure;
    bodovi_ne_zovete: Figure;
    bodovi_igre_ne_zovete: Figure;
  } | null;
  graph: {points: {team_id: number; x: number; y: number; me: boolean}[]; avg_x: number | null; avg_y: number | null; teams: number} | null;
  zvanja: {
    ukupno_bodova: number;
    broj: number;
    po_partiji: Figure;
    broj_po_partiji: number | null;
    po_vrsti: Record<ZvanjeType, number>;
    // no "Zvanja protivnika po partiji" (the user, 20.12., DECISIONS 204)
  } | null;
  stiglje: {ukupno: number; po_partiji: Figure; primljene: number; primljene_po_partiji: Figure; kontra: number} | null;
  tempo: {minutes: number | null; all: number | null} | null;
  records: StatRecord[];
};

const MONTHS_OF = ["siječanj", "veljača", "ožujak", "travanj", "svibanj", "lipanj", "srpanj", "kolovoz", "rujan", "listopad", "studeni", "prosinac"];
// "studeni 2026." for a streak
export function monthOf(date: string): string {
  const m = /^(\d{4})-(\d{2})/.exec(date);
  return m ? `${MONTHS_OF[Number(m[2]) - 1]} ${m[1]}.` : date;
}

// the team's partije in the order they were played
export function ordered(matches: StatMatch[], teamId: number): StatMatch[] {
  return matches
    .filter((m) => m.team1 === teamId || m.team2 === teamId)
    .sort((a, b) => a.date.localeCompare(b.date) || a.kolo - b.kolo || a.id - b.id);
}

// the current streak (wins or losses since the last partija of the other kind) and the longest of each, with the month
// it ended in
export function streaks(own: StatMatch[], teamId: number): {streak: StreakFact | null; longest_win: LongestStreak; longest_loss: LongestStreak} {
  let run: StreakFact | null = null;
  let bestWin: LongestStreak = null;
  let bestLoss: LongestStreak = null;
  for (const m of own) {
    const w = winnerOf(m);
    if (w == null) continue;
    const kind = (m.team1 === teamId ? 1 : 2) === w ? "win" : "loss";
    run = run && run.kind === kind ? {kind, n: run.n + 1} : {kind, n: 1};
    const best = kind === "win" ? bestWin : bestLoss;
    if (!best || run.n > best.n) {
      if (kind === "win") bestWin = {n: run.n, month: monthOf(m.date)};
      else bestLoss = {n: run.n, month: monthOf(m.date)};
    }
  }
  return {streak: run, longest_win: bestWin, longest_loss: bestLoss};
}

const matchRef = (m: StatMatch, teamId: number) => {
  const mine = m.team1 === teamId ? 0 : 1;
  return {
    id: m.id,
    round_id: m.roundId,
    competition: m.competition,
    opponent: m.names[1 - mine],
    date: m.date,
    score: [m.score[mine], m.score[1 - mine]] as [number, number],
  };
};

// Rekordi ekipe (O43, O58): the biggest and the thinnest win (not one ended by the clock), the most zvanja points and
// štiglje in one partija. A tie keeps the first time. No fastest partija: a partija can be played and written in
// afterwards in a few minutes, so its time says nothing (the user, 20.12.). No most points in one dijeljenje either
// (the user, 21.12., DECISIONS 214).
export function teamRecords(own: StatMatch[], teamId: number): StatRecord[] {
  const out: StatRecord[] = [];
  const keep = (kind: RecordKind, value: number, m: StatMatch, better: (a: number, b: number) => boolean, extra?: string) => {
    const i = out.findIndex((r) => r.kind === kind);
    if (i < 0) out.push({kind, value, match: matchRef(m, teamId), ...(extra ? {extra} : {})});
    else if (better(value, out[i].value)) out[i] = {kind, value, match: matchRef(m, teamId), ...(extra ? {extra} : {})};
  };
  const more = (a: number, b: number) => a > b;
  const less = (a: number, b: number) => a < b;
  for (const m of own) {
    const me = m.team1 === teamId ? 0 : 1;
    const won = winnerOf(m) === ((me + 1) as Side);
    const diff = m.score[me] - m.score[1 - me];
    if (won) keep("biggest", diff, m, more);
    if (won && !m.timeExpired) keep("thinnest", diff, m, less);
    if (m.hands.length > 0) {
      const ann = m.hands.reduce((s, h) => s + h.ann[me], 0);
      const n = m.hands.reduce((s, h) => s + h.zvanja[me].length, 0);
      if (ann > 0) keep("zvanja", ann, m, more, count(n, NOUN.zvanje));
      const st = m.hands.filter((h) => h.stiglja && h.game[me] > 0).length;
      if (st > 0) keep("stiglje", st, m, more);
    }
  }
  const ORDER: RecordKind[] = ["biggest", "thinnest", "zvanja", "stiglje"];
  return ORDER.map((k) => out.find((r) => r.kind === k)).filter((r): r is StatRecord => r != null);
}

// The team's statistics over a scope's partije; every team's figures in the same scope make the averages
export function teamStats(matches: StatMatch[], teamId: number, scope: StatsScope = {kind: "all"}): TeamStats {
  const byTeam = accumulate(matches);
  const a = byTeam.get(teamId) ?? emptyAcc();
  const all = Array.from(byTeam.values()).reduce(addAcc, emptyAcc());
  const own = ordered(matches, teamId);
  const st = streaks(own, teamId);
  const unlocked = a.belaPartije >= STATS_THRESHOLD;
  const form: FormRow[] = own
    .slice(-10)
    .reverse()
    .filter((m) => winnerOf(m) != null)
    .map((m) => {
      const me = m.team1 === teamId ? 0 : 1;
      return {
        match_id: m.id,
        round_id: m.roundId,
        competition: m.competition,
        opponent: m.names[1 - me],
        opponent_id: me === 0 ? m.team2 : m.team1,
        won: winnerOf(m) === ((me + 1) as Side),
        score: [m.score[me], m.score[1 - me]],
        date: m.date,
        kolo: m.kolo,
      };
    });
  const fig = (v: number | null, avg: number | null): Figure => ({value: v, avg});

  // Graf hrabrosti (O18): every team with enough partije, how often it calls and how often it passes
  const graphTeams = Array.from(byTeam.entries()).filter(([, x]) => x.belaPartije >= STATS_THRESHOLD && x.hands > 0 && x.called > 0);
  const graph = unlocked
    ? {
        points: graphTeams.map(([id, x]) => ({team_id: id, x: Math.round((x.called / x.hands) * 1000) / 10, y: Math.round((x.passed / x.called) * 1000) / 10, me: id === teamId})),
        avg_x: round1(ratio(all.called * 100, all.hands)),
        avg_y: round1(ratio(all.passed * 100, all.called)),
        teams: graphTeams.length,
      }
    : null;

  const played = (kind: CompetitionKind) => new Set(own.filter((m) => m.competition.kind === kind).map((m) => m.competition.id)).size;
  return {
    team_id: teamId,
    scope,
    counter: {
      leagues: played("league"),
      tournaments: played("tournament"),
      partije: a.partije,
      dijeljenja: a.hands,
      stiglje: a.stiglje,
      bodovi: a.pointsFor,
      broj_zvanja: a.annCount,
      sati: Math.round(a.tempoMinutes / 60),
    },
    bela_partije: a.belaPartije,
    threshold: STATS_THRESHOLD,
    unlocked,
    results: {
      partije: a.partije,
      won: a.won,
      lost: a.lost,
      win_pct: pct(a.won, a.won + a.lost),
      points_for: a.pointsFor,
      points_against: a.pointsAgainst,
      points_per: whole(ratio(a.pointsFor, a.partije)),
      diff_total: a.pointsFor - a.pointsAgainst,
      diff_per: whole(ratio(a.pointsFor - a.pointsAgainst, a.partije)),
      ...st,
      form,
    },
    adut: unlocked
      ? {
          zovete: fig(pct(a.called, a.hands), pct(all.called, all.hands)),
          prodjete: fig(pct(a.passed, a.called), pct(all.passed, all.called)),
          srusite: fig(pct(a.oppFell, a.oppCalled), pct(all.oppFell, all.oppCalled)),
          bodovi_zovete: fig(whole(ratio(a.calledTotal, a.called)), whole(ratio(all.calledTotal, all.called))),
          bodovi_igre_zovete: fig(whole(ratio(a.calledGame, a.called)), whole(ratio(all.calledGame, all.called))),
          bodovi_ne_zovete: fig(whole(ratio(a.notCalledTotal, a.notCalled)), whole(ratio(all.notCalledTotal, all.notCalled))),
          bodovi_igre_ne_zovete: fig(whole(ratio(a.notCalledGame, a.notCalled)), whole(ratio(all.notCalledGame, all.notCalled))),
        }
      : null,
    graph,
    zvanja: unlocked
      ? {
          ukupno_bodova: a.annPoints,
          broj: a.annCount,
          po_partiji: fig(whole(ratio(a.annPoints, a.belaPartije)), whole(ratio(all.annPoints, all.belaPartije))),
          broj_po_partiji: round1(ratio(a.annCount, a.belaPartije)),
          po_vrsti: a.byKind,
        }
      : null,
    stiglje: unlocked
      ? {
          ukupno: a.stiglje,
          po_partiji: fig(round2(ratio(a.stiglje, a.belaPartije)), round2(ratio(all.stiglje, all.belaPartije))),
          primljene: a.stigljeAgainst,
          primljene_po_partiji: fig(round2(ratio(a.stigljeAgainst, a.belaPartije)), round2(ratio(all.stigljeAgainst, all.belaPartije))),
          kontra: a.kontra,
        }
      : null,
    tempo: unlocked ? {minutes: whole(ratio(a.tempoMinutes, a.tempoPartije)), all: whole(ratio(all.tempoMinutes, all.tempoPartije))} : null,
    records: unlocked ? teamRecords(own, teamId) : [],
  };
}

// ---------- the difference tag (O75) ----------

// "+4" beside the average: green where more is clearly better, grey elsewhere (calling more or passing more is a
// style; fewer štiglje or zvanja against you is better, so those stay grey too)
export type DiffTone = "up" | "neutral";
export function diffTag(f: Figure, decimals = 0, betterWhenMore = false): {text: string; tone: DiffTone} | null {
  if (f.value == null || f.avg == null) return null;
  const d = Math.round((f.value - f.avg) * 10 ** decimals) / 10 ** decimals;
  const text = d === 0 ? "0" : `${d > 0 ? "+" : "−"}${Math.abs(d).toFixed(decimals).replace(".", ",")}`;
  return {text, tone: betterWhenMore && d > 0 ? "up" : "neutral"};
}

// "Statistika nakon 20 partija · još N" (O60)
export function remaining(s: Pick<TeamStats, "bela_partije" | "threshold">): number {
  return Math.max(0, s.threshold - s.bela_partije);
}

// ---------- a tournament (O27, O44, O45) ----------

// The partije of one competition (league or tournament)
export const inCompetition = (matches: StatMatch[], kind: CompetitionKind, id: number) => matches.filter((m) => m.competition.kind === kind && m.competition.id === id);

// One row of the tournament's table, as Bela blok's: ours on the left, the tournament's average scaled to our partije on
// the right
export type GameRow = {key: "zvanja" | "padovi" | "rusenja" | "zvao" | "stiglje"; label: string; mi: number; prosjek: number | null};

export type TournamentTeamStats = {
  team_id: number;
  scope: {kind: "tournament"; id: number; name: string};
  // the final place (null while there is none)
  place: number | null;
  // the blue counter on top, as on a league, of the team's partije there (the user, 21.12., DECISIONS 218)
  counter: Omit<TeamStats["counter"], "leagues" | "tournaments">;
  results: Pick<TeamStats["results"], "partije" | "won" | "lost" | "win_pct" | "points_for" | "points_against" | "points_per" | "diff_total" | "diff_per">;
  // partije with hands: the table needs them
  bela_partije: number;
  game: GameRow[];
  po_vrsti: Record<ZvanjeType, number>;
  tempo: {minutes: number | null; all: number | null};
  records: StatRecord[];
};

// A team on one tournament (reduced, O16, O27): Rezultati, the Bela blok table with the tournament's average scaled to
// our partije (O44), zvanja by kind, the tempo and the team's records there; no streak, no form (O25, O45)
export function tournamentStats(matches: StatMatch[], teamId: number, scope: {id: number; name: string}, place: number | null): TournamentTeamStats {
  const own = inCompetition(matches, "tournament", scope.id);
  const byTeam = accumulate(own);
  const a = byTeam.get(teamId) ?? emptyAcc();
  const all = Array.from(byTeam.values()).reduce(addAcc, emptyAcc());
  // the tournament's average per partija of a team, times our partije with hands
  const avg = (total: number) => (all.belaPartije > 0 ? Math.round((total / all.belaPartije) * a.belaPartije) : null);
  const padovi = (x: Acc) => x.called - x.passed;
  return {
    team_id: teamId,
    scope: {kind: "tournament", ...scope},
    place,
    counter: {partije: a.partije, dijeljenja: a.hands, stiglje: a.stiglje, bodovi: a.pointsFor, broj_zvanja: a.annCount, sati: Math.round(a.tempoMinutes / 60)},
    results: {
      partije: a.partije,
      won: a.won,
      lost: a.lost,
      win_pct: pct(a.won, a.won + a.lost),
      points_for: a.pointsFor,
      points_against: a.pointsAgainst,
      points_per: whole(ratio(a.pointsFor, a.partije)),
      diff_total: a.pointsFor - a.pointsAgainst,
      diff_per: whole(ratio(a.pointsFor - a.pointsAgainst, a.partije)),
    },
    bela_partije: a.belaPartije,
    game: [
      {key: "zvanja", label: "Zvanja", mi: a.annPoints, prosjek: avg(all.annPoints)},
      {key: "padovi", label: "Padovi", mi: padovi(a), prosjek: avg(padovi(all))},
      {key: "rusenja", label: "Rušenja", mi: a.oppFell, prosjek: avg(all.oppFell)},
      {key: "zvao", label: "Zvao adut", mi: a.called, prosjek: avg(all.called)},
      {key: "stiglje", label: "Štiglje", mi: a.stiglje, prosjek: avg(all.stiglje)},
    ],
    po_vrsti: a.byKind,
    tempo: {minutes: whole(ratio(a.tempoMinutes, a.tempoPartije)), all: whole(ratio(all.tempoMinutes, all.tempoPartije))},
    records: teamRecords(ordered(own, teamId), teamId),
  };
}
