// The format part of the tournament form, Novi turnir and Podaci (DECISIONS 158): what the form holds of a stored
// tournament's format, what it sends, what changes when a field changes, and which field an error belongs to. Pure, so
// the form (_ui/tournaments/TournamentForm.tsx) only wires it to its fields.
import {
  formatErrors,
  FormatSettings,
  normalizeFormat,
  playoffDefaults,
  playoffFormDefaults,
  PLAYOFF_BEST_OF_ROWS,
  PLAYOFF_REPECHAGE_OPEN,
  REPECHAGE_BEST_OF_ROWS,
  REPECHAGE_FEE_ERROR,
  REPECHAGE_START,
  resizeBestOf,
  THIRD_PLACE,
  TournamentFormat,
  withFormatRules,
} from "@/app/_lib/tournamentFormat";

export type FormatDraft = {
  format: TournamentFormat;
  playoffSize: number;
  repechage: boolean;
  // Cijena repasaža · € po ekipi, as typed
  repechageFee: string;
  // the games of each round, the first first and the final last, and of the match for 3rd place
  playoffBestOf: number[];
  thirdPlaceBestOf: number;
  // a Playoff (DECISIONS 181): its 5 rows of games (Ranije runde, 1/8, 1/4, 1/2 finala, Finale) and Meč za 3. mjesto
  bracketBestOf: number[];
  thirdPlace: boolean;
  // a Playoff s repasažom (PR1, DECISIONS 196): Repasaž do (0 Finale, 1 1/2, 2 1/4, 3 1/8), Ekstra život, and the games
  // of Repasaž's own Kolos (Kola samo Repasaža, Finale repasaža, Veliko finale, Revanš: all 4 kept, Revanš's sent only
  // with Ekstra život)
  repechageUntil: number;
  extraLife: boolean;
  repechageBestOf: number[];
  // Prijave Cijeli turnir and Iduća kola Automatski, which the format may not allow
  openSignups: boolean;
  autoPublish: boolean;
};

type PlayoffPart = Pick<
  FormatDraft,
  "playoffSize" | "repechage" | "repechageFee" | "playoffBestOf" | "thirdPlaceBestOf" | "bracketBestOf" | "thirdPlace" | "repechageUntil" | "extraLife" | "repechageBestOf"
>;

// Švicarac + playoff as a new one starts (Novi turnir's design): playoff 16 with a repasaž of 10 € per team; a Playoff
// with PO1's games (1, 1, 3, 3, 5) and the match for 3rd place
export const PLAYOFF_START: PlayoffPart = {
  playoffSize: 16,
  repechage: true,
  repechageFee: "10",
  playoffBestOf: playoffDefaults(16).playoff_best_of,
  thirdPlaceBestOf: 3,
  bracketBestOf: playoffFormDefaults().playoff_best_of,
  thirdPlace: true,
  repechageUntil: REPECHAGE_START.repechage_until,
  extraLife: REPECHAGE_START.extra_life,
  repechageBestOf: REPECHAGE_START.repechage_best_of,
};

// A stored tournament's format as the form holds it. A Švicarac gets the playoff a new one starts with, ready for
// when the admin picks Švicarac + playoff; a playoff without a repasaž keeps 10 € in the price for when it gets one
export function formatDraftOf(t: FormatSettings): Pick<FormatDraft, "format"> & PlayoffPart {
  if (t.format === "SWISS") return {format: t.format, ...PLAYOFF_START};
  if (t.format === "PLAYOFF") {
    return {
      ...PLAYOFF_START,
      format: t.format,
      repechage: t.repechage,
      repechageFee: t.repechage ? String(t.repechage_fee) : PLAYOFF_START.repechageFee,
      bracketBestOf: t.playoff_best_of.length ? t.playoff_best_of : PLAYOFF_START.bracketBestOf,
      thirdPlace: t.third_place_best_of != null,
      thirdPlaceBestOf: t.third_place_best_of ?? PLAYOFF_START.thirdPlaceBestOf,
      repechageUntil: t.repechage_until ?? PLAYOFF_START.repechageUntil,
      extraLife: !!t.extra_life,
      // the stored rows, Revanš's from the start without Ekstra život
      repechageBestOf: PLAYOFF_START.repechageBestOf.map((g, i) => t.repechage_best_of?.[i] ?? g),
    };
  }
  const size = t.playoff_size ?? PLAYOFF_START.playoffSize;
  return {
    format: t.format,
    playoffSize: size,
    repechage: t.repechage,
    repechageFee: t.repechage ? String(t.repechage_fee) : PLAYOFF_START.repechageFee,
    playoffBestOf: t.playoff_best_of.length ? t.playoff_best_of : playoffDefaults(size).playoff_best_of,
    thirdPlaceBestOf: t.third_place_best_of ?? PLAYOFF_START.thirdPlaceBestOf,
    bracketBestOf: PLAYOFF_START.bracketBestOf,
    thirdPlace: true,
    repechageUntil: PLAYOFF_START.repechageUntil,
    extraLife: PLAYOFF_START.extraLife,
    repechageBestOf: PLAYOFF_START.repechageBestOf,
  };
}

