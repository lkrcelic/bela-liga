// Playoff s repasažom in the tournament form (DECISIONS 196, package 8 of FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md; canvas
// Format turnira PR1, PR1b): what is stored of Repasaž do, Ekstra život and Repasaž's own games, the rules on them, what
// stays locked once it started, the form's draft of them, and the Vremenska simulacija in which every loser buys a
// repasaž (or the note that the bracket has no round of Repasaž do). Accepted since package 9 (DECISIONS 198).
import assert from "node:assert/strict";
import {test} from "node:test";
import {formatOfRequest} from "@/app/_interfaces/tournament";
import {
  BEST_OF_ERROR,
  EXTRA_LIFE_ERROR,
  FormatSettings,
  lockedFormatChanged,
  normalizeFormat,
  playoffFormatErrors,
  REPECHAGE_UNTIL_ERROR,
} from "@/app/_lib/tournamentFormat";
import {changeFormatDraft, FormatDraft, formatDraftErrors, formatDraftOf, formatOfDraft, formGameRows} from "@/app/_lib/ui/formatDraft";
import {formPreviewKolos, formSimulation, repechageMissing, repechagePreviewKolos, repechageSimulation} from "@/app/_lib/ui/playoffSimulation";
import {formatRow, repechageRow} from "@/app/_lib/tournaments";

const playoff = (over: Partial<FormatSettings> = {}): FormatSettings => ({
  format: "PLAYOFF",
  playoff_size: null,
  repechage: true,
  repechage_fee: 10,
  playoff_best_of: [1, 1, 3, 3, 3],
  third_place_best_of: null,
  repechage_until: 1,
  extra_life: false,
  repechage_best_of: [3, 3, 5],
  ...over,
});

test("what is stored: Repasaž do (1/2 when not given), Ekstra život only with Repasaž do finala, 3 rows of its own games or 4 with Revanš, no match for 3rd place; nothing of it for any other tournament", () => {
  assert.deepEqual(normalizeFormat(playoff({repechage_until: undefined, repechage_best_of: undefined, third_place_best_of: 3})), {
    ...playoff(),
    repechage_best_of: [3, 3, 5],
  });
  // Ekstra život with Repasaž do 1/2 isn't kept, nor Revanš's games
  assert.deepEqual(normalizeFormat(playoff({extra_life: true, repechage_best_of: [3, 3, 5, 7]})), playoff());
  // with Repasaž do finala it is, Revanš's games 5 when not given
  assert.deepEqual(normalizeFormat(playoff({repechage_until: 0, extra_life: true})), playoff({repechage_until: 0, extra_life: true, repechage_best_of: [3, 3, 5, 5]}));
  const none = {repechage_until: null, extra_life: false, repechage_best_of: []};
  assert.deepEqual(normalizeFormat(playoff({repechage: false, third_place_best_of: 3})), {...playoff({repechage: false, repechage_fee: 0, third_place_best_of: 3}), ...none});
  assert.deepEqual(normalizeFormat(playoff({format: "SWISS_PLAYOFF", playoff_size: 8, playoff_best_of: [3, 3, 5], third_place_best_of: 3})), {
    ...playoff({format: "SWISS_PLAYOFF", playoff_size: 8, playoff_best_of: [3, 3, 5], third_place_best_of: 3}),
    ...none,
  });
  // the request's fields come through the same
  assert.deepEqual(
    formatOfRequest({format: "PLAYOFF", playoff_size: null, repechage: true, repechage_fee: 10, playoff_best_of: [1, 1, 3, 3, 3], third_place_best_of: 3, repechage_until: 0, extra_life: true, repechage_best_of: [1, 3, 5, 7]}),
    playoff({repechage_until: 0, extra_life: true, repechage_best_of: [1, 3, 5, 7]})
  );
});

