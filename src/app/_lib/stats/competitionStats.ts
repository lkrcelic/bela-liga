// "Svi" on a league or tournament: its small hall of fame (STATISTIKA_PLAN.md package 3, O21, O46–O51, O85; canvas Ekipa
// · redizajn S5, S6, D3). Pure; the loader hands it the competition's counted partije.
import type {CompetitionKind} from "@/app/_interfaces/teamPage";
import {accumulate, callerFell, minutesOf, ordered, streaks, teamRecords, type StatMatch, type StatRecord} from "./teamStats";

// the counter on top (O46): partije · dijeljenja · štiglje · points scored · the sum of zvanja · hours of play (from
// October 2026)
export type HallCounter = {partije: number; dijeljenja: number; stiglje: number; bodovi: number; zvanja: number; sati: number};

// Postoci (O51): how often a dijeljenje has a zvanje, a 50, a 100, a 150 or 200, a fall of the caller, a štiglja
export type HallPercent = {key: "zvanje" | "z50" | "z100" | "z150" | "pad" | "stiglja"; label: string; value: number | null};

// one line of a list: the team and its figure (what it is: the list's unit)
export type HallLine = {team_id: number; team_name: string; value: number};
export type HallListKey = "prolaz" | "hrabri" | "rusi" | "zvanja" | "stiglje" | "brzi" | "niz";
export type HallList = {key: HallListKey; title: string; unit: "%" | "" | "min"; lines: HallLine[]};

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

export function competitionHall(matches: StatMatch[], scope: {kind: CompetitionKind; id: number; name: string}, myTeamId: number | null = null): CompetitionHall {
  // ---- the counter and Postoci, over every dijeljenje
  let hands = 0,
    withZvanje = 0,
    z50 = 0,
    z100 = 0,
    z150 = 0,
    called = 0,
    fell = 0,
    stiglje = 0,
    zvanja = 0,
    bodovi = 0,
    minutes = 0;
  const names = new Map<number, string>();
  for (const m of matches) {
    names.set(m.team1, m.names[0]);
    names.set(m.team2, m.names[1]);
    bodovi += m.score[0] + m.score[1];
    minutes += minutesOf(m) ?? 0;
    for (const h of m.hands) {
      hands++;
      const all = [...h.zvanja[0], ...h.zvanja[1]];
      zvanja += all.reduce((x, y) => x + y, 0);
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

  // ---- the lists (every team that has the figure; no threshold, O50)
  const byTeam = accumulate(matches);
  const line = (id: number, value: number): HallLine => ({team_id: id, team_name: names.get(id) ?? `Ekipa ${id}`, value});
  const rank = (lines: HallLine[], asc = false) => lines.sort((a, b) => (asc ? a.value - b.value : b.value - a.value) || a.team_name.localeCompare(b.team_name, "hr"));
  const entries = Array.from(byTeam.entries());
  const lists: HallList[] = [
    {key: "prolaz", title: "Najbolji prolaz aduta", unit: "%", lines: rank(entries.filter(([, a]) => a.called > 0).map(([id, a]) => line(id, pct1(a.passed, a.called)!)))},
    {key: "hrabri", title: "Najhrabriji", unit: "%", lines: rank(entries.filter(([, a]) => a.hands > 0).map(([id, a]) => line(id, pct1(a.called, a.hands)!)))},
    {key: "rusi", title: "Najviše ruše", unit: "%", lines: rank(entries.filter(([, a]) => a.oppCalled > 0).map(([id, a]) => line(id, pct1(a.oppFell, a.oppCalled)!)))},
    {key: "zvanja", title: "Najviše zvanja", unit: "", lines: rank(entries.filter(([, a]) => a.annPoints > 0).map(([id, a]) => line(id, a.annPoints)))},
    {key: "stiglje", title: "Najviše štiglji", unit: "", lines: rank(entries.filter(([, a]) => a.stiglje > 0).map(([id, a]) => line(id, a.stiglje)))},
    {key: "brzi", title: "Najbrži", unit: "min", lines: rank(entries.filter(([, a]) => a.tempoPartije > 0).map(([id, a]) => line(id, Math.round(a.tempoMinutes / a.tempoPartije))), true)},
  ];
  // the longest run of wins: a league's (a tournament has no streak, O45)
  if (scope.kind === "league") {
    lists.push({
      key: "niz",
      title: "Najdulji niz pobjeda",
      unit: "",
      lines: rank(entries.map(([id]) => line(id, streaks(ordered(matches, id), id).longest_win?.n ?? 0)).filter((l) => l.value > 0)),
    });
  }

  // ---- the competition's records: each team's, the best of them (a tie keeps the first time)
  const best = new Map<StatRecord["kind"], HallRecord>();
  const better: Record<StatRecord["kind"], (a: number, b: number) => boolean> = {
    biggest: (a, b) => a > b,
    thinnest: (a, b) => a < b,
    zvanja: (a, b) => a > b,
    stiglje: (a, b) => a > b,
    fastest: (a, b) => a < b,
    hand: (a, b) => a > b,
  };
  for (const [id] of entries) {
    for (const r of teamRecords(ordered(matches, id), id)) {
      const cur = best.get(r.kind);
      const earlier = cur && (r.match.date < cur.match.date || (r.match.date === cur.match.date && r.match.id < cur.match.id));
      if (!cur || better[r.kind](r.value, cur.value) || (r.value === cur.value && earlier)) best.set(r.kind, {...r, team: names.get(id) ?? ""});
    }
  }
  const ORDER: StatRecord["kind"][] = ["biggest", "thinnest", "zvanja", "stiglje", "fastest", "hand"];

  return {
    scope,
    counter: {partije: matches.length, dijeljenja: hands, stiglje, bodovi, zvanja, sati: Math.round(minutes / 60)},
    percents: [
      {key: "zvanje", label: "Dijeljenja s barem jednim zvanjem", value: pct1(withZvanje, hands)},
      {key: "z50", label: "Zvanje 50", value: pct1(z50, hands)},
      {key: "z100", label: "Zvanje 100", value: pct1(z100, hands)},
      {key: "z150", label: "Zvanje 150 ili 200", value: pct1(z150, hands)},
      {key: "pad", label: "Pad", value: pct1(fell, called)},
      {key: "stiglja", label: "Štiglja", value: pct1(stiglje, hands)},
    ],
    lists,
    records: ORDER.map((k) => best.get(k)).filter((r): r is HallRecord => r != null),
    my_team_id: myTeamId,
  };
}