// The format the form sends: Švicarac drops what the form still holds of a playoff, no repasaž its price. A Playoff
// sends its 5 rows and no bracket size (the draw writes it), and no match for 3rd place without Meč za 3. mjesto
export function formatOfDraft(d: Omit<FormatDraft, "openSignups" | "autoPublish">): FormatSettings {
  if (d.format === "PLAYOFF") {
    return normalizeFormat({
      format: d.format,
      playoff_size: null,
      repechage: d.repechage,
      repechage_fee: Number(d.repechageFee || "0"),
      playoff_best_of: d.bracketBestOf,
      third_place_best_of: d.thirdPlace ? d.thirdPlaceBestOf : null,
      // its repasaž's own settings (normalizeFormat keeps them only with a repasaž, Revanš's games with Ekstra život)
      repechage_until: d.repechageUntil,
      extra_life: d.extraLife,
      repechage_best_of: d.repechageBestOf,
    });
  }
  const swiss = d.format === "SWISS";
  return normalizeFormat({
    format: d.format,
    playoff_size: swiss ? null : d.playoffSize,
    repechage: !swiss && d.repechage,
    repechage_fee: Number(d.repechageFee || "0"),
    playoff_best_of: swiss ? [] : d.playoffBestOf,
    third_place_best_of: swiss ? null : d.thirdPlaceBestOf,
  });
}

// One field changed: another playoff size keeps the games from the final back, and a format or a repasaž switches
// off what it doesn't allow. Switching formats keeps the playoff's fields as they were, but a Playoff starts without a
// repasaž (its Da is locked until package 9 of FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md)
export function changeFormatDraft<T extends FormatDraft, K extends keyof T>(d: T, k: K, v: T[K]): T {
  const next = {...d, [k]: v};
  if (k === "playoffSize") next.playoffBestOf = resizeBestOf(d.playoffBestOf, v as number);
  if (k === "format" && v === "PLAYOFF" && !PLAYOFF_REPECHAGE_OPEN) next.repechage = false;
  // Ekstra život only with Repasaž do finala (PR1)
  if (k === "repechageUntil" && v !== 0) next.extraLife = false;
  return withFormatRules(next);
}

export type FormatFieldKey =
  | "format"
  | "playoffSize"
  | "repechageFee"
  | "playoffBestOf"
  | "thirdPlaceBestOf"
  | "rounds"
  | "maxTeams"
  | "openSignups"
  | "autoPublish"
  | "repechageUntil"
  | "extraLife"
  | "repechageBestOf";

const FIELD: Record<string, FormatFieldKey> = {
  format: "format",
  playoff_size: "playoffSize",
  repechage_fee: "repechageFee",
  playoff_best_of: "playoffBestOf",
  third_place_best_of: "thirdPlaceBestOf",
  rounds: "rounds",
  max_teams: "maxTeams",
  open_signups: "openSignups",
  auto_publish: "autoPublish",
  repechage_until: "repechageUntil",
  extra_life: "extraLife",
  repechage_best_of: "repechageBestOf",
};

// What is wrong with the format, by the form's field: the server's own rules (formatErrors) on what the form would
// send, and a price that isn't a whole number. rounds and maxTeams as typed (maxTeams empty: no limit)
export function formatDraftErrors(d: FormatDraft, {rounds, maxTeams}: {rounds: string; maxTeams: string}): Partial<Record<FormatFieldKey, string>> {
  const e: Partial<Record<FormatFieldKey, string>> = {};
  if (d.format !== "SWISS" && d.repechage && !/^\d+$/.test((d.repechageFee || "0").trim())) e.repechageFee = REPECHAGE_FEE_ERROR;
  const f = formatErrors(formatOfDraft(d), {rounds: Number(rounds), maxTeams: maxTeams.trim() ? Number(maxTeams) : null, openSignups: d.openSignups, autoPublish: d.autoPublish});
  for (const [k, message] of Object.entries(f)) e[FIELD[k]] ??= message;
  return e;
}

export const PREVIEW_TEAMS_MAX = 500;

// Kako će teći's Ekipa na turniru: the number the admin set there, else Najveći broj ekipa, else 48
export function previewTeams(maxTeams: string, picked: number | null): number {
  if (picked != null) return picked;
  const limit = Number(maxTeams);
  return maxTeams.trim() && Number.isInteger(limit) && limit >= 2 && limit <= PREVIEW_TEAMS_MAX ? limit : 48;
}

// A Playoff's rows of games in the form (PO1, PR1): its 5 rows and Meč za 3. mjesto when it plays one; with a repasaž
// (DECISIONS 196) the 5 rows named by Kolo (a Kolo is the main round and Repasaž's together), then Repasaž's own Kolos,
// Revanš only with Ekstra život (and Repasaž do finala). field and index: where the row's games are in the draft.
export type GameRow = {name: string; games: number; field: "bracketBestOf" | "repechageBestOf" | "thirdPlaceBestOf"; index: number};

const KOLO_ROWS = ["Ranija kola", "Kolo 1/8 finala", "Kolo 1/4 finala", "Kolo 1/2 finala", "Kolo finala glavnog"];

export function formGameRows(d: Pick<FormatDraft, "repechage" | "repechageUntil" | "extraLife" | "bracketBestOf" | "repechageBestOf" | "thirdPlace" | "thirdPlaceBestOf">): GameRow[] {
  const main = PLAYOFF_BEST_OF_ROWS.map((name, i): GameRow => ({name: d.repechage ? KOLO_ROWS[i] : name, games: d.bracketBestOf[i] ?? 1, field: "bracketBestOf", index: i}));
  if (!d.repechage) return d.thirdPlace ? [...main, {name: THIRD_PLACE, games: d.thirdPlaceBestOf, field: "thirdPlaceBestOf", index: 0}] : main;
  const extra = d.repechageUntil === 0 && d.extraLife;
  return [...main, ...REPECHAGE_BEST_OF_ROWS.slice(0, extra ? 4 : 3).map((name, i): GameRow => ({name, games: d.repechageBestOf[i] ?? 1, field: "repechageBestOf", index: i}))];
}
