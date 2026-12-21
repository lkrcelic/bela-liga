import type {TournamentResults, TournamentStage, TournamentStageKolo, TournamentStageTeam} from "@/app/_interfaces/tournament";
import {THIRD_PLACE, type TournamentFormat} from "@/app/_lib/tournamentFormat";
import {koloStage, majority, type StageTournament} from "@/app/_lib/tournamentStages";
import {count, NOUN} from "@/app/_lib/ui/text";

// Švicarac + playoff's words on the organizer's and the players' screens (Claude Design "Format turnira" FD1–FD6,
// DECISIONS 169): a Kolo's line in Kola, a team's line in Prijave, the games of a playoff match. Framework free so it
// can be unit tested.

// Kola's line on top (FD1): how the Kolos are made, when teams drop out, when the playoff is made
export function stageKolaText(stage: Pick<TournamentStage, "repechage" | "swiss_kolos"> & Partial<Pick<TournamentStage, "knockout">>): string {
  if (stage.knockout?.repechage?.on) return KNOCKOUT_REPECHAGE_KOLA_TEXT;
  if (stage.knockout) return KNOCKOUT_KOLA_TEXT;
  const n = stage.swiss_kolos;
  if (!stage.repechage) return `Prvo kolo se slaže nasumično, ostala po poretku. Playoff se slaže kad završi Kolo ${n}, iz vrha poretka.`;
  return `Prvo kolo se slaže nasumično, ostala po poretku Glavne i Repasaža. Nakon svakog kola od 2. ispadaju zadnji iz Glavne. Playoff se slaže kad završi Kolo ${n}.`;
}

// The side card of a Kolo being played or played (FD3): what comes next. The playoff's rounds after its first come by
// themselves; the last round has nothing after it. A Playoff's come by themselves only with Automatska kola (auto)
export function nextKoloText(stage: TournamentStage | null | undefined, kolo: number, live: boolean, auto = false): string {
  const next = kolo + 1;
  if (stage && isKnockout(stage)) return knockoutNextText(stage, kolo, live, auto) ?? "";
  const k = stage?.kolos[next - 1];
  if (!stage || !k) return live ? `Kad svi stolovi završe, aplikacija složi skicu Kola ${next} po poretku.` : `Skica Kola ${next} slaže se po poretku.`;
  if (!k.playoff) return live ? `Kad svi stolovi završe, aplikacija složi skicu Kola ${next} po poretku Glavne i Repasaža.` : `Skica Kola ${next} slaže se po poretku Glavne i Repasaža.`;
  if (kolo === stage.swiss_kolos) return live ? `Kad svi stolovi završe, aplikacija složi skicu ${koloOf(stage, next)}: objaviš je kad naplatiš repasaže.` : `Skica ${koloOf(stage, next)} slaže se iz Glavne i Repasaža.`;
  return live ? `Kad svi mečevi završe, aplikacija sama složi i objavi ${koloOf(stage, next) === "Finala" ? "finale i utakmicu za 3. mjesto" : k.name}.` : `${k.name} se slaže samo od pobjednika.`;
}

// A playoff match's games: "1 partija", "do 2 pobjede"
export const gamesLabel = (bestOf: number) => (bestOf <= 1 ? count(1, NOUN.partija) : `do ${majority(bestOf)} pobjede`);

// A Kolo's name: "Kolo 3", "1/4 finala", "Finale" (a tournament without stages: "Kolo n")
export const koloTitle = (stage: TournamentStage | null | undefined, n: number) => stage?.kolos[n - 1]?.name ?? `Kolo ${n}`;

// The same in the genitive, after "Skica", "Stolovi", "nakon": "Kola 3", "1/4 finala", "Finala"
export const koloOf = (stage: TournamentStage | null | undefined, n: number) => {
  const k = stage?.kolos[n - 1];
  if (!k || !k.playoff) return `Kola ${n}`;
  return k.name === "Finale" ? "Finala" : k.name;
};

// A Kolo on the phone's card (Isključeni's chip, slobodna runda, čekanje): "Kolo 3/5" of the Swiss Kolos, a playoff round
// by its name ("1/2 finala"), not "Kolo 7/5" (DECISIONS 174); a tournament without stages "Kolo k/Broj kola"
export const cardKolo = (stage: Pick<TournamentStage, "kolos" | "swiss_kolos"> | null | undefined, k: number, rounds: number) => {
  const x = stage?.kolos[k - 1];
  return x?.playoff ? x.name : `Kolo ${k}/${stage?.swiss_kolos ?? rounds}`;
};

// A table's Kolo after "u" (Isključeni ste: "… niste došli za Stol 2 u 1/2 finala"): "u Kolu 3", "u 1/2 finala", "u
// finalu", "u meču za 3. mjesto" (DECISIONS 174); Playoff s repasažom's rounds "u Repasažu 2", "u finalu repasaža",
// "u finalu glavnog", "u velikom finalu", "u revanšu" (DECISIONS 192)
export function inKolo(name: string): string {
  if (name.startsWith("Kolo ")) return `u Kolu ${name.slice(5)}`;
  if (name === "Finale") return "u finalu";
  if (name.startsWith("Repasaž ")) return `u Repasažu ${name.slice(8)}`;
  if (name === "Finale repasaža") return "u finalu repasaža";
  if (name === "Finale glavnog") return "u finalu glavnog";
  if (name === "Veliko finale") return "u velikom finalu";
  if (name === "Revanš") return "u revanšu";
  if (name.startsWith("Za ")) return `u meču za ${name.slice(3)}`;
  return `u ${name}`;
}

// The pill of a Kolo on the computer (FD3): 1 … 9, 1/8, 1/4, 1/2, F
export const koloPillOf = (stage: TournamentStage | null | undefined, n: number) => stage?.kolos[n - 1]?.pill ?? String(n);

// What Kola says under a Kolo besides its tables (FD1): "ispalo 6" once it is played, "ispada 6" before, the last
// Swiss Kolo "u Glavnoj ostaju 4"; a playoff round its tables and games, the last one "Finale i za 3. mjesto · do 3 i
// do 2 pobjede". withTables: the round's tables are said here (a Kolo still to come shows no tables of its own).
export function koloLine(k: TournamentStageKolo, withTables: boolean): string | null {
  if (k.repasaz !== undefined) return repechageKoloLine(k, withTables);
  if (k.playoff) {
    const games = k.best_of ?? 1;
    const third = k.third_best_of;
    if (third != null) {
      const both =
        games === third ? gamesLabel(games) : games > 1 && third > 1 ? `do ${majority(games)} i do ${majority(third)} pobjede` : `${gamesLabel(games)} i ${gamesLabel(third)}`;
      return `Finale i za 3. mjesto · ${both}`;
    }
    // a round's free passes apart from its tables: "5 stolova · 3 prolaza · 1 partija"
    const tables = withTables && k.tables ? [count(k.tables - (k.byes ?? 0), NOUN.stol), k.byes ? count(k.byes, NOUN.prolaz) : null] : [];
    return [...tables, gamesLabel(games)].filter(Boolean).join(" · ");
  }
  const parts: string[] = [];
  if (k.drops != null) parts.push(`${k.dropped ? "ispalo" : "ispada"} ${k.drops}`);
  if (k.keep != null) parts.push(`u Glavnoj ${k.keep === 1 ? "ostaje" : "ostaju"} ${k.keep}`);
  return parts.length ? parts.join(" · ") : null;
}

