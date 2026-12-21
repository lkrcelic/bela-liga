// What the Statistika screen writes (canvas Ekipa · redizajn S1, S2, D1): the closed sections' summaries, the streak,
// the records' lines, numbers in Croatian. Pure; StatsParts.tsx draws them.
import {count, NOUN, plural} from "@/app/_lib/ui/text";
import type {HallList, HallOfFame} from "./competitionStats";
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
  return {
    rezultati: [`${r.won} – ${r.lost}`, streak].filter(Boolean).join(" · "),
    adut: s.adut ? `Zovete ${num(s.adut.zovete.value)} % · prođete ${num(s.adut.prodjete.value)} % · srušite ${num(s.adut.srusite.value)} %` : "",
    zvanja: s.zvanja ? [`${num(s.zvanja.po_partiji.value)} ${plural(s.zvanja.po_partiji.value ?? 0, "bod", "boda", "bodova")} po partiji`, avgLine(s.zvanja.po_partiji)].filter(Boolean).join(" · ") : "",
    stiglje: s.stiglje
      ? `${num(s.stiglje.ukupno)} ${plural(s.stiglje.ukupno, "štiglja", "štiglje", "štiglji")} · ${num(s.stiglje.po_partiji.value, 2)} po partiji · primljene ${num(s.stiglje.primljene)}`
      : "",
    tempo: s.tempo ? [s.tempo.minutes != null ? `${s.tempo.minutes} min po partiji` : "Još nema mjerenih partija", s.tempo.all != null ? `svi ${s.tempo.all} min` : null].filter(Boolean).join(" · ") : "",
    rekordi: recordsSummary(s.records),
  };
}

// Rekordi's summary: "Najveća pobjeda +301 · 4 rekorda"
export function recordsSummary(records: StatRecord[]): string {
  const biggest = records.find((x) => x.kind === "biggest");
  if (records.length === 0) return "Još nema rekorda";
  return [biggest ? `Najveća pobjeda ${num(biggest.value, 0, true)}` : null, `${records.length} ${plural(records.length, "rekord", "rekorda", "rekorda")}`].filter(Boolean).join(" · ");
}

const RECORD_TITLE: Record<StatRecord["kind"], string> = {
  biggest: "Najveća pobjeda",
  thinnest: "Najtanja pobjeda",
  zvanja: "Najviše bodova zvanja u partiji",
  stiglje: "Najviše štiglji u partiji",
};

