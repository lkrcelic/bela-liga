// Playoff, the format without the Swiss (DECISIONS 178, 179, 181): three tournaments of 6 teams, each a bracket of 8
// drawn by the app (makeKoloDraft: the free passes go to random teams, but always to the bracket's places 1 and 4,
// beside the 1/4 finala's tables 2 and 3). Made through the services, since Složi kolo's route still refuses a Playoff
// until package 5 of FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md. Today's teams are few after the other tournaments of
// today, so only the one being played is today's:
// - "Playoff u tijeku", today at the live night: the 1/4 finala published, 1 game a match: place 2's table being
//   played (a game under way), place 3's over, so the free pass of place 1 waits for the winner of table 2 and the one
//   of place 4 knows its opponent (PO5); the 1/2 finala isn't made yet.
// - "Playoff · ždrijeb", tomorrow: Kolo 1 drawn from the teams signed up, waiting as a draft (the organizer's PO2; before
//   the tournament's day Objavi kolo waits, DECISIONS 175).
// - "Playoff završen", three days ago: every round played, 1 game a match, with the match for 3rd place: the 1/4
//   finala's two losers share 5th (PO7).
import type {Team} from "@prisma/client";
import {BYE_TEAM_ID} from "@/app/_lib/bye";
import {adminSetArrival, closeArrival} from "@/app/_lib/service/tournament/day";
import {makeKoloDraft, publishKolo} from "@/app/_lib/service/tournament/kola";
import {createTournament} from "@/app/_lib/service/tournament/tournaments";
import {type Ctx} from "../context";
import {playLiveTable} from "../live";
import {edgeOf, strengths} from "../play";
import type {People} from "./people";
import {enter, tournamentRequest, type TeamPool} from "./tournaments";
import {atPitanik} from "./places";

export const KNOCKOUT_DRAW = "Playoff · ždrijeb";
export const KNOCKOUT_LIVE = "Playoff u tijeku";
export const KNOCKOUT_DONE = "Playoff završen";

// date: the tournament's day; here: the teams came and the start time's switch ran (a tournament of today or before)
type Night = {night: string; gatheredAt: string; startedAt: string};
type Day = {date: string; gatheredAt: string; startedAt: string; here: boolean};

// Each team's first active player opens Početna without the birth-date or "Pušiš li?" sheet (as tournamentStages.ts)
async function onboardFirst(ctx: Ctx, people: People, teams: Team[]) {
  const first = teams.map((t) => (people.activeRosters.get(t.team_id) ?? [])[0]).filter((id) => id != null);
  await ctx.prisma.player.updateMany({where: {id: {in: first}, birth_date: null}, data: {birth_date: new Date("1986-05-14")}});
  await ctx.prisma.player.updateMany({where: {id: {in: first}, smoker_answered: false}, data: {smoker_answered: true, smoker: false}});
}

// A Playoff of these teams, every one here and the start time's switch run: the bracket is drawn from all six
async function knockoutOf(ctx: Ctx, people: People, pool: TeamPool, teams: Team[], name: string, n: Day, games: number[]) {
  const id = await createTournament(
    await atPitanik(ctx, tournamentRequest({
      name,
      date: n.date,
      gathering_time: n.gatheredAt,
      start_time: n.startedAt,
      max_teams: 8,
      rounds: 0,
      matches_per_round: 1,
      auto_publish: false,
      format: "PLAYOFF",
      playoff_size: null,
      repechage: false,
      repechage_fee: 0,
      playoff_best_of: games,
      third_place_best_of: 1,
    })),
    people.admin.id,
  );
  await enter(ctx, pool, id, teams);
  await onboardFirst(ctx, people, teams);
  if (n.here) {
    for (const team of teams) await adminSetArrival(id, team.team_id, true);
    await ctx.prisma.$transaction((tx) => closeArrival(tx, id, ctx.now));
  }
  const draw = await makeKoloDraft(id);
  if (draw.tables !== 4) throw new Error(`${name}: 6 teams should be drawn into 4 places of a bracket of 8, got ${draw.tables}`);
  return id;
}