// A team's line under its name in Prijave (FD5): "Glavna", "Ispali nakon Kola 4", "Repasaž od Kola 5", "Otišli nakon
// Kola 3 · ispali", in the playoff "Playoff · 3. nositelj"; null before Kolo 1
export function teamStageLine(x: TournamentStageTeam | undefined): {text: string; tone: "plain" | "red" | "navy"} | null {
  if (!x || x.stage == null) return null;
  if (x.seed != null) return {text: `Playoff · ${x.seed}. nositelj`, tone: "navy"};
  if (x.stage === "glavna") return {text: "Glavna", tone: "plain"};
  if (x.stage === "dropped") return {text: `Ispali nakon Kola ${x.after}`, tone: "red"};
  if (x.stage === "repasaz") return {text: `Repasaž od Kola ${x.from}`, tone: "navy"};
  return {text: x.after ? `Otišli nakon Kola ${x.after} · ispali` : "Otišli", tone: "plain"};
}

// Prijave's filter "Ispali bez repasaža": the teams whose switch is open and off (dropped, not paid)
export const unpaidTeam = (x: TournamentStageTeam | undefined) => x?.stage === "dropped" && x.repechage === "open";

// ---------- Poredak (FD2, FD4) ----------

export type StagePick = "glavna" | "repasaz";

// A line across a standings (StandingsLineMark in _ui/sp/Standings): before row `at`
export type StageLineMark = {at: number; label: string; note?: string; tone: "red" | "navy"};

// Poredak's pills: Glavna and Repasaž with their teams. A tournament without a repasaž has one standings, no pills.
export function stagePills(stage: Pick<TournamentStage, "repechage" | "glavna" | "repasaz">): {key: StagePick; label: string}[] {
  if (!stage.repechage) return [];
  return [
    {key: "glavna", label: `Glavna ${stage.glavna.length}`},
    {key: "repasaz", label: `Repasaž ${stage.repasaz.length}`},
  ];
}

const playoffLabel = (n: number) => (n === 1 ? "U playoff ide prva" : `U playoff idu prvih ${n}`);
const kolaOf = (ns: number[]) => (ns.length === 1 ? `Kola ${ns[0]}` : `Kola ${ns.slice(0, -1).join(", ")} i ${ns[ns.length - 1]}`);

// Glavna's line. With a repasaž the red line above the teams that drop out after the Kolo: "Ispadaju nakon Kola 7 · 6
// ekipa" (the Kolo's drops, a team gone from Glavna among them), and on the computer what comes after it: "Po
// trenutnom poretku. Nakon Kola 8 i 9 ispada po 4." Without a repasaž nobody drops: the navy line under the teams that
// go to the playoff.
export function glavnaLine(stage: Pick<TournamentStage, "repechage" | "glavna" | "kolos" | "drop_line" | "dropping_after" | "from_glavna">): StageLineMark | null {
  if (!stage.repechage) {
    const n = stage.from_glavna;
    return n > 0 && n < stage.glavna.length ? {at: n, label: playoffLabel(n), tone: "navy"} : null;
  }
  const after = stage.dropping_after;
  // the line may close the list: a player's Glavna leaves out the teams under it that didn't pay (§11 B3)
  if (stage.drop_line == null || after == null || stage.drop_line > stage.glavna.length) return null;
  const drops = stage.kolos[after - 1]?.drops ?? stage.glavna.length - stage.drop_line;
  if (!drops) return null;
  // the Kolo played to the end: they are out, whatever a correction may still change ("Ispali", no "Po trenutnom")
  const dropped = !!stage.kolos[after - 1]?.dropped;
  const later = stage.kolos.filter((k) => !k.playoff && k.number > after && (k.drops ?? 0) > 0);
  const notes = dropped ? [] : ["Po trenutnom poretku."];
  if (later.length > 0) {
    const same = later.every((k) => k.drops === later[0].drops);
    notes.push(same ? `Nakon ${kolaOf(later.map((k) => k.number))} ispada ${later.length > 1 ? "po " : ""}${later[0].drops}.` : later.map((k) => `Nakon Kola ${k.number} ispada ${k.drops}.`).join(" "));
  }
  const label = `${dropped ? "Ispali" : "Ispadaju"} nakon Kola ${after} · ${count(drops, NOUN.ekipa)}`;
  return {at: stage.drop_line, label, ...(notes.length > 0 && {note: notes.join(" ")}), tone: "red"};
}

// Repasaž's navy line under the teams that go to the playoff
export function repasazLine(stage: Pick<TournamentStage, "repasaz" | "playoff_line">): StageLineMark | null {
  const n = stage.playoff_line;
  return n > 0 && n < stage.repasaz.length ? {at: n, label: playoffLabel(n), tone: "navy"} : null;
}

// Kako se računa's sentence about the stages
export function stageRuleText(stage: Pick<TournamentStage, "repechage" | "swiss_kolos" | "from_glavna">, playoffSize: number): string {
  if (!stage.repechage) return `Nakon Kola ${stage.swiss_kolos} u playoff ${playoffSize} idu prvih ${playoffSize}.`;
  const fromRepasaz = Math.max(0, playoffSize - stage.from_glavna);
  return `Od 2. kola nakon svakog kola zadnji iz Glavne ispadaju. U playoff ${playoffSize} idu ${stage.from_glavna} iz Glavne i ${fromRepasaz} iz Repasaža.`;
}

// ---------- Prijave (FD5, FD6) ----------

// The Repasaž switch of a team: on (in Repasaž), whether it can be changed now, and why not
export function repechageToggle(x: TournamentStageTeam | undefined, knockout = false): {on: boolean; enabled: boolean; locked: boolean; title: string} {
  if (knockout) return knockoutToggle(x);
  if (!x || x.repechage === "off") {
    const title =
      x?.stage === "gone"
        ? "Ekipa je otišla s turnira."
        : x?.stage === "dropped"
          ? "Repasaž se više ne uključuje."
          : "Repasaž se uključuje kad ekipa ispadne iz Glavne, kad svi stolovi kola završe.";
    return {on: false, enabled: false, locked: false, title};
  }
  if (x.repechage === "locked") return {on: true, enabled: false, locked: true, title: `Repasaž je zaključan: ekipa igra u Repasažu od Kola ${x.from}. Iz turnira izlazi s Otišli.`};
  const on = x.stage === "repasaz";
  return {on, enabled: true, locked: false, title: on ? `Ekipa igra u Repasažu od Kola ${x.from}. Isključi dok to kolo nije objavljeno.` : "Uključi kad ekipa plati repasaž: igra od sljedećeg kola."};
}

