// What the Statistika screen writes (canvas Ekipa · redizajn S1, S2, D1): the closed sections' summaries, the streak,
// the records' lines, numbers in Croatian. Pure; StatsParts.tsx draws them.
import {plural} from "@/app/_lib/ui/text";
import type {HallList, HallOfFame} from "./competitionStats";
import {sinceLabel} from "@/app/_lib/ui/teamPage";
import {ZVANJA, type Figure, type StatRecord, type StatsScope, type StreakFact, type TeamStats, type TournamentTeamStats} from "./teamStats";

// "1012", "0,30", "+1840": whole numbers as one word, as everywhere in the app (no groups of three)
export function num(n: number | null, decimals = 0, signed = false): string {
  if (n == null) return "–";
  const [int, frac] = Math.abs(n).toFixed(decimals).split(".");
  const sign = n < 0 ? "−" : signed && n > 0 ? "+" : "";
  return `${sign}${int}${frac ? `,${frac}` : ""}`;
}

// "4 pobjede zaredom", "1 poraz zaredom"
export function streakLabel(s: StreakFact | null): string | null {
  if (!s) return null;
  return s.kind === "win" ? `${s.n} ${plural(s.n, "pobjeda", "pobjede", "pobjeda")} zaredom` : `${s.n} ${plural(s.n, "poraz", "poraza", "poraza")} zaredom`;
}

// "prosjek 50 %"
export const avgLine = (f: Figure, unit = "", decimals = 0) => (f.avg == null ? null : `prosjek ${num(f.avg, decimals)}${unit}`);

// The summary each closed section shows (S1 ulaz)
export function sectionSummaries(s: TeamStats): Record<"rezultati" | "adut" | "zvanja" | "stiglje" | "tempo" | "rekordi", string> {
  const r = s.results;
  const streak = streakLabel(r.streak);
  const biggest = s.records.find((x) => x.kind === "biggest");
  const fastest = s.records.find((x) => x.kind === "fastest");
  return {
    rezultati: [`${r.won} – ${r.lost}`, streak].filter(Boolean).join(" · "),
    adut: s.adut ? `Zovete ${num(s.adut.zovete.value)} % · prođete ${num(s.adut.prodjete.value)} % · srušite ${num(s.adut.srusite.value)} %` : "",
    zvanja: s.zvanja ? [`${num(s.zvanja.po_partiji.value)} ${plural(s.zvanja.po_partiji.value ?? 0, "bod", "boda", "bodova")} po partiji`, avgLine(s.zvanja.po_partiji)].filter(Boolean).join(" · ") : "",
    stiglje: s.stiglje
      ? `${num(s.stiglje.ukupno)} ${plural(s.stiglje.ukupno, "štiglja", "štiglje", "štiglji")} · ${num(s.stiglje.po_partiji.value, 2)} po partiji · primljene ${num(s.stiglje.primljene)}`
      : "",
    tempo: s.tempo ? [s.tempo.minutes != null ? `${s.tempo.minutes} min po partiji` : "Još nema mjerenih partija", s.tempo.all != null ? `svi ${s.tempo.all} min` : null].filter(Boolean).join(" · ") : "",
    rekordi: [biggest ? `Najveća pobjeda ${num(biggest.value, 0, true)}` : null, fastest ? `najbrža ${fastest.value} min` : null].filter(Boolean).join(" · "),
  };
}

const RECORD_TITLE: Record<StatRecord["kind"], string> = {
  biggest: "Najveća pobjeda",
  thinnest: "Najtanja pobjeda",
  zvanja: "Najviše bodova zvanja u partiji",
  stiglje: "Najviše štiglji u partiji",
  fastest: "Najbrža partija",
  hand: "Najviše bodova u dijeljenju",
};

