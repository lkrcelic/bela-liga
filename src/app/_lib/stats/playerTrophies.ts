// A player's trophies through their teams (STATISTIKA_PLAN.md package 5, O5, O7): a team's top three place in a
// finished league or tournament counts for a player who played at least one Kolo of it for that team. A Kolo's lineup
// says who played (RoundPlayer); a Kolo without one was played by the team's roster of today, which is right because
// freezeRosterLineups writes the roster into every Kolo without a lineup before the roster changes (O5) — since
// 12.10.2026. A roster change before then left no trace, so a player counts only from when they joined (the user,
// 20.12.): the team keeps no joining date, so the closest there is, the day their account was made. Pure.
import type {CompetitionKind} from "@/app/_interfaces/teamPage";
import {plural} from "@/app/_lib/ui/text";
import {leagueNightString} from "@/app/_lib/dates";

export type Medals = {gold: number; silver: number; bronze: number};
export type PlayerTrophies = {leagues: Medals; tournaments: Medals};

// a top three place of a team in a finished competition
export type PlacedPodium = {kind: CompetitionKind; competition_id: number; team_id: number; place: 1 | 2 | 3};
// a Kolo the team played in a competition (YYYY-MM-DD), with its lineup for that team (empty: none saved)
export type PlayedKolo = {kind: CompetitionKind; competition_id: number; team_id: number; date: string; lineup: number[]};

const none = (): Medals => ({gold: 0, silver: 0, bronze: 0});

// joinedFrom: the first night the player can have played (joinedNight, YYYY-MM-DD); null: no bound. A Kolo with no
// date (the oldest ones) counts by the roster, as before the rule.
export function playerTrophies(playerId: number, podiums: PlacedPodium[], kolos: PlayedKolo[], rosters: Map<number, number[]>, joinedFrom: string | null = null): PlayerTrophies {
  const out: PlayerTrophies = {leagues: none(), tournaments: none()};
  const played = (p: PlacedPodium) =>
    kolos.some(
      (k) =>
        k.kind === p.kind &&
        k.competition_id === p.competition_id &&
        k.team_id === p.team_id &&
        (k.lineup.length > 0 ? k.lineup.includes(playerId) : (rosters.get(p.team_id) ?? []).includes(playerId) && (joinedFrom == null || k.date === "" || k.date >= joinedFrom))
    );
  for (const p of podiums) {
    if (!played(p)) continue;
    const m = p.kind === "league" ? out.leagues : out.tournaments;
    if (p.place === 1) m.gold++;
    else if (p.place === 2) m.silver++;
    else m.bronze++;
  }
  return out;
}

// the first night a player can have played: the night their account was made in (an account made at 01:00 belongs to
// the night before, which lasts until 08:00)
export const joinedNight = (accountMade: Date): string => leagueNightString(accountMade);

// whether the player has any trophy
export const hasTrophies = (t: PlayerTrophies) => [t.leagues, t.tournaments].some((m) => m.gold + m.silver + m.bronze > 0);

// what a row reads to a screen reader: "Lige: 2 zlata, 1 srebro, 0 bronci"
export function medalsLabel(title: string, m: Medals): string {
  const one = (n: number, forms: [string, string, string]) => `${n} ${plural(n, ...forms)}`;
  return `${title}: ${one(m.gold, ["zlato", "zlata", "zlata"])}, ${one(m.silver, ["srebro", "srebra", "srebara"])}, ${one(m.bronze, ["bronca", "bronce", "bronci"])}`;
}