// Prijave's note while a repasaž can be switched on (FD5)
export function repechageNote(stage: Pick<TournamentStage, "repechage_fee" | "swiss_kolos">, next: number): string {
  const fee = stage.repechage_fee > 0 ? ` (${stage.repechage_fee} € po ekipi)` : "";
  const plays = next > stage.swiss_kolos ? "ulazi u poredak Repasaža za playoff" : `igra od Kola ${next}`;
  return `Repasaž${fee} uključi kad ekipa plati. Prekidač radi tek kad ekipa ispadne iz Glavne, a ekipa ${plays}. Kad se objavi kolo u kojem igra u Repasažu, prekidač se zaključa.`;
}

// Prijave's side card once a Swiss Kolo from the 2nd is played to the end and the next one isn't published (FD6):
// "Kolo 7 je gotovo", how many dropped out after it, how many of them have their repasaž on, and how many teams are
// out without one in all
export function repechageSummary(stage: Pick<TournamentStage, "repechage" | "swiss_kolos" | "kolos" | "teams">, published: number): {kolo: number; dropped: number; paid: number; unpaid: number} | null {
  const k = stage.kolos[published - 1];
  if (!stage.repechage || !k || k.playoff || published < 2 || !k.dropped) return null;
  return {
    kolo: published,
    dropped: k.drops ?? 0,
    paid: stage.teams.filter((x) => x.stage === "repasaz" && x.from === published + 1).length,
    unpaid: stage.teams.filter(unpaidTeam).length,
  };
}

// ---------- the players (FP1–FP5, DECISIONS 170) ----------

// Početna's pills (FP1–FP4): Glavna and Repasaž (Poredak without a repasaž), then the published Kolos by their name
// (Kolo 1 … 1/4 finala, Finale). Keys: 0 Glavna or Poredak, -1 Repasaž, n Kolo n.
export const GLAVNA_PILL = 0;
export const REPASAZ_PILL = -1;
// a Playoff's drawn bracket (PO3, PO5; DECISIONS 182)
export const KOSTUR_PILL = -2;

export function homePills(stage: Pick<TournamentStage, "repechage" | "kolos"> & Partial<Pick<TournamentStage, "knockout" | "final_places">>, published: number[], live: number | null): {key: number; label: string; live?: boolean}[] {
  // a Playoff (PO5): Kostur, then its rounds out; once it is over Poredak, the final standings, first
  if (stage.knockout) {
    // with a repasaž a Kolo holds two rounds, so its pill is its number (the user, 19.12.)
    const label = (n: number) => (stage.knockout?.repechage?.on ? `Kolo ${n}` : stage.kolos[n - 1]?.name ?? `Kolo ${n}`);
    return [
      ...(stage.final_places ? [{key: GLAVNA_PILL, label: "Poredak"}] : []),
      {key: KOSTUR_PILL, label: "Kostur"},
      ...published.map((n) => ({key: n, label: label(n), live: n === live})),
    ];
  }
  return [
    {key: GLAVNA_PILL, label: stage.repechage ? "Glavna" : "Poredak"},
    ...(stage.repechage ? [{key: REPASAZ_PILL, label: "Repasaž"}] : []),
    ...published.map((n) => ({key: n, label: stage.kolos[n - 1]?.name ?? `Kolo ${n}`, live: n === live})),
  ];
}

// Which pill opens (§11 B2): in the Swiss Kolos the standings the team is in (Repasaž for a team in it or out of
// Glavna once its Kolo is over, else Glavna); once the playoff is out its round being played, else its latest
export function homeOpenPill(stage: Pick<TournamentStage, "repechage" | "kolos" | "teams"> & Partial<Pick<TournamentStage, "knockout" | "final_places">>, published: number[], live: number | null, teamId: number | null): number {
  const last = published[published.length - 1];
  // a Playoff over opens its final standings; before its first round is out, its bracket
  if (stage.knockout && stage.final_places) return GLAVNA_PILL;
  if (stage.knockout && last == null) return KOSTUR_PILL;
  // the playoff's round being played, else its latest (a Playoff's rounds are every Kolo)
  if (last != null && stage.kolos[last - 1]?.playoff) return live != null && published.includes(live) ? live : last;
  const x = teamId == null ? undefined : stage.teams.find((t) => t.team_id === teamId);
  return stage.repechage && (x?.stage === "repasaz" || (x?.stage === "dropped" && x.final)) ? REPASAZ_PILL : GLAVNA_PILL;
}

// The blue card's line beside STOL n (FP1, FP2, FP4): "Kolo 5/9 · Glavna", "Kolo 6/9 · Repasaž", a playoff table's name
// and games ("1/4 finala · do 2 pobjede", "Za 3. mjesto · 1 partija"); without a repasaž "Kolo 5/9"
export function stageTableLabel(
  stage: Pick<TournamentStage, "repechage" | "swiss_kolos" | "teams">,
  kolo: number,
  teamId: number,
  playoff: {name: string; best_of: number} | null | undefined,
): string {
  if (playoff) return `${playoff.name} · ${gamesLabel(playoff.best_of)}`;
  const base = `Kolo ${kolo}/${stage.swiss_kolos}`;
  if (!stage.repechage) return base;
  const x = stage.teams.find((t) => t.team_id === teamId);
  return `${base} · ${x?.stage === "repasaz" && x.from != null && x.from <= kolo ? "Repasaž" : "Glavna"}`;
}

// "Ispali iz Glavne" (FP3): the card of a team out of Glavna that hasn't paid for Repasaž, until the playoff is out:
// its place in Glavna when it dropped (the server's `place`, none when the standings are of a later Kolo), its wins and
// point difference (totals). The note says the price and what paying gives; after the last Swiss Kolo it only enters Repasaž's
// standings for the playoff.
export function droppedCard(
  stage: Pick<TournamentStage, "repechage" | "repechage_fee" | "swiss_kolos" | "teams" | "playoff_started">,
  teamId: number,
  totals: {wins: number; point_difference: number} | null,
): {after: number; sub: string; fee: string; note: string} | null {
  const x = stage.teams.find((t) => t.team_id === teamId);
  // a team under the line of the Kolo still played is only dropping by the standings now: no card until it is over
  if (!stage.repechage || stage.playoff_started || x?.stage !== "dropped" || !x.final || x.after == null) return null;
  const place = x.place ?? 0;
  const record = totals ? `${count(totals.wins, NOUN.pobjeda)}, ${signed(totals.point_difference)}` : null;
  const sub = [place > 0 ? `${place}. mjesto nakon Kola ${x.after}` : `Nakon Kola ${x.after}`, record].filter(Boolean).join(" · ");
  const last = x.after >= stage.swiss_kolos;
  const note = last
    ? "Platite organizatoru prije playoffa i ulazite u poredak Repasaža za playoff, s pobjedama i razlikom iz Glavne."
    : "Platite organizatoru i igrate dalje u Repasažu, s pobjedama i razlikom iz Glavne. Možete i kasnije, prije bilo kojeg kola.";
  return {after: x.after, sub, fee: stage.repechage_fee > 0 ? `${stage.repechage_fee} € po ekipi` : "besplatan", note};
}

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");