// "20.11.2026."
export function dateLine(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${Number(m[3])}.${Number(m[2])}.${m[1]}.` : iso;
}

// A record's row: the title, the line under it (the score or what was in the hand, the opponent, the date) and the value
export function recordRow(r: StatRecord): {title: string; sub: string; value: string} {
  const score = `${r.match.score[0]} : ${r.match.score[1]}`;
  const lead = r.kind === "hand" || r.kind === "zvanja" ? (r.extra ?? null) : r.kind === "stiglje" ? null : score;
  return {
    title: RECORD_TITLE[r.kind],
    sub: [lead, r.match.opponent, dateLine(r.match.date)].filter(Boolean).join(" · "),
    value: r.kind === "fastest" ? `${r.value} min` : r.kind === "biggest" || r.kind === "thinnest" ? num(r.value, 0, true) : num(r.value),
  };
}

// A tournament's sections (S4): their summaries, and whether Igra and Zvanja po vrsti show (they need hands on)
export function tournamentSummaries(s: TournamentTeamStats): {rezultati: string; zvanja: string; tempo: string; rekordi: string; hasHands: boolean} {
  const r = s.results;
  const biggest = s.records.find((x) => x.kind === "biggest");
  const fastest = s.records.find((x) => x.kind === "fastest");
  const zvanja = ZVANJA.reduce((n, k) => n + s.po_vrsti[k], 0);
  return {
    rezultati: [`${r.won} – ${r.lost}`, s.place != null ? `${s.place}. mjesto` : null, `gol razlika ${num(r.diff_total, 0, true)}`].filter(Boolean).join(" · "),
    zvanja: `${zvanja} ${plural(zvanja, "zvanje", "zvanja", "zvanja")}`,
    tempo: [s.tempo.minutes != null ? `${s.tempo.minutes} min po partiji` : "Još nema mjerenih partija", s.tempo.all != null ? `turnir ${s.tempo.all} min` : null].filter(Boolean).join(" · "),
    rekordi: [biggest ? `Najveća pobjeda ${num(biggest.value, 0, true)}` : null, fastest ? `najbrža ${fastest.value} min` : null].filter(Boolean).join(" · "),
    hasHands: s.bela_partije > 0,
  };
}

// The line under Statistika's title: the whole history, or the league's or tournament's name (while it loads, what
// kind it is)
export function scopeLine(scope: StatsScope | null, asked: {kind: "league" | "tournament"} | null): string {
  if (!asked) return "ukupno, kroz sva natjecanja";
  if (scope && scope.kind !== "all") return scope.name;
  return asked.kind === "league" ? "u ligi" : "na turniru";
}

// "64 %", "1,6 %": a percentage with one decimal, the decimal only when it isn't 0
export function pctText(v: number | null): string {
  if (v == null) return "–";
  return `${Number.isInteger(v) ? v : num(v, 1)} %`;
}

// the competition's counter (O46): partije · dijeljenja · štiglje · points · the sum of zvanja · hours
export function hallCounterTiles(c: {partije: number; dijeljenja: number; stiglje: number; bodovi: number; zvanja: number; sati: number}): {value: string; label: string}[] {
  return [
    {value: num(c.partije), label: plural(c.partije, "partija", "partije", "partija")},
    {value: num(c.dijeljenja), label: plural(c.dijeljenja, "dijeljenje", "dijeljenja", "dijeljenja")},
    {value: num(c.stiglje), label: plural(c.stiglje, "štiglja", "štiglje", "štiglji")},
    {value: num(c.bodovi), label: "bodova"},
    {value: num(c.zvanja), label: "bodova zvanja"},
    {value: `${c.sati} h`, label: "kartanja"},
  ];
}

// ---------- Kuća slavnih (package 4) ----------

// "Sva natjecanja od listopada 2025."
export function hallSinceLine(since: string | null): string {
  const from = sinceLabel(since);
  return from ? `Sva natjecanja ${from.charAt(0).toLowerCase()}${from.slice(1)}` : "Sva natjecanja";
}

// "3 lige · 8 turnira"
export function hallCompetitionsLine(h: Pick<HallOfFame, "leagues" | "tournaments">): string {
  return `${h.leagues} ${plural(h.leagues, "liga", "lige", "liga")} · ${h.tournaments} ${plural(h.tournaments, "turnir", "turnira", "turnira")}`;
}

// a list's value: "84 %", "12 min", "214"
export function hallValue(unit: HallList["unit"], v: number): string {
  return unit === "%" ? pctText(v) : unit === "min" ? `${v} min` : num(v);
}

// a section's summary is its first place (O86): "1. Žabe · 214 pobjeda", "1. Kumovi · 66 % · 100+ partija", ...
export function hallSummaries(h: HallOfFame): {wins: string; winPct: string; partije: string; trophies: string; records: string; lists: Record<string, string>} {
  const none = "Još nema podataka";
  const first = <T extends {team_name: string}>(l: T[], text: (x: T) => string) => (l[0] ? `1. ${l[0].team_name} · ${text(l[0])}` : none);
  const medal = (t: HallOfFame["trophies"][number]) =>
    t.gold > 0 ? `${t.gold} ${plural(t.gold, "zlato", "zlata", "zlata")}` : t.silver > 0 ? `${t.silver} ${plural(t.silver, "srebro", "srebra", "srebara")}` : `${t.bronze} ${plural(t.bronze, "bronca", "bronce", "bronci")}`;
  const biggest = h.records.find((r) => r.kind === "biggest");
  return {
    wins: first(h.wins, (x) => `${x.value} ${plural(x.value, "pobjeda", "pobjede", "pobjeda")}`),
    winPct: h.winPct[0] ? first(h.winPct, (x) => `${x.value} % · 100+ partija`) : "Za ekipe sa 100+ partija",
    partije: first(h.partije, (x) => `${x.value} ${plural(x.value, "partija", "partije", "partija")}`),
    trophies: first(h.trophies, medal),
    records: h.records.length === 0 ? "Još nema rekorda" : `${biggest ? `Najveća pobjeda +${biggest.value} · ` : ""}${h.records.length} ${plural(h.records.length, "rekord", "rekorda", "rekorda")}`,
    lists: Object.fromEntries(h.lists.map((l) => [l.key, first(l.lines, (x) => hallValue(l.unit, x.value))])),
  };
}
