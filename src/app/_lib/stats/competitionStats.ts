// "Svi" on a league or tournament: its small hall of fame (STATISTIKA_PLAN.md package 3, O21, O46–O51, O85; canvas Ekipa
// · redizajn S5, S6, D3), and Kuća slavnih over every competition (package 4, O52–O54, O59, O62, O86; S7, D4). Pure;
// the loader hands it the counted partije (and for Kuća slavnih the top three places of finished competitions).
import type {CompetitionKind} from "@/app/_interfaces/teamPage";
import {accumulate, callerFell, minutesOf, ordered, streaks, teamRecords, type StatMatch, type StatRecord} from "./teamStats";

// the counter on top (O46): partije · dijeljenja · štiglje · points scored · how many zvanja were shown (bela, terca,
// četiri, pedeset…) · the points they brought (the user, 20.12.) · hours of play (from
// October 2026)
export type HallCounter = {partije: number; dijeljenja: number; stiglje: number; bodovi: number; broj_zvanja: number; zvanja: number; sati: number};

// Postoci (O51): how often a dijeljenje has a zvanje, a 50, a 100, a 150 or 200, a fall of the caller, a štiglja
export type HallPercent = {key: "zvanje" | "z50" | "z100" | "z150" | "pad" | "stiglja"; label: string; value: number | null};

// one line of a list: the team and its figure (what it is: the list's unit)
export type HallLine = {team_id: number; team_name: string; value: number};
export type HallListKey = "prolaz" | "hrabri" | "rusi" | "zvanja" | "stiglje" | "niz";
export type HallList = {key: HallListKey; title: string; unit: "%" | ""; lines: HallLine[]};

// a record of the competition: whose it was, against whom
export type HallRecord = StatRecord & {team: string};

export type CompetitionHall = {
  scope: {kind: CompetitionKind; id: number; name: string};
  counter: HallCounter;
  percents: HallPercent[];
  // every team in order; the screen shows the first three and "Cijeli poredak" (no threshold, O50)
  lists: HallList[];
  records: HallRecord[];
  // the viewer's team that played here (the Moja ekipa pill, O77), null for anyone else
  my_team_id: number | null;
};

const pct1 = (a: number, b: number): number | null => (b > 0 ? Math.round((a / b) * 1000) / 10 : null);

// the counter and Postoci, over every dijeljenje
function countsOf(matches: StatMatch[]): {counter: HallCounter; percents: HallPercent[]} {
  let hands = 0,
    withZvanje = 0,
    z50 = 0,
    z100 = 0,
    z150 = 0,
    called = 0,
    fell = 0,
    stiglje = 0,
    zvanja = 0,
    brojZvanja = 0,
    bodovi = 0,
    minutes = 0;
  for (const m of matches) {
    bodovi += m.score[0] + m.score[1];
    minutes += minutesOf(m) ?? 0;
    for (const h of m.hands) {
      hands++;
      const all = [...h.zvanja[0], ...h.zvanja[1]];
      zvanja += all.reduce((x, y) => x + y, 0);
      brojZvanja += all.length;
      if (all.length > 0) withZvanje++;
      if (all.includes(50)) z50++;
      if (all.includes(100)) z100++;
      if (all.includes(150) || all.includes(200)) z150++;
      if (h.caller != null) {
        called++;
        if (callerFell(h)) fell++;
      }
      if (h.stiglja) stiglje++;
    }
  }

  return {
    counter: {partije: matches.length, dijeljenja: hands, stiglje, bodovi, broj_zvanja: brojZvanja, zvanja, sati: Math.round(minutes / 60)},
    percents: [
      {key: "zvanje", label: "Dijeljenja s barem jednim zvanjem", value: pct1(withZvanje, hands)},
      {key: "z50", label: "Zvanje 50", value: pct1(z50, hands)},
      {key: "z100", label: "Zvanje 100", value: pct1(z100, hands)},
      {key: "z150", label: "Zvanje 150 ili 200", value: pct1(z150, hands)},
      {key: "pad", label: "Pad", value: pct1(fell, called)},
      {key: "stiglja", label: "Štiglja", value: pct1(stiglje, hands)},
    ],
  };
}