// The team has nothing left to play (Kraj turnira) once the playoff is out: it isn't in it, lost a match in it (the
// 1/2 finala's losers still play for 3rd place), or its table of the last round is over
export function stagedTeamDone(stage: Pick<TournamentStage, "playoff_started" | "kolo_count" | "kolos" | "teams"> & Partial<Pick<TournamentStage, "knockout" | "final_places">>, kolos: PlayoffKolo[], teamId: number): boolean {
  if (stage.knockout?.repechage?.on) return repechageTeamDone(stage, teamId);
  if (!stage.playoff_started) return false;
  const x = stage.teams.find((t) => t.team_id === teamId);
  if (!x || x.seed == null) return true;
  const last = lastMatch(stage, kolos, teamId);
  if (!last || !last.over) return false;
  if (last.kolo >= stage.kolo_count) return true;
  // the 1/2 finala's loser plays for 3rd place when the last round has that match
  const semi = last.kolo === stage.kolo_count - 1 && stage.kolos[stage.kolo_count - 1]?.third_best_of != null;
  return !last.won && !semi;
}

type PlayoffKolo = {number: number; published: boolean; tables: {team1_id: number; team2_id: number; team1_wins: number; team2_wins: number; open: boolean; playoff?: {name: string; best_of: number} | null}[]};

// the team's latest playoff match: its Kolo, its name, whether it is over and won
function lastMatch(stage: Pick<TournamentStage, "kolos">, kolos: PlayoffKolo[], teamId: number) {
  const mine = kolos
    .filter((k) => k.published && stage.kolos[k.number - 1]?.playoff)
    .flatMap((k) => k.tables.filter((t) => t.team1_id === teamId || t.team2_id === teamId).map((t) => ({kolo: k.number, t})))
    .sort((a, b) => b.kolo - a.kolo)[0];
  if (!mine) return null;
  const [w, l] = mine.t.team1_id === teamId ? [mine.t.team1_wins, mine.t.team2_wins] : [mine.t.team2_wins, mine.t.team1_wins];
  return {kolo: mine.kolo, name: mine.t.playoff?.name ?? stage.kolos[mine.kolo - 1]?.name ?? "", over: !mine.t.open, won: w > l, wins: w, losses: l};
}

// Between the team's tables (Turnir · čekanje stola): what the card says of the Kolo to come. A Swiss Kolo "Kolo 3/4 ·
// Repasaž"; the playoff before it is out "Playoff uskoro" (who is in it is known once the organizer publishes it, after
// the late repasaže); in the playoff its next round, for a 1/2 finala's loser "Za 3. mjesto". null without stages.
export function stagedNext(
  stage: Pick<TournamentStage, "repechage" | "swiss_kolos" | "teams" | "kolos" | "playoff_started"> | null | undefined,
  kolos: PlayoffKolo[],
  teamId: number,
  next: number,
): {kolo: string; big: string; line?: string} | null {
  const k = stage?.kolos[next - 1];
  if (!stage || !k) return null;
  if (k.repasaz !== undefined) {
    // Playoff s repasažom: the round the team plays in the Kolo, by its bracket
    const x = stage.teams.find((t) => t.team_id === teamId);
    const name = k.grand ? k.name : x?.stage === "repasaz" ? (k.repasaz?.name ?? k.name) : (k.main_name ?? k.name);
    return {kolo: name, big: `${name} uskoro`};
  }
  if (!k.playoff) return {kolo: stageTableLabel(stage, next, teamId, null), big: `Kolo ${next} uskoro`};
  if (!stage.playoff_started) return {kolo: k.name, big: "Playoff uskoro", line: "Playoff se slaže iz Glavne i Repasaža. Ako ste u njemu, ovdje vidite svoj stol."};
  const last = lastMatch(stage, kolos, teamId);
  const name = k.third_best_of != null && last && last.over && !last.won ? "Za 3. mjesto" : k.name;
  return {kolo: name, big: `${name} uskoro`};
}

// The tournament page's Tvoja ekipa between the team's tables, for Švicarac + playoff, as Početna's card says it
// (DECISIONS 174): out of Glavna without a repasaž its place and the price; done how far it came; otherwise its table
// of the Kolo being played (live) and what comes next. leave: Odlazimo only in the Swiss and not out of Glavna (§11 B1,
// DECISIONS 170).
export function stagedWaiting(
  stage: Pick<TournamentStage, "repechage" | "repechage_fee" | "swiss_kolos" | "teams" | "kolos" | "playoff_started" | "kolo_count" | "final_places">,
  kolos: PlayoffKolo[],
  teamId: number,
  live: number,
  totals: {wins: number; point_difference: number} | null,
): {text: string; leave: boolean; leaveText?: string} {
  const dropped = droppedCard(stage, teamId, totals);
  if (dropped) return {text: `Ispali ste iz Glavne · ${dropped.sub}. Repasaž je ${dropped.fee}. ${dropped.note}`, leave: false};
  const offer = repechageOfferCard(stage, kolos, teamId);
  if (offer) return {text: `${offer.title}. ${offer.line} ${offer.note}`, leave: false};
  if (stagedTeamDone(stage, kolos, teamId)) return {text: `${stagedEndTitle(stage, kolos, teamId)}. Turnir završava kad svi stolovi završe.`, leave: false};
  // a Kolo of Playoff s repasažom holds two rounds: its number
  const liveName = stage.kolos[live - 1]?.repasaz !== undefined ? `Kolo ${live}` : (stage.kolos[live - 1]?.name ?? `Kolo ${live}`);
  const played = `Vaš stol ${inKolo(liveName)} je odigran.`;
  const next = stagedNext(stage, kolos, teamId, live + 1);
  // Odlazimo in the playoff too, between its rounds: the other team goes on alone (DECISIONS 179)
  return {text: next ? `${played} ${next.big}: kreće kad svi stolovi završe.` : played, leave: true, ...(stage.playoff_started && {leaveText: LEAVE_BETWEEN_PLAYOFF.text})};
}

