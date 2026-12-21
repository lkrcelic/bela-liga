// A team's achievements (STATISTIKA_PLAN.md package 6, krug 7 P83–P92 — decided by me on 20.12. while the user was
// away, to be confirmed: DECISIONS 195). The team earns them over its counted partije (O61), from October 2025 on
// (P90); something done in a partija counts every time (×N, P88), a milestone once. Pure.
import {ordered, winnerOf, type Side, type StatMatch} from "./teamStats";

export type AchievementKey = "kontra" | "bez_rijeci" | "zid" | "dvostruka" | "pregazili" | "dvjesto" | "niz5" | "niz10" | "p100" | "p500" | "p1000";

export type Achievement = {
  key: AchievementKey;
  title: string;
  // what it is for
  rule: string;
  tier: AchievementTier;
  // how many times (1 for a milestone)
  count: number;
  // the first time (YYYY-MM-DD) and its table
  first: {date: string; round_id: number; competition: StatMatch["competition"]};
  // the rarer it is, the higher (the order of the screen)
  rank: number;
};

// how rare an achievement is: its tile's colour on Bedževi (canvas B7 option C, DECISIONS 210)
export type AchievementTier = "gold" | "silver" | "bronze";

// every achievement there is, rarest first (P87; how often each happened on production, 19.12.: STATISTIKA_PLAN.md krug 7)
export const ACHIEVEMENTS: {key: AchievementKey; title: string; rule: string; tier: AchievementTier}[] = [
  {key: "kontra", title: "Kontra!", rule: "Štiglja kad je protivnik zvao adut", tier: "gold"},
  {key: "bez_rijeci", title: "Bez riječi", rule: "Pobjeda bez ijednog svog zvanja", tier: "gold"},
  {key: "p1000", title: "Tisuću partija", rule: "Odigrano 1000 partija", tier: "gold"},
  {key: "niz10", title: "Deset zaredom", rule: "10 pobjeda zaredom", tier: "gold"},
  {key: "p500", title: "Petsto partija", rule: "Odigrano 500 partija", tier: "silver"},
  {key: "pregazili", title: "Pregazili", rule: "Pobjeda, a protivnik ispod 300 bodova", tier: "silver"},
  {key: "zid", title: "Zid", rule: "Pobjeda, a protivnik bez ijednog zvanja", tier: "silver"},
  {key: "dvostruka", title: "Dvostruka štiglja", rule: "Pobjeda s dvije ili više štiglji", tier: "silver"},
  {key: "dvjesto", title: "Dvjesto", rule: "Zvanje 200 u partiji", tier: "bronze"},
  {key: "niz5", title: "Pet zaredom", rule: "5 pobjeda zaredom", tier: "bronze"},
  {key: "p100", title: "Sto partija", rule: "Odigrano 100 partija", tier: "bronze"},
];

export function teamAchievements(matches: StatMatch[], teamId: number): Achievement[] {
  const own = ordered(matches, teamId);
  const got = new Map<AchievementKey, {count: number; first: Achievement["first"]}>();
  const add = (key: AchievementKey, m: StatMatch, times = 1) => {
    if (times <= 0) return;
    const cur = got.get(key);
    if (cur) cur.count += times;
    else got.set(key, {count: times, first: {date: m.date, round_id: m.roundId, competition: m.competition}});
  };
  let run = 0;
  own.forEach((m, i) => {
    const side: Side = m.team1 === teamId ? 1 : 2;
    const me = side - 1;
    const them = 1 - me;
    const won = winnerOf(m) === side;
    // a streak of wins: each time it reaches 5 or 10; a partija with no winner leaves the run as it is (and reaches
    // nothing)
    if (won) {
      run++;
      if (run === 5) add("niz5", m);
      if (run === 10) add("niz10", m);
    } else if (winnerOf(m) != null) run = 0;
    // milestones: the partija that makes it 100, 500, 1000
    if (i + 1 === 100) add("p100", m);
    if (i + 1 === 500) add("p500", m);
    if (i + 1 === 1000) add("p1000", m);
    if (won && m.score[them] < 300) add("pregazili", m);
    if (m.hands.length === 0) return;
    const ours = m.hands.reduce((n, h) => n + h.zvanja[me].length, 0);
    const theirs = m.hands.reduce((n, h) => n + h.zvanja[them].length, 0);
    const stiglje = m.hands.filter((h) => h.stiglja && h.game[me] > 0).length;
    // a kontra štiglja: every trick taken when the other side called (O31)
    add("kontra", m, m.hands.filter((h) => h.stiglja && h.game[me] > 0 && h.caller != null && h.caller !== side).length);
    if (won && ours === 0) add("bez_rijeci", m);
    if (won && theirs === 0) add("zid", m);
    if (won && stiglje >= 2) add("dvostruka", m);
    if (m.hands.some((h) => h.zvanja[me].includes(200))) add("dvjesto", m);
  });
  return ACHIEVEMENTS.flatMap((a, rank) => {
    const g = got.get(a.key);
    return g ? [{...a, count: g.count, first: g.first, rank: ACHIEVEMENTS.length - rank}] : [];
  });
}

// "×3" beside one earned more than once
export const timesLabel = (n: number) => (n > 1 ? `×${n}` : "");

// Bedževi's grid (canvas B7 option C, DECISIONS 210): every achievement there is, rarest first, each with the team's
// earning of it or null (shown grey), and how many of them the team has
export function achievementBoard(list: Achievement[]): {tiles: {key: AchievementKey; title: string; rule: string; tier: AchievementTier; earned: Achievement | null}[]; earned: number; total: number} {
  const byKey = new Map(list.map((a) => [a.key, a]));
  const tiles = ACHIEVEMENTS.map((a) => ({...a, earned: byKey.get(a.key) ?? null}));
  return {tiles, earned: tiles.filter((t) => t.earned).length, total: tiles.length};
}