const namesOf = (matches: StatMatch[]) => {
  const names = new Map<number, string>();
  for (const m of matches) {
    names.set(m.team1, m.names[0]);
    names.set(m.team2, m.names[1]);
  }
  return names;
};
const rank = (lines: HallLine[], asc = false) => lines.sort((a, b) => (asc ? a.value - b.value : b.value - a.value) || a.team_name.localeCompare(b.team_name, "hr"));

// the Top 3 lists, every team in order: a percentage list only for teams with at least `minBela` partije with hands
// (none on a competition, O50; 100 in Kuća slavnih, O53); the longest streak when asked (a tournament has none, O45)
function listsOf(matches: StatMatch[], opts: {streak: boolean; minBela: number}): HallList[] {
  const names = namesOf(matches);
  const byTeam = accumulate(matches);
  const line = (id: number, value: number): HallLine => ({team_id: id, team_name: names.get(id) ?? `Ekipa ${id}`, value});
  const entries = Array.from(byTeam.entries());
  const pctTeams = entries.filter(([, a]) => a.belaPartije >= opts.minBela);
  const lists: HallList[] = [
    {key: "prolaz", title: "Najbolji prolaz aduta", unit: "%", lines: rank(pctTeams.filter(([, a]) => a.called > 0).map(([id, a]) => line(id, pct1(a.passed, a.called)!)))},
    {key: "hrabri", title: "Najhrabriji", unit: "%", lines: rank(pctTeams.filter(([, a]) => a.hands > 0).map(([id, a]) => line(id, pct1(a.called, a.hands)!)))},
    {key: "rusi", title: "Najviše ruše", unit: "%", lines: rank(pctTeams.filter(([, a]) => a.oppCalled > 0).map(([id, a]) => line(id, pct1(a.oppFell, a.oppCalled)!)))},
    {key: "zvanja", title: "Najviše zvanja", unit: "", lines: rank(entries.filter(([, a]) => a.annPoints > 0).map(([id, a]) => line(id, a.annPoints)))},
    {key: "stiglje", title: "Najviše štiglji", unit: "", lines: rank(entries.filter(([, a]) => a.stiglje > 0).map(([id, a]) => line(id, a.stiglje)))},
  ];
  // the longest run of wins: a league's (a tournament has no streak, O45)
  if (opts.streak) {
    lists.push({
      key: "niz",
      title: "Najdulji niz pobjeda",
      unit: "",
      lines: rank(entries.map(([id]) => line(id, streaks(ordered(matches, id), id).longest_win?.n ?? 0)).filter((l) => l.value > 0)),
    });
  }

  return lists;
}

// the records: each team's, the best of them (a tie keeps the first time), with whose it was
function recordsOf(matches: StatMatch[]): HallRecord[] {
  const names = namesOf(matches);
  const teamIds = Array.from(new Set(matches.flatMap((m) => [m.team1, m.team2])));
  const best = new Map<StatRecord["kind"], HallRecord>();
  const better: Record<StatRecord["kind"], (a: number, b: number) => boolean> = {
    biggest: (a, b) => a > b,
    thinnest: (a, b) => a < b,
    zvanja: (a, b) => a > b,
    stiglje: (a, b) => a > b,
    hand: (a, b) => a > b,
  };
  for (const id of teamIds) {
    for (const r of teamRecords(ordered(matches, id), id)) {
      const cur = best.get(r.kind);
      const earlier = cur && (r.match.date < cur.match.date || (r.match.date === cur.match.date && r.match.id < cur.match.id));
      if (!cur || better[r.kind](r.value, cur.value) || (r.value === cur.value && earlier)) best.set(r.kind, {...r, team: names.get(id) ?? ""});
    }
  }
  const ORDER: StatRecord["kind"][] = ["biggest", "thinnest", "zvanja", "stiglje", "hand"];
  return ORDER.map((k) => best.get(k)).filter((r): r is HallRecord => r != null);
}