// The tournament page's Tvoja ekipa between the tables, for any tournament: a plain Švicarac its Kolo played and
// Odlazimo; a Švicarac + playoff as Početna (stagedWaiting), quiet and without Odlazimo until its stages are read
// (DECISIONS 174). results.my_team_id is the viewer's team when the results know it.
export function waitingWords(
  t: {format: TournamentFormat; live_kolo: number | null; me: {team_id: number} | null},
  results: Pick<TournamentResults, "stage" | "kolos" | "standings" | "my_team_id"> | null | undefined,
): {text: string; leave: boolean; leaveText?: string} {
  const kolo = t.live_kolo;
  const quiet = "Sljedeće kolo uskoro: stol će se pojaviti ovdje.";
  if (t.format !== "SWISS_PLAYOFF" && t.format !== "PLAYOFF") return {text: kolo ? `Vaš stol u Kolu ${kolo} je odigran. Sljedeće kolo kreće kad svi stolovi završe.` : quiet, leave: true};
  const stage = results?.stage;
  if (!stage || !results || !kolo || !t.me) return {text: quiet, leave: false};
  const teamId = results.my_team_id ?? t.me.team_id;
  const row = stage.glavna.find((r) => r.team_id === teamId) ?? results.standings.find((r) => r.team_id === teamId) ?? null;
  return stagedWaiting(stage, results.kolos, teamId, kolo, row && {wins: row.wins, point_difference: row.point_difference});
}

// Isključeni ste: the Kolos that stay in the standings, the Swiss ones before the Kolo the team was excluded in (a
// playoff round's are not in them, DECISIONS 174); null when none
export function excludedStays(kolo: number | null, swissKolos: number): string | null {
  const played = Math.min((kolo ?? 1) - 1, swissKolos);
  if (played <= 0) return null;
  return played === 1 ? "Kolo 1 ostaje u poretku." : `Kola 1${played > 2 ? `–${played}` : " i 2"} ostaju u poretku.`;
}

// Kraj turnira's title for a team of Švicarac + playoff (§11 D): its final place once the final is played, else how far
// it came: "Ispali u 1/4 finala", the last round's places, "Niste u playoffu"
export function stagedEndTitle(stage: Pick<TournamentStage, "kolos" | "teams" | "final_places"> & Partial<Pick<TournamentStage, "places">>, kolos: PlayoffKolo[], teamId: number): string {
  // a Playoff's place is shared within a round (5., 5., 5., 5.)
  const shared = stage.places?.find((g) => g.place != null && g.team_ids.includes(teamId));
  if (shared) return `${shared.place}. mjesto`;
  const place = stage.final_places?.indexOf(teamId) ?? -1;
  if (place >= 0) return `${place + 1}. mjesto`;
  // Playoff s repasažom: the round it went out in, of either bracket
  const round = stage.teams?.find((t) => t.team_id === teamId)?.round;
  if (round) return `Ispali ${inKolo(round)}`;
  const last = lastMatch(stage, kolos, teamId);
  if (!last) return "Niste u playoffu";
  if (last.name === "Finale") return last.won ? "1. mjesto" : "2. mjesto";
  if (last.name === "Za 3. mjesto") return last.won ? "3. mjesto" : "4. mjesto";
  return `Ispali u ${last.name}`;
}

// ---------- a Playoff (DECISIONS 181; canvas Format turnira PO2, PO5–PO7) ----------

type Knockout = Pick<TournamentStage, "knockout" | "kolos" | "kolo_count" | "places">;

// The stage is a Playoff's (its Kolo 1 is the draw into the bracket)
export const isKnockout = (stage: Pick<TournamentStage, "knockout"> | null | undefined): boolean => stage?.knockout != null;

// Kola's line on top for a Playoff (PO2)
export const KNOCKOUT_KOLA_TEXT = "Prvo kolo je ždrijeb u kostur od ekipa koje dođu, najmanje 4; slobodne prolaze daje ždrijeb. Iduće runde slažu se same od pobjednika.";

// "kostur 16, 5 stolova i 3 slobodna prolaza" of the bracket's first round (planned or drawn)
function bracketWords(stage: Knockout): string | null {
  const k = stage.kolos[0];
  if (!stage.knockout?.size || !k) return null;
  const real = (k.tables ?? 0) - k.byes;
  return `kostur ${stage.knockout.size}, ${count(real, NOUN.stol)}${k.byes > 0 ? ` i ${count(k.byes, NOUN.slobodanProlaz)}` : ""}`;
}

// Before the draw (Složi Kolo 1): who it is made from and what it gives, from the teams that play now (before the
// tournament's day all signed up, DECISIONS 175); null below 4 teams (the server's reason says it)
export function knockoutPlanText(stage: Knockout, beforeDay: boolean): string | null {
  const words = bracketWords(stage);
  if (!words || !stage.knockout) return null;
  const who = beforeDay ? `${count(stage.knockout.teams, NOUN.ekipa)} ${stage.knockout.teams === 1 ? "je prijavljena" : "je prijavljeno"}` : `${count(stage.knockout.teams, NOUN.ekipa)} ${stage.knockout.teams === 1 ? "je potvrdila" : "je potvrdilo"} dolazak`;
  return `Kolo 1 je ždrijeb u kostur. ${who}: ${words}. Slobodne prolaze daje ždrijeb, nasumično.`;
}

// The draft of Kolo 1 (PO2): "13 ekipa je potvrdilo dolazak: kostur 16, 5 stolova i 3 slobodna prolaza iz ždrijeba."
export function knockoutDrawText(stage: Knockout, beforeDay: boolean): string | null {
  const words = bracketWords(stage);
  if (!words || !stage.knockout) return null;
  const teams = stage.knockout.teams;
  const who = beforeDay ? `${count(teams, NOUN.ekipa)} ${teams === 1 ? "je prijavljena" : "je prijavljeno"}` : `${count(teams, NOUN.ekipa)} ${teams === 1 ? "je potvrdila" : "je potvrdilo"} dolazak`;
  return `${who}: ${words} iz ždrijeba. Novi ždrijeb složi parove i slobodne prolaze ponovo, nasumično.`;
}