// n: today's live night; tomorrow and past: the days of the draw and of the tournament played to the end
export async function seedKnockoutTournaments(ctx: Ctx, people: People, pool: TeamPool, picks: {draw: Team[]; live: Team[]; done: Team[]}, n: Night, days: {tomorrow: string; past: string}) {
  const {prisma} = ctx;
  const tablesOf = (id: number, kolo: number) =>
    prisma.round.findMany({where: {tournamentRounds: {some: {tournament_id: id}}, round_number: kolo}, orderBy: [{bracket_slot: "asc"}, {id: "asc"}]});
  const publish = async (id: number, kolo: number, minutesAgo: number) => {
    if ((await tablesOf(id, kolo)).length === 0) await makeKoloDraft(id);
    await publishKolo(id, kolo);
    await prisma.round.updateMany({where: {tournamentRounds: {some: {tournament_id: id}}, round_number: kolo}, data: {published_at: new Date(ctx.now.getTime() - minutesAgo * 60_000)}});
  };
  const playerOf = (rngName: string, teams: Team[]) => {
    const rng = ctx.rng.fork(rngName);
    const strength = strengths(rng, teams.map((t) => t.team_id));
    return (r: {id: number; team1_id: number; team2_id: number; matches_per_round: number}, plan: {finished: number; handsInOpenMatch?: number}) =>
      playLiveTable(
        ctx,
        rng,
        {roundId: r.id, team1: r.team1_id, team2: r.team2_id, matchesPerRound: r.matches_per_round, declarations: true, edge: edgeOf(strength, r.team1_id, r.team2_id)},
        people.activeRosters,
        plan,
      );
  };
  const isPass = (r: {team1_id: number; team2_id: number}) => r.team1_id === BYE_TEAM_ID || r.team2_id === BYE_TEAM_ID;

  // --- the draw waiting as a draft
  const draw = await knockoutOf(ctx, people, pool, picks.draw, KNOCKOUT_DRAW, {date: days.tomorrow, gatheredAt: "17:30", startedAt: "18:00", here: false}, [1, 1, 1, 3, 3]);
  ctx.catalog.tournaments.knockoutDraw = {id: draw, name: KNOCKOUT_DRAW, state: "Playoff sutra, 6 ekipa: Kolo 1 izvučeno u kostur 8 (2 slobodna prolaza), čeka kao skica"};

  // --- the 1/4 finala being played
  const live = await knockoutOf(ctx, people, pool, picks.live, KNOCKOUT_LIVE, {date: n.night, gatheredAt: n.gatheredAt, startedAt: n.startedAt, here: true}, [1, 1, 1, 3, 3]);
  await publish(live, 1, 20);
  const quarter = await tablesOf(live, 1);
  if (quarter.map((r) => [r.bracket_slot, isPass(r)]).join() !== "1,true,2,false,3,false,4,true") throw new Error(`${KNOCKOUT_LIVE}: free passes at places 1 and 4`);
  const playLive = playerOf("knockout-live", picks.live);
  await playLive(quarter[1], {finished: 0, handsInOpenMatch: 3});
  const closed = await playLive(quarter[2], {finished: 1});
  if (!closed.closed) throw new Error(`${KNOCKOUT_LIVE}: table 3 of the 1/4 finala should be over`);
  if ((await tablesOf(live, 2)).length > 0) throw new Error(`${KNOCKOUT_LIVE}: the 1/2 finala waits for table 2`);
  ctx.catalog.tournaments.knockoutLive = {id: live, name: KNOCKOUT_LIVE, state: "Playoff, 6 ekipa, kostur 8: 1/4 finala objavljeno, mjesto 2 uživo, mjesto 3 gotovo, mjesta 1 i 4 slobodni prolazi"};

  // --- played to the end
  const done = await knockoutOf(ctx, people, pool, picks.done, KNOCKOUT_DONE, {date: days.past, gatheredAt: "17:30", startedAt: "18:00", here: true}, [1, 1, 1, 1, 1]);
  const playDone = playerOf("knockout-done", picks.done);
  for (const [kolo, ago] of [[1, 90], [2, 50], [3, 20]] as const) {
    await publish(done, kolo, ago);
    for (const r of await tablesOf(done, kolo)) if (r.open && !isPass(r)) await playDone(r, {finished: 1});
  }
  const t = await prisma.tournament.findUniqueOrThrow({where: {tournament_id: done}, select: {playoff_size: true}});
  if (t.playoff_size !== 8 || (await prisma.round.count({where: {tournamentRounds: {some: {tournament_id: done}}, open: true}})) > 0) throw new Error(`${KNOCKOUT_DONE}: every table should be over`);
  ctx.catalog.tournaments.knockoutDone = {id: done, name: KNOCKOUT_DONE, state: "Playoff prije 3 dana, 6 ekipa, kostur 8, s mečem za 3. mjesto: završen; poraženi u 1/4 finala dijele 5. mjesto"};
}