export function competitionHall(matches: StatMatch[], scope: {kind: CompetitionKind; id: number; name: string}, myTeamId: number | null = null): CompetitionHall {
  return {scope, ...countsOf(matches), lists: listsOf(matches, {streak: scope.kind === "league", minBela: 0}), records: recordsOf(matches), my_team_id: myTeamId};
}

// ---------- Kuća slavnih (package 4) ----------

// the threshold of every percentage in Kuća slavnih: 100 partije (O53); % pobjeda counts every partija, the Top 3
// percentage lists the partije with hands (as the team statistics' threshold, O60)
export const HALL_THRESHOLD = 100;
export const HALL_TOP = 10;

// a top three place of a finished league or tournament (O55)
export type Podium = {team_id: number; team_name: string; place: 1 | 2 | 3};
export type TrophyLine = {team_id: number; team_name: string; gold: number; silver: number; bronze: number};

export type HallOfFame = {
  // the first counted partija's date (the line "Sva natjecanja od listopada 2025."), and how many leagues and tournaments
  since: string | null;
  leagues: number;
  tournaments: number;
  counter: HallCounter;
  // top 10 each (O54, O59): wins with no threshold, % pobjeda for 100+ partije, partije
  wins: HallLine[];
  winPct: HallLine[];
  partije: HallLine[];
  // top 10 by medals as at the Olympics: gold, then silver, then bronze (O62)
  trophies: TrophyLine[];
  // the Top 3 lists of all time, every team in order (the screen shows three and "Cijeli poredak")
  lists: HallList[];
  // no records of all time: Kuća slavnih leaves them to the teams and competitions (the user, 20.12., DECISIONS 203)
};

export function hallOfFame(matches: StatMatch[], podiums: Podium[]): HallOfFame {
  const names = namesOf(matches);
  const byTeam = Array.from(accumulate(matches).entries());
  const line = (id: number, value: number): HallLine => ({team_id: id, team_name: names.get(id) ?? `Ekipa ${id}`, value});
  const medals = new Map<number, TrophyLine>();
  for (const p of podiums) {
    const t = medals.get(p.team_id) ?? {team_id: p.team_id, team_name: p.team_name, gold: 0, silver: 0, bronze: 0};
    if (p.place === 1) t.gold++;
    else if (p.place === 2) t.silver++;
    else t.bronze++;
    medals.set(p.team_id, t);
  }
  const competitions = (kind: CompetitionKind) => new Set(matches.filter((m) => m.competition.kind === kind).map((m) => m.competition.id)).size;
  return {
    since: matches.reduce<string | null>((d, m) => (d == null || m.date < d ? m.date : d), null),
    leagues: competitions("league"),
    tournaments: competitions("tournament"),
    counter: countsOf(matches).counter,
    wins: rank(byTeam.filter(([, a]) => a.won > 0).map(([id, a]) => line(id, a.won))).slice(0, HALL_TOP),
    winPct: rank(byTeam.filter(([, a]) => a.partije >= HALL_THRESHOLD).map(([id, a]) => line(id, Math.round((a.won / a.partije) * 100)))).slice(0, HALL_TOP),
    partije: rank(byTeam.map(([id, a]) => line(id, a.partije))).slice(0, HALL_TOP),
    trophies: Array.from(medals.values())
      .sort((a, b) => b.gold - a.gold || b.silver - a.silver || b.bronze - a.bronze || a.team_name.localeCompare(b.team_name, "hr"))
      .slice(0, HALL_TOP),
    // without Najviše zvanja: over all time it is only the team with the most partije (the user, 20.12.)
    lists: listsOf(matches, {streak: true, minBela: HALL_THRESHOLD}).filter((l) => l.key !== "zvanja"),
  };
}