// The side card of a playoff round being played: what comes next. With Automatska kola the next round goes out by
// itself, else it is a draft to publish (DECISIONS 179)
export function knockoutNextText(stage: Knockout, kolo: number, live: boolean, auto: boolean): string | null {
  const k = stage.kolos[kolo];
  if (!k) return null;
  if (k.repasaz !== undefined) {
    if (k.grand === "grand" && !live) return "Veliko finale igraju pobjednik glavnog kostura i pobjednik Repasaža.";
    if (k.grand === "rematch") return "Revanš se slaže ako pobjednik glavnog kostura izgubi Veliko finale i plati ekstra život: uključiš mu Repasaž u Prijavama.";
    if (!live) return `Kolo ${kolo + 1} (${k.name}) slaže se od pobjednika i ekipa koje su platile repasaž.`;
    return `Kad svi mečevi završe, aplikacija složi skicu Kola ${kolo + 1}: ${k.name}. Uključiš repasaže ekipama koje su platile, pregledaš je i objaviš. Kolo samo od slobodnih prolaza objavi se samo.`;
  }
  const what = koloOf(stage as TournamentStage, kolo + 1) === "Finala" ? "finale" + (k.third_best_of != null ? " i meč za 3. mjesto" : "") : k.name;
  if (!live) return `${k.name} se slaže samo od pobjednika.`;
  return auto ? `Kad svi mečevi završe, aplikacija sama složi i objavi ${what}.` : `Kad svi mečevi završe, aplikacija složi skicu: ${what}. Pregledaš je i objaviš.`;
}

// Where a team of a Playoff is: its place once the final is played, else still in it, or the round it went out in
// (Prijave's line under its name); null before the draw
export function knockoutTeamLine(stage: Knockout & Partial<Pick<TournamentStage, "teams">>, teamId: number): {text: string; tone: "plain" | "red" | "navy"} | null {
  if (stage.knockout?.repechage?.on) return repechageTeamLine(stage, teamId);
  const group = stage.places?.find((g) => g.team_ids.includes(teamId));
  if (!group) return null;
  if (group.place != null) return {text: `${group.place}. mjesto`, tone: group.place <= 3 ? "navy" : "plain"};
  if (group.kolo == null) return {text: "U igri", tone: "navy"};
  const name = stage.kolos[group.kolo - 1]?.name ?? `Kolo ${group.kolo}`;
  return group.kolo >= stage.kolo_count ? {text: `Odigrali ${name.toLowerCase()}`, tone: "plain"} : {text: `Ispali u ${name}`, tone: "red"};
}

// A Playoff's standings as Poredak shows them (PO7): its groups under a title, each row with its place (shared within a
// round once the final is played; none while it is played), the team and its last match ("Finale 3:1", "1/4 finala")
export type KnockoutRow = {teamId: number; name: string; place: number | null; note: string};
export type KnockoutGroup = {title: string; rows: KnockoutRow[]};

export function knockoutGroups(stage: Knockout, kolos: PlayoffKolo[], names: ReadonlyMap<number, string>): KnockoutGroup[] {
  if (stage.places?.some((g) => g.kind != null)) return repechageGroups(stage, names);
  const groups: KnockoutGroup[] = [];
  const last = stage.kolo_count;
  const noteOf = (teamId: number) => {
    const m = lastMatch(stage as TournamentStage, kolos, teamId);
    if (!m) return "";
    const score = m.over && m.kolo >= last - 1 ? ` ${m.wins}:${m.losses}` : "";
    return `${m.name}${score}`;
  };
  for (const g of stage.places ?? []) {
    const title =
      g.kolo == null
        ? "U igri"
        : g.kolo >= last
          ? stage.kolos[last - 1]?.third_best_of != null
            ? "Finale i za 3. mjesto"
            : "Finale"
          : `${g.place != null ? "Poraženi" : "Ispali"} u ${stage.kolos[g.kolo - 1]?.name ?? `Kolu ${g.kolo}`}`;
    const rows = g.team_ids.map((id): KnockoutRow => ({teamId: id, name: names.get(id) ?? "", place: g.place, note: noteOf(id)}));
    const same = groups[groups.length - 1];
    if (same && same.title === title) same.rows.push(...rows);
    else groups.push({title, rows});
  }
  return groups;
}

// A free pass in a playoff round (PO5): the round it was in, and whom the team meets next: the winner of the table
// beside it in the bracket (that table's teams), or that team once it won. null for a table that isn't a free pass.
type ByeKolo = {
  number: number;
  tables: {team1_id: number; team2_id: number; team1_wins: number; team2_wins: number; open: boolean; table_number: number | null; team1: {team_name: string}; team2: {team_name: string}; playoff?: {slot: number} | null}[];
};

export function playoffByeCard(
  stage: Pick<TournamentStage, "kolos">,
  kolos: ByeKolo[],
  teamId: number,
  kolo: number,
  isBye: (id: number) => boolean,
): {round: string; title: string; line: string; big: string} | null {
  const k = kolos.find((x) => x.number === kolo);
  const mine = k?.tables.find((x) => x.team1_id === teamId || x.team2_id === teamId);
  const slot = mine?.playoff?.slot;
  if (!k || !mine || slot == null || !(isBye(mine.team1_id) || isBye(mine.team2_id))) return null;
  const round = stage.kolos[kolo - 1]?.name ?? `Kolo ${kolo}`;
  const next = stage.kolos[kolo]?.name ?? null;
  const beside = k.tables.find((x) => x.playoff?.slot === (slot % 2 === 1 ? slot + 1 : slot - 1));
  let against = "";
  if (beside) {
    const won = beside.open ? null : beside.team1_wins > beside.team2_wins ? beside.team1 : beside.team2;
    if (isBye(beside.team1_id) || isBye(beside.team2_id)) against = `, protiv ekipe ${isBye(beside.team1_id) ? beside.team2.team_name : beside.team1.team_name}`;
    else if (won) against = `, protiv ekipe ${won.team_name}`;
    else against = `, protiv pobjednika stola ${beside.table_number ?? "?"} (${beside.team1.team_name} – ${beside.team2.team_name})`;
  }
  return {
    round,
    title: `Slobodan prolaz u ${round}`,
    line: next ? `Ždrijeb vam je dao prolaz bez igre. Igrate ${next} kad završe svi stolovi ${round}${against}.` : "Ždrijeb vam je dao prolaz bez igre.",
    big: next ? `Čekate ${next}` : "Slobodan prolaz",
  };
}

// A playoff match in words after "Predajete", "Predali ste": "meč 1/4 finala", "finale", "meč za 3. mjesto"
export const matchWords = (name: string) => (name === "Finale" ? "finale" : name.startsWith("Za ") ? `meč za ${name.slice(3)}` : `meč ${name}`);

// Odlazimo at a playoff table (PO6, DECISIONS 179): the match is given up. name: the table's ("1/4 finala", "Finale",
// "Za 3. mjesto"), null when not known; opponent: the other team's name
export function forfeitSheet(name: string | null, opponent: string, next: string | null): {label: string; title: string; text: string} {
  const base = {label: "Odlazimo", title: "Odlazite?"};
  if (name === "Finale") return {...base, text: `Predajete finale ekipi ${opponent}. ${opponent} su pobjednici turnira, a vi ostajete drugi.`};
  if (name === THIRD_PLACE) return {...base, text: `Predajete meč za 3. mjesto ekipi ${opponent}. ${opponent} su treći, a vi četvrti.`};
  const meč = name ? `meč ${name}` : "meč";
  const goes = next ? `${opponent} idu u ${next === "Finale" ? "finale" : next}` : `${opponent} idu dalje`;
  return {...base, text: `Predajete ${meč} ekipi ${opponent}. ${goes}, a vi završavate turnir${name ? ` iza ostalih poraženih u ${name}` : ""}. Odigrane partije ostaju.`};
}