test("the rules: Repasaž do one of its 4 rounds, Ekstra život only with Repasaž do finala, its own games odd 1–9, 3 or 4 with Revanš; with them it is accepted (DECISIONS 198)", () => {
  assert.deepEqual(playoffFormatErrors(playoff(), {maxTeams: null}), {});
  assert.deepEqual(playoffFormatErrors(playoff({repechage_until: null}), {maxTeams: null}), {repechage_until: REPECHAGE_UNTIL_ERROR});
  assert.deepEqual(playoffFormatErrors(playoff({repechage_until: 4}), {maxTeams: null}), {repechage_until: REPECHAGE_UNTIL_ERROR});
  assert.deepEqual(playoffFormatErrors(playoff({extra_life: true, repechage_best_of: [3, 3, 5, 5]}), {maxTeams: null}), {extra_life: EXTRA_LIFE_ERROR});
  assert.deepEqual(playoffFormatErrors(playoff({repechage_best_of: [3, 4, 5]}), {maxTeams: null}), {repechage_best_of: BEST_OF_ERROR});
  assert.deepEqual(playoffFormatErrors(playoff({repechage_until: 0, extra_life: true}), {maxTeams: null}), {repechage_best_of: BEST_OF_ERROR});
  // without a repasaž none of it is looked at
  assert.deepEqual(playoffFormatErrors(playoff({repechage: false, repechage_until: 9, repechage_best_of: [2]}), {maxTeams: null}), {});
});

test("once it started Repasaž do and Ekstra život are locked; its own games still change", () => {
  const before = playoff({repechage_until: 0, extra_life: true, repechage_best_of: [3, 3, 5, 5]});
  assert.equal(lockedFormatChanged(before, {...before, repechage_until: 1, extra_life: false}), true);
  assert.equal(lockedFormatChanged(before, {...before, extra_life: false}), true);
  assert.equal(lockedFormatChanged(before, {...before, repechage_best_of: [1, 3, 5, 7]}), false);
  // settings stored before these fields read as none
  assert.equal(lockedFormatChanged({...playoff({repechage: false}), repechage_until: undefined, extra_life: undefined}, {...playoff({repechage: false}), repechage_until: null, extra_life: false}), false);
});

const flags = {openSignups: false, autoPublish: false};
const draft = (t: FormatSettings): FormatDraft => ({...formatDraftOf(t), ...flags});

test("the form's draft: a stored Playoff s repasažom comes back as it was, Repasaž do other than Finale switches Ekstra život off, each rule's error lands on its field", () => {
  const stored = normalizeFormat(playoff({repechage_until: 0, extra_life: true, repechage_best_of: [1, 3, 5, 7]}));
  assert.deepEqual([draft(stored).repechageUntil, draft(stored).extraLife, draft(stored).repechageBestOf], [0, true, [1, 3, 5, 7]]);
  assert.deepEqual(formatOfDraft(draft(stored)), stored);
  assert.equal(lockedFormatChanged(stored, formatOfDraft(draft(stored))), false);
  // without Ekstra život Revanš's row stays in the form (for when it is switched on) but isn't sent
  const plain = normalizeFormat(playoff());
  assert.deepEqual(draft(plain).repechageBestOf, [3, 3, 5, 5]);
  assert.deepEqual(formatOfDraft(draft(plain)).repechage_best_of, [3, 3, 5]);
  const half = changeFormatDraft(draft(stored), "repechageUntil", 1);
  assert.equal(half.extraLife, false);
  assert.deepEqual(formatDraftErrors({...draft(plain), repechageBestOf: [3, 2, 5, 5]}, {rounds: "0", maxTeams: ""}), {repechageBestOf: BEST_OF_ERROR});
});