// "20.11.2026."
export function dateLine(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${Number(m[3])}.${Number(m[2])}.${m[1]}.` : iso;
}

// A record's row: the title, the line under it (the score or how many zvanja, the opponent, the date) and the value
export function recordRow(r: StatRecord): {title: string; sub: string; value: string} {
  const score = `${r.match.score[0]} : ${r.match.score[1]}`;
  const lead = r.kind === "zvanja" ? (r.extra ?? null) : r.kind === "stiglje" ? null : score;
  return {
    title: RECORD_TITLE[r.kind],
    sub: [lead, r.match.opponent, dateLine(r.match.date)].filter(Boolean).join(" · "),
    value: r.kind === "biggest" || r.kind === "thinnest" ? num(r.value, 0, true) : num(r.value),
  };
}

// A tournament's sections (S4): their summaries, and whether Igra and Zvanja po vrsti show (they need hands on)
export function tournamentSummaries(s: TournamentTeamStats): {rezultati: string; zvanja: string; tempo: string; rekordi: string; hasHands: boolean} {
  const r = s.results;
  const zvanja = ZVANJA.reduce((n, k) => n + s.po_vrsti[k], 0);
  return {
    rezultati: [`${r.won} – ${r.lost}`, s.place != null ? `${s.place}. mjesto` : null, `gol razlika ${num(r.diff_total, 0, true)}`].filter(Boolean).join(" · "),
    zvanja: `${zvanja} ${plural(zvanja, "zvanje", "zvanja", "zvanja")}`,
    tempo: [s.tempo.minutes != null ? `${s.tempo.minutes} min po partiji` : "Još nema mjerenih partija", s.tempo.all != null ? `turnir ${s.tempo.all} min` : null].filter(Boolean).join(" · "),
    rekordi: recordsSummary(s.records),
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

// ---------- Postoci on Zajednica (DECISIONS 211) ----------

// "svako 7. dijeljenje": how often it comes, 100 / the percentage rounded; nothing when it never happened
export function everyNth(v: number | null): string | null {
  if (v == null || v <= 0) return null;
  const n = Math.round(100 / v);
  return n <= 1 ? "svako dijeljenje" : `svako ${n}. dijeljenje`;
}

// a zvanje's row: "Barem jedno zvanje", else the zvanje itself
export function zvanjeTitle(key: "sva" | number): string {
  return key === "sva" ? "Barem jedno zvanje" : `Zvanje ${key}`;
}

// ---------- Kuća slavnih (package 4) ----------

// points shortened from a million on: "2,3 mil.", "2 mil."; under it the whole number (no grouping, the app's rule)
export function shortPoints(n: number): string {
  if (n < 1_000_000) return num(n);
  const m = Math.round(n / 100_000) / 10;
  return `${Number.isInteger(m) ? num(m) : num(m, 1)} mil.`;
}

// "u 1 ligi i 10 turnira", "u 3 lige", "u 5 liga i 1 turniru": the line under the counter's big number (option B);
// none for no competition
export function competitionsSentence(c: {leagues: number; tournaments: number}): string | null {
  const parts = [
    c.leagues > 0 ? `${c.leagues} ${plural(c.leagues, "ligi", "lige", "liga")}` : null,
    c.tournaments > 0 ? `${c.tournaments} ${plural(c.tournaments, "turniru", "turnira", "turnira")}` : null,
  ].filter(Boolean);
  return parts.length ? `u ${parts.join(" i ")}` : null;
}

// A team's blue counter (DECISIONS 206, 208): its tiles are Kuća slavnih's; its line the leagues and tournaments it
// played, overall only (on one league the page says which)
export function teamCounterSentence(s: Pick<TeamStats, "scope" | "counter">): string | null {
  return s.scope.kind === "all" ? competitionsSentence(s.counter) : null;
}

// The blue counter's figures (canvas K1, option B, DECISIONS 208): partije (the big number), then dijeljenja · štiglje ·
// points (shortened) · zvanja shown · hours of play in tiles; no points of zvanja there
export function hallOfFameTiles(c: {partije: number; dijeljenja: number; stiglje: number; bodovi: number; broj_zvanja: number; sati: number}): {key: string; value: string; label: string}[] {
  return [
    {key: "partije", value: num(c.partije), label: plural(c.partije, "partija", "partije", "partija")},
    {key: "dijeljenja", value: num(c.dijeljenja), label: plural(c.dijeljenja, "dijeljenje", "dijeljenja", "dijeljenja")},
    {key: "stiglje", value: num(c.stiglje), label: plural(c.stiglje, "štiglja", "štiglje", "štiglji")},
    {key: "bodovi", value: shortPoints(c.bodovi), label: "bodova"},
    {key: "zvanja", value: num(c.broj_zvanja), label: plural(c.broj_zvanja, "zvanje", "zvanja", "zvanja")},
    {key: "kartanja", value: `${c.sati} h`, label: "kartanja"},
  ];
}


// a list's value: "84 %", "214", per partija "150,4"
export function hallValue(unit: HallList["unit"], v: number): string {
  return unit === "%" ? pctText(v) : unit === "po_partiji" ? num(v, 1) : num(v);
}

// the line under a team's name in a list per partija: "24 partije · 3610 ukupno" (DECISIONS 215)
export function hallLineSub(l: {partije?: number; total?: number}): string | null {
  return l.partije == null ? null : [count(l.partije, NOUN.partija), l.total != null ? `${num(l.total)} ukupno` : null].filter(Boolean).join(" · ");
}

// a section's summary is its first place (O86): "1. Žabe · 214 pobjeda", "1. Kumovi · 66 % · 100+ partija", ...
export function hallSummaries(h: HallOfFame): {wins: string; winPct: string; partije: string; trophies: string; lists: Record<string, string>} {
  const none = "Još nema podataka";
  const first = <T extends {team_name: string}>(l: T[], text: (x: T) => string) => (l[0] ? `1. ${l[0].team_name} · ${text(l[0])}` : none);
  const medal = (t: HallOfFame["trophies"][number]) =>
    t.gold > 0 ? `${t.gold} ${plural(t.gold, "zlato", "zlata", "zlata")}` : t.silver > 0 ? `${t.silver} ${plural(t.silver, "srebro", "srebra", "srebara")}` : `${t.bronze} ${plural(t.bronze, "bronca", "bronce", "bronci")}`;
  return {
    wins: first(h.wins, (x) => `${x.value} ${plural(x.value, "pobjeda", "pobjede", "pobjeda")}`),
    winPct: h.winPct[0] ? first(h.winPct, (x) => `${x.value} % · 100+ partija`) : "Za ekipe sa 100+ partija",
    partije: first(h.partije, (x) => `${x.value} ${plural(x.value, "partija", "partije", "partija")}`),
    trophies: first(h.trophies, medal),
    lists: Object.fromEntries(h.lists.map((l) => [l.key, first(l.lines, (x) => hallValue(l.unit, x.value))])),
  };
}