// Odlazimo between a playoff's rounds: the team doesn't come to its next match, the other team goes on alone
export const LEAVE_BETWEEN_PLAYOFF = {label: "Odlazimo", title: "Odlazite?", text: "Ne ulazite u iduću rundu: vaš protivnik u njoj prolazi bez igre. Odigrani mečevi ostaju."};

// Odlazimo at the player's table where only the tournament's card is known (Turniri): a playoff table gives the match up
// (forfeitSheet; its name unless it may be the final or the match for 3rd place), any other leaves after it. null: not
// a playoff table
export function cardForfeit(t: StageTournament, roundNumber: number | null, opponent: string): {label: string; title: string; text: string} | null {
  if (roundNumber == null) return null;
  const k = koloStage(t, roundNumber);
  if (k.kind !== "playoff") return null;
  const unsure = k.last && t.third_place_best_of != null;
  const next = koloStage(t, roundNumber + 1);
  return forfeitSheet(unsure ? null : k.name, opponent, next.kind === "playoff" ? next.name : null);
}

// ---------- Playoff s repasažom (DECISIONS 192; canvas Format turnira PR2–PR8) ----------

// Kola's line on top with a repasaž (PR2)
export const KNOCKOUT_REPECHAGE_KOLA_TEXT =
  "Prvo kolo je ždrijeb u kostur od ekipa koje dođu, najmanje 4. Jedno kolo je runda glavnog kostura i runda Repasaža zajedno, s jednim brojem partija: obriši ili objavi kolo i diraš obje. Svako kolo je skica pa Objavi, da stigneš naplatiti repasaž; kolo samo od slobodnih prolaza objavi se samo.";

// "Repasaža 3", "Finala repasaža": a round of Repasaž after "pobjednika"
const genitive = (name: string) => name.replace(/^Repasaž /, "Repasaža ").replace(/^Finale repasaža$/, "Finala repasaža");

const tablesWords = (tables: number, byes: number) => [count(tables - byes, NOUN.stol), byes > 0 ? count(byes, NOUN.prolaz) : null].filter(Boolean).join(" · ");

// A Kolo of Playoff s repasažom under its name in Kola (PR2; the name says both rounds): the main round's tables, then
// Repasaž's, "glavni kostur čeka" or "Repasaža još nema" for the one it doesn't have, then the games: "4 stola · 3
// stola u Repasažu · do 2 pobjede"; without tables only the games
function repechageKoloLine(k: TournamentStageKolo, withTables: boolean): string {
  const games = gamesLabel(k.best_of ?? 1);
  if (!withTables) return games;
  if (k.grand) return `${count(1, NOUN.stol)} · ${games}`;
  const main = k.main_name ? tablesWords(k.tables ?? 0, k.byes) : "glavni kostur čeka";
  const repasaz = k.repasaz ? `${tablesWords(k.repasaz.tables, k.repasaz.byes)}${k.main_name ? " u Repasažu" : ""}` : "Repasaža još nema";
  return `${main} · ${repasaz} · ${games}`;
}

// Prijave's line under a team's name (PR5): its place once the final standings are settled, else "Glavni kostur",
// "Ispali u 1/2 finala · plaća do objave Kola 5", "Ispali u 1/8 finala · bez repasaža", "Repasaž od Kola 3",
// "Ispali u Repasažu 2", "Otišli"
function repechageTeamLine(stage: Pick<TournamentStage, "places"> & Partial<Pick<TournamentStage, "teams">>, teamId: number): {text: string; tone: "plain" | "red" | "navy"} | null {
  const group = stage.places?.find((g) => g.team_ids.includes(teamId));
  if (group?.place != null) return {text: `${group.place}. mjesto`, tone: group.place <= 3 ? "navy" : "plain"};
  const x = stage.teams?.find((t) => t.team_id === teamId);
  if (!x || x.stage == null) return null;
  if (x.stage === "glavna") return {text: "Glavni kostur", tone: "plain"};
  if (x.stage === "repasaz") return {text: `Repasaž od Kola ${x.from}`, tone: "navy"};
  if (x.stage === "gone") return {text: x.round ? `Otišli · ispali ${inKolo(x.round)}` : "Otišli", tone: "plain"};
  const inRepasaz = /epasaž/.test(x.round ?? "");
  const where = inKolo(x.round ?? "");
  if (x.repechage === "open" && x.from != null) return {text: `Ispali ${where} · plaća do objave Kola ${x.from}`, tone: "red"};
  return {text: inRepasaz ? `Ispali ${where}` : `Ispali ${where} · bez repasaža`, tone: "red"};
}

// The Repasaž switch of a Playoff s repasažom (PR5): its title says until when it can be switched on
function knockoutToggle(x: TournamentStageTeam | undefined): {on: boolean; enabled: boolean; locked: boolean; title: string} {
  if (x?.repechage === "locked") return {on: true, enabled: false, locked: true, title: `Repasaž je zaključan: ekipa igra u Repasažu od Kola ${x.from}.`};
  if (x?.repechage === "open") {
    const on = x.stage === "repasaz";
    return on
      ? {on, enabled: true, locked: false, title: `Ekipa igra u Repasažu od Kola ${x.from}. Isključi dok to kolo nije objavljeno.`}
      : {on, enabled: true, locked: false, title: `Uključi kad ekipa plati repasaž, do objave Kola ${x.from}.`};
  }
  const title =
    x?.stage === "gone"
      ? "Ekipa je otišla s turnira."
      : x?.stage === "dropped"
        ? "Ova ekipa više ne može kupiti repasaž."
        : "Repasaž se uključuje kad ekipa izgubi u glavnom kosturu.";
  return {on: false, enabled: false, locked: false, title};
}