test("Vremenska simulacija of a Playoff s repasažom: every loser buys one, each Kolo with both rounds' tables (PR1)", () => {
  const s = {playoff_best_of: [1, 1, 3, 3, 3], third_place_best_of: null, repechage_until: 1, extra_life: false, repechage_best_of: [3, 3, 5], game_minutes: 35};
  const sim = repechageSimulation(s, 16, "18:00")!;
  assert.equal(sim.headline, "Kostur 16, bez slobodnih prolaza · 7 kola");
  assert.deepEqual(
    sim.rows.map((r) => [r.kolo, r.name, r.tables, r.games]),
    [
      ["Kolo 1", "1/8 finala", "8 stolova", "1 partija"],
      ["Kolo 2", "1/4 finala · Repasaž 1", "4 + 4 stola", "do 2 pobjede"],
      ["Kolo 3", "1/2 finala · Repasaž 2", "2 + 4 stola", "do 2 pobjede"],
      ["Kolo 4", "Finale glavnog · Repasaž 3", "1 + 2 stola", "do 2 pobjede"],
      ["Kolo 5", "Repasaž 4", "2 stola", "do 2 pobjede"],
      ["Kolo 6", "Finale repasaža", "1 stol", "do 2 pobjede"],
      ["Kolo 7", "Veliko finale", "1 stol", "do 3 pobjede"],
    ]
  );
  // each Kolo as long as its longest match of both brackets, a 5-minute break after each but the last (6): at least
  // 30 + 35 × (1 + 2 × 5 + 3) = 520 min, at most 30 + 35 × (1 + 3 × 5 + 5) = 765 min, expected ≈ 703 min
  assert.equal(sim.range, "najkraće 8 h 40 min, najdulje 12 h 45 min");
  assert.equal(sim.total, "≈ 11 h 45 min");
  assert.equal(sim.end, "Početak 18:00, kraj oko 5:45");
  // 13 teams: the 1/8 finala's free passes leave Repasaž 1 with 5 losers
  const thirteen = repechageSimulation(s, 13, null)!;
  assert.equal(thirteen.headline, "Kostur 16, 3 slobodna prolaza · 7 kola");
  assert.deepEqual(thirteen.rows.slice(0, 2).map((r) => r.tables), ["5 stolova · 3 prolaza", "4 + 2 stola · 1 prolaz"]);
  // with Ekstra život, Revanš last
  assert.equal(repechageSimulation({...s, repechage_until: 0, extra_life: true, repechage_best_of: [3, 3, 5, 5]}, 16, null)!.rows.at(-1)?.name, "Revanš");
});

test("a bracket without the round of Repasaž do: the form says there will be no repasaž (the user, 19.12.); Pogledaj kostur's Kolos when there is one", () => {
  assert.equal(repechageMissing(3, 6), "Uz 6 ekipa kostur je 8 i nema 1/8 finala: repasaža neće biti, a 1. i 2. mjesto daje finale.");
  assert.equal(repechageMissing(2, 4), "Uz 4 ekipe kostur je 4 i nema 1/4 finala: repasaža neće biti, a 1. i 2. mjesto daje finale.");
  assert.equal(repechageMissing(1, 6), null);
  assert.equal(repechageMissing(3, 9), null);
  assert.equal(repechageSimulation({playoff_best_of: [1, 1, 3, 3, 3], third_place_best_of: null, repechage_until: 3, extra_life: false, repechage_best_of: [3, 3, 5], game_minutes: 35}, 6, null), null);
  const kolos = repechagePreviewKolos({playoff_best_of: [1, 1, 3, 3, 3], third_place_best_of: null, repechage_until: 1, extra_life: false, repechage_best_of: [3, 3, 5]}, 13)!;
  assert.deepEqual(
    kolos.map((k) => [k.number, k.name, k.main_name, k.tables, k.byes, k.repasaz, k.grand]),
    [
      [1, "1/8 finala", "1/8 finala", 8, 3, null, null],
      [2, "1/4 finala · Repasaž 1", "1/4 finala", 4, 0, {name: "Repasaž 1", tables: 3, byes: 1}, null],
      [3, "1/2 finala · Repasaž 2", "1/2 finala", 2, 0, {name: "Repasaž 2", tables: 4, byes: 1}, null],
      [4, "Finale glavnog · Repasaž 3", "Finale glavnog", 1, 0, {name: "Repasaž 3", tables: 2, byes: 0}, null],
      [5, "Repasaž 4", null, 0, 0, {name: "Repasaž 4", tables: 2, byes: 0}, null],
      [6, "Finale repasaža", null, 0, 0, {name: "Finale repasaža", tables: 1, byes: 0}, null],
      [7, "Veliko finale", null, 1, 0, null, "grand"],
    ]
  );
});

