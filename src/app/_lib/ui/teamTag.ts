// The one tag beside a team's name on the admin's lists of teams, in a league and at a tournament (DECISIONS 145):
// its ban ("Zabrana · 8. 1.", "Zabrana · trajno"), else Neaktivna for a team the league marked inactive. When both
// hold the ban is shown, since a banned team can't play at all. Framework free so it can be unit tested.

import {PlayBan, playBanChip, playBanText} from "@/app/_lib/bans";
import {leagueClock} from "@/app/_lib/dates";
import {isByeTeam} from "@/app/_lib/bye";
import type {LeagueArrivalView, TeamAway} from "@/app/_interfaces/leagueArrival";

export type TeamTag = {label: string; tone: "red" | "muted"; title: string};

export function teamTag(team: {ban?: PlayBan | null; inactive?: boolean}): TeamTag | null {
  if (team.ban) return {label: playBanChip(team.ban), tone: "red", title: `${playBanText(team.ban)} · ukida se na stranici ekipe`};
  if (team.inactive) return {label: "Neaktivna", tone: "muted", title: "Neaktivna u ligi: ne ulazi sama u nova kola"};
  return null;
}

export type TeamChipView = {label: string; tone: "green" | "muted" | "red"; title?: string};

// A team's arrival tonight, as Novo kolo's Dolazak shows it (DECISIONS 146): here ("Tu · 19:42"), not confirmed, or
// gone ("Otišla · 22:10"). title: who did it, for a hover.
export type ArrivalState = "here" | "none" | "left";
export type ArrivalStatusView = {state: ArrivalState; label: string; title?: string};

export function arrivalStatus(a: LeagueArrivalView | undefined): ArrivalStatusView {
  if (a?.here) return {state: "here", label: `Tu · ${leagueClock(new Date(a.arrived_at))}`, title: a.by_admin ? "Označio organizator" : `Potvrdio ${a.by ?? "igrač"}`};
  if (a?.left_at) return {state: "left", label: `Otišla · ${leagueClock(new Date(a.left_at))}`, title: a.left_by_admin ? "Označio organizator" : "Ekipa je stisnula Odlazimo"};
  return {state: "none", label: "Nije potvrdila"};
}

// The one button beside it, the only thing that changes it: Potvrdi dolazak → Otišli (→ Vrati ekipu, if it was a
// mistake). here: what the button makes the team.
export type ArrivalActionView = {label: string; title: string; here: boolean};

export function arrivalAction(state: ArrivalState): ArrivalActionView {
  if (state === "here") return {label: "Otišli", title: "Ekipa je otišla: ne igra sljedeća kola", here: false};
  if (state === "left") return {label: "Vrati ekipu", title: "Vrati ekipu među one koji su tu", here: true};
  return {label: "Potvrdi dolazak", title: "Označi da je ekipa došla", here: true};
}

// Skica · Uredi par (issue 160): under the name of a team that isn't here tonight, why, in Dolazak's words ("Nije potvrdila",
// "Otišla · 22:10"), and the note when it is picked, since Objavi waits while it sits at an approved Kolo (DECISIONS 121)
export function awayTag(a: TeamAway): string {
  if (a.why === "off") return "Nije na popisu večeri";
  if (a.why === "left" && a.left_at) return `Otišla · ${leagueClock(new Date(a.left_at))}`;
  return "Nije potvrdila";
}

export function awayPickNote(name: string, a: TeamAway): string {
  const why = a.why === "off" ? "nije na popisu večeri" : a.why === "left" && a.left_at ? `je otišla u ${leagueClock(new Date(a.left_at))}` : "nije potvrdila dolazak";
  return `${name} ${why}: dok je za stolom, kolo se ne može objaviti.`;
}

// Uredi par's list (issue 160): Slobodna runda first, then the teams that are here, then those that aren't, each by name
export function pairOrder<T extends {id: number; name: string}>(options: T[], away: readonly TeamAway[]): T[] {
  const out = new Set(away.map((a) => a.id));
  return [...options].sort((x, y) => Number(isByeTeam(y.id)) - Number(isByeTeam(x.id)) || Number(out.has(x.id)) - Number(out.has(y.id)) || x.name.localeCompare(y.name, "hr"));
}

// The line under a team's name in Uredi par's list: its other table ("stol 3") and why it isn't here, both when both
// hold; undefined when neither does
export function pairSub(otherTable: number | null, away: TeamAway | null): string | undefined {
  const parts = [otherTable != null ? `stol ${otherTable}` : null, away ? awayTag(away) : null].filter(Boolean);
  return parts.length ? parts.join(" · ") : undefined;
}

// The picked teams that get the note that they aren't here: picked now (not the table's own, already seated), not
// banned (a ban has its own error), and away tonight; each once
export function awayPicks(picks: readonly (number | "")[], own: readonly number[], banned: (id: number) => boolean, away: readonly TeamAway[]): TeamAway[] {
  const ids = Array.from(new Set(picks)).filter((id): id is number => id !== "" && !own.includes(id) && !banned(id));
  return ids.map((id) => away.find((a) => a.id === id)).filter((a): a is TeamAway => a != null);
}