// Prijave's note while teams may pay (PR5): "Kolo 5 (Repasaž 4) čeka objavu: uključi Repasaž ekipama koje su
// platile, 10 € po ekipi. Tko nije platio do objave, ispao je." for the soonest deadline; null when nobody can pay
export function repechageBanner(stage: Pick<TournamentStage, "kolos" | "teams"> & Partial<Pick<TournamentStage, "knockout">>): string | null {
  const r = stage.knockout?.repechage;
  if (!r?.on) return null;
  const deadlines = stage.teams.filter((x) => x.stage === "dropped" && x.repechage === "open" && x.from != null).map((x) => x.from!);
  if (deadlines.length === 0) return null;
  const kolo = Math.min(...deadlines);
  const k = stage.kolos[kolo - 1];
  const what = k?.grand === "rematch" ? k.name : k?.repasaz?.name ?? k?.name;
  const fee = r.fee > 0 ? `, ${r.fee} € po ekipi` : "";
  return `Kolo ${kolo}${what ? ` (${what})` : ""} čeka objavu: uključi Repasaž ekipama koje su platile${fee}. Tko nije platio do objave, ispao je.`;
}

// The team has nothing left to play: out without a repasaž (or the deadline gone), out of Repasaž, gone, or the final
// standings settled; a team out of the main bracket whose switch is still open hasn't (it may pay)
function repechageTeamDone(stage: Pick<TournamentStage, "teams"> & Partial<Pick<TournamentStage, "final_places">>, teamId: number): boolean {
  if (stage.final_places) return true;
  const x = stage.teams.find((t) => t.team_id === teamId);
  if (!x || x.stage == null) return false;
  if (x.stage === "glavna" || x.stage === "repasaz") return false;
  return !(x.stage === "dropped" && x.repechage === "open");
}

type OfferKolo = {number: number; tables: {team1_id: number; team2_id: number; team1_wins: number; team2_wins: number; open: boolean; team1?: {team_name: string}; team2?: {team_name: string}; playoff?: {name: string; best_of: number} | null}[]};

// The card of a team that may buy a repasaž (PR6) or Ekstra život (PR7), from its round in Repasaž and the price; null
// for any other team. kolos: the Kolos with their tables (Veliko finale's score and the opponent's name).
export function repechageOfferCard(
  stage: Pick<TournamentStage, "kolos" | "teams"> & Partial<Pick<TournamentStage, "knockout">>,
  kolos: OfferKolo[],
  teamId: number,
): {label: string; chip: string; title: string; line: string; note: string; big: string} | null {
  const r = stage.knockout?.repechage;
  const x = stage.teams.find((t) => t.team_id === teamId);
  if (!r?.on || x?.stage !== "dropped" || x.repechage !== "open" || x.from == null || !x.round) return null;
  const fee = r.fee > 0 ? `${r.fee} €` : "besplatan";
  const k = stage.kolos[x.from - 1];
  if (k?.grand === "rematch") {
    const grand = kolos.find((g) => g.number === x.from! - 1)?.tables.find((t) => t.team1_id === teamId || t.team2_id === teamId);
    const mine = grand && (grand.team1_id === teamId ? [grand.team1_wins, grand.team2_wins] : [grand.team2_wins, grand.team1_wins]);
    const other = grand && (grand.team1_id === teamId ? grand.team2?.team_name : grand.team1?.team_name);
    return {
      label: "Ekstra život",
      chip: "VELIKO FINALE",
      title: `Izgubili ste veliko finale${mine ? ` ${mine[0]}:${mine[1]}` : ""}`,
      line: `Kao pobjednik glavnog kostura imate ekstra život: repasaž ${fee}.`,
      note: `Platite organizatoru i igrate revanš${other ? ` protiv ekipe ${other}` : ""}, ${gamesLabel(k.best_of ?? 1)}. Pobjednik revanša je prvi. Bez revanša ste drugi.`,
      big: "Kupite revanš?",
    };
  }
  const round = k?.repasaz?.name ?? "Repasaž";
  const before = stage.kolos[x.from - 2]?.repasaz?.name;
  const against = before ? ` protiv pobjednika ${genitive(before)}` : "";
  return {
    label: "Repasaž",
    chip: `REPASAŽ ${x.round.toUpperCase()}`,
    title: `Ispali ste ${inKolo(x.round)}`,
    line: `Repasaž ${r.fee > 0 ? `${r.fee} € po ekipi` : "je besplatan"}, do objave Kola ${x.from}.`,
    note: `Platite organizatoru i igrate ${round}${against}. Pobjednik Repasaža igra veliko finale. Bez repasaža turnir za vas završava.`,
    big: "Kupite repasaž?",
  };
}

// Playoff s repasažom's final standings (PR8, PR8b): a title per group (Veliko finale, Revanš, Finale glavnog, a round
// of Repasaž, Bez repasaža, the last one over all its groups), each row with its place and the round
function repechageGroups(stage: Pick<TournamentStage, "places">, names: ReadonlyMap<number, string>): KnockoutGroup[] {
  const groups: KnockoutGroup[] = [];
  for (const g of stage.places ?? []) {
    const title = g.name ?? "";
    const rows = g.team_ids.map((id): KnockoutRow => ({teamId: id, name: names.get(id) ?? "", place: g.place, note: g.note ?? g.name ?? ""}));
    const same = groups[groups.length - 1];
    if (same && same.title === title) same.rows.push(...rows);
    else groups.push({title, rows});
  }
  return groups;
}

// A Kolo's tables for the players in sections by bracket (PR4): the main round, then the round of Repasaž, each with
// its games ("1/2 finala · do 2 pobjede", "Repasaž 2 · do 2 pobjede"); one section for any other Kolo (title its
// name). repechage: the section's tables are Repasaž's (null: all of them).
export function koloSections(stage: Pick<TournamentStage, "kolos"> | null | undefined, kolo: number): {title: string; repechage: boolean | null}[] {
  const k = stage?.kolos[kolo - 1];
  if (!k || k.repasaz === undefined || k.grand || !k.repasaz || !k.main_name) return [{title: k?.name ?? `Kolo ${kolo}`, repechage: null}];
  const games = gamesLabel(k.best_of ?? 1);
  return [
    {title: `${k.main_name} · ${games}`, repechage: false},
    {title: `${k.repasaz.name} · ${games}`, repechage: true},
  ];
}

type FinishedTournament = {format: TournamentFormat; phase: string; me: {team_id: number; status: string} | null};

// A finished Playoff the viewer's team played: its page reads the results, for Revanš's card (finishedOfferCard)
export const mayOfferAfterEnd = (t: FinishedTournament) => t.format === "PLAYOFF" && t.phase === "finished" && t.me?.status === "REGISTERED";

// The finished tournament's page (Tvoja ekipa above its start screen): a Playoff s repasažom is over after Veliko
// finale, so the main winner who lost it and may still buy Revanš (PR7) sees its card there; null for anyone else
export function finishedOfferCard(t: FinishedTournament, results: Pick<TournamentResults, "stage" | "kolos" | "my_team_id"> | null | undefined): ReturnType<typeof repechageOfferCard> {
  if (!mayOfferAfterEnd(t) || !t.me || !results?.stage) return null;
  return repechageOfferCard(results.stage, results.kolos, results.my_team_id ?? t.me.team_id);
}