test("the form's simulation: the repasaž's when the bracket has its round (no match for 3rd place, Revanš only with Ekstra život), else the plain Playoff's with the note", () => {
  const form = {playoff_best_of: [1, 1, 3, 3, 3], third_place_best_of: 3, repechage: true, repechage_until: 1, extra_life: true, repechage_best_of: [3, 3, 5, 7]};
  const withRepasaz = formSimulation(form, 16, 35, null);
  assert.equal(withRepasaz.repasaz, true);
  assert.equal(withRepasaz.missing, null);
  // Ekstra život held with Repasaž do 1/2 plays no Revanš
  assert.equal(withRepasaz.sim?.rows.at(-1)?.name, "Veliko finale");
  assert.equal(formSimulation({...form, repechage_until: 0}, 16, 35, null).sim?.rows.at(-1)?.name, "Revanš");
  // 6 teams with Repasaž do 1/8: the plain bracket of 8, without its match for 3rd place, and the note
  const without = formSimulation({...form, repechage_until: 3}, 6, 35, null);
  assert.deepEqual([without.repasaz, without.missing], [false, repechageMissing(3, 6)]);
  assert.deepEqual(without.sim?.rows.map((r) => r.name), ["1/4 finala", "1/2 finala", "Finale"]);
  // no repasaž: the plain Playoff with its match for 3rd place
  const plain = formSimulation({...form, repechage: false}, 8, 35, null);
  assert.deepEqual([plain.repasaz, plain.missing, plain.sim?.rows.at(-1)?.name], [false, null, "Finale · Za 3. mjesto"]);
  assert.equal(formPreviewKolos({...form, repechage: false}, 8), null);
  assert.equal(formPreviewKolos(form, 16)?.at(-1)?.name, "Veliko finale");
});

test("the form's rows of games: a Playoff's 5 rows (and Meč za 3. mjesto); with a repasaž named by Kolo, then Repasaž's own Kolos, Revanš only with Ekstra život and Repasaž do finala (PR1)", () => {
  const d = draft(normalizeFormat(playoff({repechage_until: 0, extra_life: true, repechage_best_of: [1, 3, 5, 7]})));
  assert.deepEqual(
    formGameRows(d).map((r) => [r.name, r.games, r.field, r.index]),
    [
      ["Ranija kola", 1, "bracketBestOf", 0],
      ["Kolo 1/8 finala", 1, "bracketBestOf", 1],
      ["Kolo 1/4 finala", 3, "bracketBestOf", 2],
      ["Kolo 1/2 finala", 3, "bracketBestOf", 3],
      ["Kolo finala glavnog", 3, "bracketBestOf", 4],
      ["Kola samo Repasaža", 1, "repechageBestOf", 0],
      ["Finale repasaža", 3, "repechageBestOf", 1],
      ["Veliko finale", 5, "repechageBestOf", 2],
      ["Revanš", 7, "repechageBestOf", 3],
    ]
  );
  // Ekstra život held with Repasaž do 1/2: no Revanš
  assert.equal(formGameRows({...d, repechageUntil: 1}).at(-1)?.name, "Veliko finale");
  // without a repasaž: the round names and Meč za 3. mjesto when it is played
  assert.deepEqual(
    formGameRows({...d, repechage: false, thirdPlace: true, thirdPlaceBestOf: 3}).map((r) => r.name),
    ["Ranije runde", "1/8 finala", "1/4 finala", "1/2 finala", "Finale", "Za 3. mjesto"]
  );
  assert.equal(formGameRows({...d, repechage: false, thirdPlace: false}).length, 5);
});

test("the tournament's page says it is a Playoff s repasažom, up to which round the repasaž is bought, Ekstra život, and the price (DECISIONS 198)", () => {
  const t = {rounds: 0, matches_per_round: 1, format: "PLAYOFF", playoff_size: null, repechage: true, repechage_fee: 10, repechage_until: 1, extra_life: false};
  assert.deepEqual(formatRow({...t, teams: 13}), {title: "Playoff s repasažom · kostur prema broju ekipa", sub: "Za 13 ekipa kostur 16, 3 slobodna prolaza · repasaž do 1/2 finala"});
  assert.deepEqual(formatRow({...t, teams: 0, repechage_until: 0, extra_life: true}), {
    title: "Playoff s repasažom · kostur prema broju ekipa",
    sub: "U kosturu su sve ekipe koje dođu, najmanje 4 · repasaž do finala · ekstra život u velikom finalu",
  });
  // drawn
  assert.deepEqual(formatRow({...t, playoff_size: 8}), {title: "Playoff s repasažom · kostur 8", sub: "Repasaž do 1/2 finala"});
  assert.deepEqual(repechageRow(t), {title: "Repasaž 10 € po ekipi", sub: "Kupuje se na turniru, kod organizatora"});
  // a plain Playoff as before
  assert.deepEqual(formatRow({...t, repechage: false, playoff_size: 8}), {title: "Playoff · kostur 8", sub: "Tko izgubi, ispao je"});
});
