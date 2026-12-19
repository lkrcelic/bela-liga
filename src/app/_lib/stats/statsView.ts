// What the Statistika screen writes (canvas Ekipa · redizajn S1, S2, D1): the closed sections' summaries, the streak,
// the records' lines, numbers in Croatian. Pure; StatsParts.tsx draws them.
import {plural} from "@/app/_lib/ui/text";
import type {Figure, StatRecord, StreakFact, TeamStats} from "./teamStats";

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
