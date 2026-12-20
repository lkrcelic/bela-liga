import assert from "node:assert/strict";
import {after, before, describe, test} from "node:test";
import {prisma} from "@/app/_lib/prisma";
import {leagueDateString} from "@/app/_lib/dates";
import {BYE_TEAM_ID, isByeTeam} from "@/app/_lib/bye";
import {cancelTournament, createTournament, getAdminTournament, getTournamentDetail, getTournamentResults, updateTournament} from "@/app/_lib/service/tournament/tournaments";
import {addKolo, afterTableClosed, BRACKET_ROUNDS_FIXED, deleteKolo, ensureNextKoloDraft, makeKoloDraft, publishKolo, StaleDraftError} from "@/app/_lib/service/tournament/kola";
import {adminAddTeam} from "@/app/_lib/service/tournament/entries";
import {adminSetActive, adminSetArrival, arrivalAction, STAGED_PLAYOFF_STARTED} from "@/app/_lib/service/tournament/day";
import {answerAttendance, restoreTable, setTableOutcome} from "@/app/_lib/service/tournament/attendance";
import {unlockTable} from "@/app/_lib/service/admin/unlock";
import {loadSnapshot} from "@/app/_lib/service/tournament/load";
import {stageTournamentOf} from "@/app/_lib/service/tournament/stages";
import {refuseUnplayable} from "@/app/_lib/service/tournament/routes";
import {createOngoingMatch} from "@/app/_lib/service/ongoingMatch/create";
import {PLAYOFF_NEXT_PUBLISHED, updateHand} from "@/app/_lib/service/admin/hands";
import {finishOngoingMatch} from "@/app/_lib/service/match/finishOngoingMatch";
import {notPlayableError, PLAYOFF_MIN_TEAMS_ERROR} from "@/app/_lib/tournamentFormat";
import {playoffPlaces, playoffWinnerOf} from "@/app/_lib/tournamentStages";
import {absentOf} from "@/app/_lib/tournamentStageView";
import {TournamentRequest} from "@/app/_interfaces/tournament";

// Playoff played through the services against a real Postgres (DECISIONS 179, FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md
// §4). Every game is played with its hands. Two tournaments:
// - P: 6 teams (and a 7th waiting), with a match for 3rd place, the organizer publishing every Kolo: the draw into the
//   bracket and Novi ždrijeb, the free passes, Obriši kolo 1, a 1/2 finala given up by Odlazimo (Vrati stol and
//   Otključaj partiju bring it back with the game played), a team that goes home while it waits for the final, and
//   the final standings.
// - Q: 4 teams, no match for 3rd place, Automatska kola: a Nedolazak at a 1/2 finala, the final going out by itself and
//   won by the majority of its games, the standings with both semi-finals' losers apart.
// - S: 5 teams, the start time's switch run with Kolo 1 a draft: a team that comes then still comes in.
// - C: 8 teams: a 1/4 finala corrected after the 1/2 finala's draft is made (DECISIONS 205).
// - R: the form's Playoff (DECISIONS 181): saved without Broj kola and without a bracket size, its draft drawn again when
//   its games change before the start, saved while it is played, its draw gone with Otkaži.
// What the screens read (getAdminTournament, getTournamentResults) is checked along the way: the bracket planned
// before the draw, the free passes, Predaja, the shared places. The database's checks for both Playoff formats close it. Run with `npm run test:db` and DATABASE_URL on a throwaway
// database with the migrations applied (it adds its own tournaments, teams and players and removes them afterwards).
// Never point it at production.

const tag = `po${Date.now()}`;
const players: number[] = [];
const allTeams: number[] = [];
const tournaments: number[] = [];
let organizer = 0;

async function player(name: string, role: "PLAYER" | "ORGANIZER" = "PLAYER") {
  const p = await prisma.player.create({
    data: {first_name: tag, last_name: name, username: `${tag}${name}`.toLowerCase().slice(0, 20), password_hash: "x", email: `${tag}${name}@test.local`.toLowerCase(), player_role: role},
  });
  players.push(p.id);
  return p.id;
}

function request(over: Partial<TournamentRequest> = {}): TournamentRequest {
  return {
    name: `${tag} turnir`,
    date: leagueDateString(),
    gathering_time: null,
    start_time: null,
    location_id: null,
    rounds: 3,
    matches_per_round: 1,
    declarations: true,
    max_teams: 16,
    entry_fee: 20,
    rules_url: null,
    prizes: [],
    game_minutes: 35,
    auto_publish: false,
    open_signups: false,
    hide_entries: false,
    organizer_phone: "+385 91 000 0001",
    ...over,
  } as TournamentRequest;
}

// n teams of two players each, the first the strongest; teams[i]'s players are players[i]
type Ctx = {id: number; teams: number[]; players: number[][]};

// The form can't make a Playoff yet (its screens are package 3), so it is made as a Švicarac and turned into one:
// Broj kola 0, the 5 rows of games (Ranije runde, 1/8, 1/4, 1/2, Finale), the match for 3rd place or none
async function playoffOf(key: string, n: number, {maxTeams = 16, third = 1 as number | null, autoPublish = false} = {}): Promise<Ctx> {
  const id = await createTournament(request({max_teams: maxTeams}), organizer);
  tournaments.push(id);
  await prisma.tournament.update({
    where: {tournament_id: id},
    data: {format: "PLAYOFF", rounds: 0, playoff_best_of: [1, 1, 1, 3, 3], third_place_best_of: third, auto_publish: autoPublish},
  });
  const ctx: Ctx = {id, teams: [], players: []};
  for (let i = 0; i < n; i++) {
    const t = await prisma.team.create({data: {team_name: `${tag} ${key}${i + 1}`}});
    allTeams.push(t.team_id);
    ctx.teams.push(t.team_id);
    const two = [await player(`${key}${i}a`), await player(`${key}${i}b`)];
    ctx.players.push(two);
    for (const p of two) await prisma.teamPlayer.create({data: {team_id: t.team_id, player_id: p}});
    await adminAddTeam(id, t.team_id);
  }
  return ctx;
}

const viewer = (c: Ctx, teamId: number) => ({id: c.players[c.teams.indexOf(teamId)][0], player_role: "PLAYER"});
const adminRead = (c: Ctx) => getAdminTournament(c.id, {id: organizer, player_role: "ORGANIZER"});
const tablesOf = (c: Ctx, kolo: number) =>
  prisma.round.findMany({where: {tournamentRounds: {some: {tournament_id: c.id}}, round_number: kolo}, orderBy: [{bracket_slot: "asc"}, {id: "asc"}]});
const sizeOf = async (c: Ctx) => (await prisma.tournament.findUniqueOrThrow({where: {tournament_id: c.id}})).playoff_size;
const entry = (c: Ctx, teamId: number) => prisma.tournamentTeam.findUniqueOrThrow({where: {tournament_id_team_id: {tournament_id: c.id, team_id: teamId}}});
const gamesOf = (roundId: number) => prisma.match.findMany({where: {round_id: roundId}, orderBy: {id: "asc"}});
const scores = async (roundId: number) => (await gamesOf(roundId)).map((g) => [g.player_pair1_score, g.player_pair2_score]);
const real = (ids: number[]) => ids.filter((x) => !isByeTeam(x));
const sorted = (ids: number[]) => [...ids].sort((a, b) => a - b);
const teamsAt = (r: {team1_id: number; team2_id: number}) => real([r.team1_id, r.team2_id]);
const winnerOf = (r: {team1_id: number; team2_id: number; team1_wins: number; team2_wins: number}) => (r.team1_wins > r.team2_wins ? r.team1_id : r.team2_id);
const loserOf = (r: {team1_id: number; team2_id: number; team1_wins: number; team2_wins: number}) => (r.team1_wins > r.team2_wins ? r.team2_id : r.team1_id);

// One game at a table, two hands, finished as Završi meč does; the stronger team (earlier in c.teams) wins it, the
// weaker with upset
async function playGame(c: Ctx, roundId: number, {upset = false}: {upset?: boolean} = {}) {
  const round = await prisma.round.findUniqueOrThrow({where: {id: roundId}});
  const stronger = c.teams.indexOf(round.team1_id) < c.teams.indexOf(round.team2_id) ? 1 : 2;
  const winner = upset ? 3 - stronger : stronger;
  const hands = [
    [200, 200],
    [850, 200],
  ].map(([w, l]) => (winner === 1 ? [w, l] : [l, w]));
  const match = (await prisma.ongoingMatch.findFirst({where: {round_id: roundId}, orderBy: {id: "desc"}})) ?? (await createOngoingMatch({round_id: roundId}));
  for (const [a, b] of hands) {
    await prisma.ongoingBelaResult.create({
      data: {match_id: match.id, player_pair1_game_points: a, player_pair2_game_points: b, player_pair1_total_points: a, player_pair2_total_points: b, pass: true},
    });
  }
  await prisma.ongoingMatch.update({where: {id: match.id}, data: {player_pair1_score: hands[0][0] + hands[1][0], player_pair2_score: hands[0][1] + hands[1][1]}});
  const outcome = await finishOngoingMatch(match.id);
  if (outcome.roundFinished) await afterTableClosed(outcome.roundId);
  return outcome;
}

async function playTable(c: Ctx, roundId: number) {
  let open = (await prisma.round.findUniqueOrThrow({where: {id: roundId}})).open;
  while (open) open = !(await playGame(c, roundId)).roundFinished;
}

// The final standings read from the stored tables, as the screens will (playoffPlaces), each place with its teams
async function placesOf(c: Ctx) {
  const t = await prisma.tournament.findUniqueOrThrow({where: {tournament_id: c.id}});
  const rows = await prisma.round.findMany({where: {tournamentRounds: {some: {tournament_id: c.id}}, status: "PUBLISHED"}});
  const tables = rows.map((r) => ({
    kolo: r.round_number ?? 0,
    slot: r.bracket_slot ?? 1,
    team1: r.team1_id,
    team2: r.team2_id,
    winner: r.open ? null : playoffWinnerOf({slot: r.bracket_slot ?? 1, team1: r.team1_id, team2: r.team2_id, team1Wins: r.team1_wins, team2Wins: r.team2_wins, matches: r.matches_per_round}),
    absent: absentOf({attendance: r.attendance, open: r.open, team1Id: r.team1_id, team2Id: r.team2_id, team1Wins: r.team1_wins, team2Wins: r.team2_wins}),
  }));
  return playoffPlaces(stageTournamentOf(t), tables)?.map((g) => [g.place, sorted(g.teams)]) ?? null;
}

before(async () => {
  await prisma.team.upsert({where: {team_id: BYE_TEAM_ID}, update: {}, create: {team_id: BYE_TEAM_ID, team_name: `${tag} Bye`}});
  organizer = await player("org", "ORGANIZER");
});

after(async () => {
  const mine = {tournamentRounds: {some: {tournament_id: {in: tournaments}}}};
  await prisma.ongoingMatch.deleteMany({where: {round: mine}});
  await prisma.match.deleteMany({where: {round: mine}});
  await prisma.round.deleteMany({where: mine});
  await prisma.signupBan.deleteMany({where: {tournament_id: {in: tournaments}}});
  await prisma.tournament.deleteMany({where: {tournament_id: {in: tournaments}}});
  await prisma.teamPlayer.deleteMany({where: {team_id: {in: allTeams}}});
  await prisma.team.deleteMany({where: {team_id: {in: allTeams}}});
  await prisma.player.deleteMany({where: {id: {in: players}}});
  await prisma.$disconnect();
});

describe("P: 6 teams and one waiting, a match for 3rd place, the organizer publishes", () => {
  let c: Ctx;
  let waiting = 0;
  // the 1/2 finala: given up by Odlazimo (its stronger team and the team that leaves it), and the other one
  let s1Winner = 0;
  let leaver = 0;
  let s2Winner = 0;
  let s2Loser = 0;
  let quarterLosers: number[] = [];

  before(async () => {
    const all = await playoffOf("P", 7, {maxTeams: 6});
    waiting = all.teams[6];
    c = {id: all.id, teams: all.teams.slice(0, 6), players: all.players.slice(0, 6)};
    // the 7th is on the waiting list, here: it would come in for a team that goes home in a Švicarac
    assert.equal((await entry(c, waiting)).status, "WAITING");
    await adminSetArrival(c.id, waiting, true);
    // the players of the waiting team, for its own Tu smo
    c.players.push(all.players[6]);
    c.teams.push(waiting);
  });

  const playing = () => c.teams.filter((x) => x !== waiting);

  test("Kolo 1 is the draw: below 4 teams there is none; it writes the bracket's size, and Novi ždrijeb writes it again for the teams there are then", async () => {
    const [, , , d, e, f] = playing();
    for (const x of [d, e, f]) await adminSetActive(c.id, x, false);
    // the screens before the draw: Složi Kolo 1 says why not, no bracket below 4 teams (DECISIONS 181)
    const three = await adminRead(c);
    assert.deepEqual(three.next_kolo, {number: 1, ready: false, reason: PLAYOFF_MIN_TEAMS_ERROR});
    assert.deepEqual([three.kolo_count, three.results.stage?.knockout], [0, {size: null, teams: 3, drawn: false}]);
    await assert.rejects(makeKoloDraft(c.id), {message: PLAYOFF_MIN_TEAMS_ERROR});
    assert.equal(await sizeOf(c), null);
    assert.equal(await prisma.tournamentRound.count({where: {tournament_id: c.id}}), 0);

    await adminSetActive(c.id, d, true);
    // 4 teams: the bracket of 4 planned, its Kolos the 1/2 finala and the final round, Kolo 1 can be drawn
    const planned = await adminRead(c);
    assert.deepEqual(planned.next_kolo, {number: 1, ready: true, reason: null});
    assert.deepEqual([planned.kolo_count, planned.results.stage?.knockout], [2, {size: 4, teams: 4, drawn: false}]);
    assert.deepEqual(planned.results.stage?.kolos.map((k) => [k.name, k.tables, k.byes]), [
      ["1/2 finala", 2, 0],
      ["Finale", 2, 0],
    ]);
    assert.deepEqual(await makeKoloDraft(c.id), {number: 1, tables: 2, repeats: []});
    assert.equal(await sizeOf(c), 4);
    // the bracket of 4 starts with the 1/2 finala: 3 games (the form's 4th row), won by the majority
    const four = await tablesOf(c, 1);
    assert.deepEqual(four.map((r) => [r.status, r.bracket_slot, r.table_number, r.matches_per_round, r.majority]), [
      ["DRAFT", 1, 1, 3, true],
      ["DRAFT", 2, 2, 3, true],
    ]);

    // two more teams come: the draft is stale, and Novi ždrijeb makes a bracket of 8 with 2 free passes
    for (const x of [e, f]) await adminSetActive(c.id, x, true);
    await assert.rejects(publishKolo(c.id, 1), StaleDraftError);
    assert.deepEqual(await makeKoloDraft(c.id, {redo: true}), {number: 1, tables: 4, repeats: []});
    assert.equal(await sizeOf(c), 8);
    const eight = await tablesOf(c, 1);
    assert.deepEqual(sorted(eight.flatMap(teamsAt)), sorted(playing()));
    assert.ok(eight.every((r) => r.matches_per_round === 1 && r.status === "DRAFT"));
    // a free pass is won at once (1:0), and the two are in different halves: they never meet in the 1/2 finala
    const passes = eight.filter((r) => r.team2_id === BYE_TEAM_ID);
    assert.deepEqual(passes.map((r) => [r.team1_wins, r.team2_wins, r.open]), [
      [1, 0, false],
      [1, 0, false],
    ]);
    assert.deepEqual(passes.map((r) => (r.bracket_slot! <= 2 ? "top" : "bottom")).sort(), ["bottom", "top"]);
    // Novi ždrijeb draws again: two taps without it keep the draft
    assert.deepEqual(await makeKoloDraft(c.id), {number: 1, tables: 4, repeats: []});
    assert.deepEqual((await tablesOf(c, 1)).map((r) => r.id), eight.map((r) => r.id));
    // the draft as the screens read it: the bracket drawn, its free passes "Slobodan prolaz", not Slobodna runda
    const drawn = await adminRead(c);
    assert.deepEqual(drawn.results.stage?.knockout, {size: 8, teams: 6, drawn: true});
    assert.deepEqual(drawn.results.stage?.kolos.map((k) => [k.name, k.tables, k.byes]), [
      ["1/4 finala", 4, 2],
      ["1/2 finala", 2, 0],
      ["Finale", 2, 0],
    ]);
    const passRows = drawn.results.kolos[0].tables.filter((x) => isByeTeam(x.team2_id));
    assert.deepEqual(passRows.map((x) => x.team2.team_name), ["Slobodan prolaz", "Slobodan prolaz"]);
  });

  test("Obriši kolo 1 takes the bracket with it; a Playoff gets no Dodaj kolo, and Složi kolo's route starts it (DECISIONS 184)", async () => {
    await deleteKolo(c.id, 1);
    assert.equal(await prisma.tournamentRound.count({where: {tournament_id: c.id}}), 0);
    assert.equal(await sizeOf(c), null);
    await assert.rejects(addKolo(c.id, 1), {message: BRACKET_ROUNDS_FIXED});
    await refuseUnplayable(c.id);
    await makeKoloDraft(c.id);
    assert.equal(await sizeOf(c), 8);
  });

  test("Kolo 1 published starts it: nobody comes in any more; played, the 1/2 finala waits for Objavi", async () => {
    // until Kolo 1 is out a team still comes in; then the screens offer nobody Tu smo · Želimo uskočiti
    assert.equal((await getTournamentDetail(c.id, viewer(c, waiting))).bracket_closed, false);
    await publishKolo(c.id, 1);
    assert.equal((await getTournamentDetail(c.id, viewer(c, waiting))).bracket_closed, true);
    await assert.rejects(arrivalAction(c.id, viewer(c, waiting), "join"), {message: STAGED_PLAYOFF_STARTED});
    await assert.rejects(adminSetActive(c.id, waiting, true), {message: STAGED_PLAYOFF_STARTED});
    const quarter = await tablesOf(c, 1);
    for (const r of quarter) if (r.open) await playTable(c, r.id);
    quarterLosers = (await tablesOf(c, 1)).filter((r) => r.team2_id !== BYE_TEAM_ID).map(loserOf);
    const semis = await tablesOf(c, 2);
    assert.equal(semis.length, 2);
    assert.ok(semis.every((r) => r.status === "DRAFT" && r.matches_per_round === 3));
    // the 1/4 finala's four winners, the better seed (drawn earlier) first
    const won = (await tablesOf(c, 1)).map((r) => (r.team2_id === BYE_TEAM_ID ? r.team1_id : winnerOf(r)));
    assert.deepEqual(sorted(semis.flatMap(teamsAt)), sorted(won));
    // a later round's draft seats the winners, not every team that plays: it isn't stale (the teams' list hasn't
    // changed), so Objavi isn't held back
    assert.equal((await adminRead(c)).stale_draft, false);
    await publishKolo(c.id, 2);
    // a 1/4 finala's loser has no table in the 1/2 finala: it is out, not a team joining from the next Kolo
    for (const loser of quarterLosers) assert.equal((await getTournamentDetail(c.id, viewer(c, loser))).me?.plays_from, null);
  });

  test("a team that won its 1/2 finala goes home while it waits for the final: it doesn't play it, and the waiting team doesn't come in", async () => {
    const [, s2] = await tablesOf(c, 2);
    await playTable(c, s2.id);
    const played = await prisma.round.findUniqueOrThrow({where: {id: s2.id}});
    s2Winner = winnerOf(played);
    s2Loser = loserOf(played);
    await arrivalAction(c.id, viewer(c, s2Winner), "leave");
    const gone = await entry(c, s2Winner);
    assert.deepEqual([gone.active, gone.left_at != null, gone.excluded_at], [false, true, null]);
    assert.equal((await entry(c, waiting)).status, "WAITING");
  });

  test("Odlazimo at a 1/2 finala being played gives it up: the games played stay, the game under way goes, the other team gets the games it lacks", async () => {
    const [s1] = await tablesOf(c, 2);
    const [strong, weak] = c.teams.indexOf(s1.team1_id) < c.teams.indexOf(s1.team2_id) ? [s1.team1_id, s1.team2_id] : [s1.team2_id, s1.team1_id];
    s1Winner = strong;
    leaver = weak;
    // the stronger team won the first game, the second is under way, and the weaker team goes home: the stronger one
    // lacks 1
    await playGame(c, s1.id);
    await createOngoingMatch({round_id: s1.id});
    await arrivalAction(c.id, viewer(c, leaver), "leave");

    const given = await prisma.round.findUniqueOrThrow({where: {id: s1.id}});
    const strongFirst = given.team1_id === strong;
    assert.deepEqual([strongFirst ? given.team1_wins : given.team2_wins, strongFirst ? given.team2_wins : given.team1_wins], [2, 0]);
    // a Nedolazak the other team reported, by the player who pressed Odlazimo (how the screens will tell it apart)
    assert.deepEqual([given.open, given.attendance, given.attendance_team_id, given.attendance_by], [false, "NO_SHOW", strong, viewer(c, leaver).id]);
    assert.equal(await prisma.ongoingMatch.count({where: {round_id: s1.id}}), 0);
    const games = await gamesOf(s1.id);
    const forStrong = (g: (typeof games)[number]) => (strongFirst ? [g.player_pair1_score, g.player_pair2_score] : [g.player_pair2_score, g.player_pair1_score]);
    assert.deepEqual(games.map(forStrong), [
      [1050, 400],
      [1001, 700],
    ]);
    const out = await entry(c, leaver);
    assert.deepEqual([out.excluded_reason, out.excluded_kolo], ["LEFT", 2]);
    // the organizer's Kola says Predaja, not Dodijeljena pobjeda (it is the leaving team's player's no-show)
    const read = await adminRead(c);
    const shown = read.results.kolos[1].tables.find((x) => x.id === s1.id)!;
    assert.equal(shown.state?.label, "Predaja");
    // the standings while it is played: the finalists still in, the team that gave its 1/2 finala up out of that round
    const places = read.results.stage?.places ?? [];
    assert.deepEqual(places.find((g) => g.team_ids.includes(leaver))?.kolo, 2);
    assert.equal(places.find((g) => g.team_ids.includes(strong))?.kolo, null);
    assert.ok(places.every((g) => g.place == null));
    // the round over, the final round's draft: the final is the free pass of the one finalist still here, the match
    // for 3rd place the other semi-final's loser's (the team that gave its match up is out)
    const k3 = await tablesOf(c, 3);
    assert.deepEqual(k3.map((r) => [r.status, r.bracket_slot, r.team1_id, r.team2_id]), [
      ["DRAFT", 1, strong, BYE_TEAM_ID],
      ["DRAFT", 2, s2Loser, BYE_TEAM_ID],
    ]);
  });

  test("Vrati stol and Otključaj partiju bring a match given up back with its games played, and the team that left it; Uredi ishod keeps those games", async () => {
    const [s1] = await tablesOf(c, 2);
    const leaverFirst = s1.team1_id === leaver;
    const asPlayed = async () => {
      const r = await prisma.round.findUniqueOrThrow({where: {id: s1.id}});
      assert.deepEqual([leaverFirst ? r.team1_wins : r.team2_wins, leaverFirst ? r.team2_wins : r.team1_wins, r.open, r.attendance], [0, 1, true, "PRESENT"]);
      assert.equal((await gamesOf(s1.id)).length, 1);
      const back = await entry(c, leaver);
      assert.deepEqual([back.excluded_at, back.excluded_reason, back.active], [null, null, true]);
    };
    await restoreTable(c.id, s1.id, organizer);
    await asPlayed();
    // the final round's draft was made from the match given up, so it goes
    assert.equal((await tablesOf(c, 3)).length, 0);

    await arrivalAction(c.id, viewer(c, leaver), "leave");
    assert.equal((await scores(s1.id)).length, 2);
    await unlockTable(s1.id, organizer);
    await asPlayed();

    // and it goes home once more: given up again
    await arrivalAction(c.id, viewer(c, leaver), "leave");
    assert.equal((await prisma.round.findUniqueOrThrow({where: {id: s1.id}})).open, false);

    // Uredi ishod: skipped, then the stronger team's after all; the games played stay and it gets the 1 it lacks
    await setTableOutcome(c.id, s1.id, "SKIPPED", organizer);
    await setTableOutcome(c.id, s1.id, leaverFirst ? "TEAM2" : "TEAM1", organizer);
    const decided = await prisma.round.findUniqueOrThrow({where: {id: s1.id}});
    assert.deepEqual([leaverFirst ? decided.team1_wins : decided.team2_wins, leaverFirst ? decided.team2_wins : decided.team1_wins, decided.open], [0, 2, false]);
    assert.equal((await gamesOf(s1.id)).length, 2);
    assert.equal((await entry(c, s1Winner)).excluded_at, null);
    assert.notEqual((await entry(c, leaver)).excluded_at, null);
  });

  test("the final round published: the finalist who went home is 2nd, the match for 3rd place a free pass, and the losers of the 1/4 finala share 5th", async () => {
    await publishKolo(c.id, 3);
    assert.equal((await loadSnapshot(c.id, null))!.phase, "finished");
    assert.deepEqual(await placesOf(c), [
      [1, [s1Winner]],
      [2, [s2Winner]],
      [3, [s2Loser]],
      [4, [leaver]],
      [5, sorted(quarterLosers)],
    ]);
    // what the players read: the standings share 5th, a quarter-final loser's card says 5th, the winner is the final's
    const loser = quarterLosers[0];
    const results = await getTournamentResults(c.id, viewer(c, loser));
    assert.deepEqual(results.standings.map((r) => r.place), [1, 2, 3, 4, 5, 5]);
    assert.deepEqual(results.standings.slice(0, 4).map((r) => r.team_id), [s1Winner, s2Winner, s2Loser, leaver]);
    assert.ok(results.stage?.places?.every((g) => g.place != null));
    // both 1/4 finala losers are 5th (the second one is 6th by its row)
    for (const team of quarterLosers) {
      const card = await getTournamentDetail(c.id, viewer(c, team));
      assert.deepEqual([card.my_place, card.winner?.team_id], [5, s1Winner]);
    }
  });
});

describe("Q: 4 teams, no match for 3rd place, Automatska kola", () => {
  let c: Ctx;

  before(async () => {
    c = await playoffOf("Q", 4, {third: null, autoPublish: true});
  });

  test("Kolo 1 waits for Objavi even with Automatska kola; a Nedolazak at one 1/2 finala, the other played, and the final goes out by itself", async () => {
    assert.deepEqual(await makeKoloDraft(c.id), {number: 1, tables: 2, repeats: []});
    assert.equal(await sizeOf(c), 4);
    await publishKolo(c.id, 1);
    const [a, b] = await tablesOf(c, 1);
    // at table a the stronger team is here and the other doesn't come
    const here = c.teams.indexOf(a.team1_id) < c.teams.indexOf(a.team2_id) ? a.team1_id : a.team2_id;
    await prisma.round.update({where: {id: a.id}, data: {published_at: new Date(Date.now() - 12 * 60_000)}});
    assert.equal(await answerAttendance(a.id, viewer(c, here), "NO_SHOW"), "NO_SHOW");
    assert.equal((await tablesOf(c, 2)).length, 0);
    await playTable(c, b.id);
    // the final alone (no match for 3rd place), 3 games, out by itself
    const finals = await tablesOf(c, 2);
    assert.deepEqual(finals.map((r) => [r.status, r.bracket_slot, r.matches_per_round, r.open]), [["PUBLISHED", 1, 3, true]]);
    assert.equal((await loadSnapshot(c.id, null))!.phase, "active");
  });

  test("the final is won by the majority (2 of 3): over, and the semi-finals' losers are 3rd and 4th, the one that didn't come last", async () => {
    const [final] = await tablesOf(c, 2);
    await playGame(c, final.id, {upset: true});
    await playGame(c, final.id);
    assert.equal((await prisma.round.findUniqueOrThrow({where: {id: final.id}})).open, true);
    await playGame(c, final.id);
    const done = await prisma.round.findUniqueOrThrow({where: {id: final.id}});
    assert.deepEqual([Math.max(done.team1_wins, done.team2_wins), Math.min(done.team1_wins, done.team2_wins), done.open], [2, 1, false]);
    assert.equal((await gamesOf(final.id)).length, 3);
    assert.equal((await loadSnapshot(c.id, null))!.phase, "finished");
    assert.equal(await prisma.round.count({where: {tournamentRounds: {some: {tournament_id: c.id}}, round_number: {gt: 2}}}), 0);
    const [a, b] = await tablesOf(c, 1);
    const absent = a.team1_wins > a.team2_wins ? a.team2_id : a.team1_id;
    assert.deepEqual(await placesOf(c), [
      [1, [winnerOf(done)]],
      [2, [loserOf(done)]],
      [3, [loserOf(b)]],
      [4, [absent]],
    ]);
  });
});

// The admin scorepad turns a finished one-game table around: its last hand gives the loser the margin (updateHand)
async function turnTable(roundId: number) {
  const [match] = await gamesOf(roundId);
  const hands = await prisma.belaResult.findMany({where: {match_id: match.id}, orderBy: {result_id: "asc"}});
  const last = hands[hands.length - 1];
  const t1 = hands.reduce((s, h) => s + h.player_pair1_total_points, 0);
  const t2 = hands.reduce((s, h) => s + h.player_pair2_total_points, 0);
  const m = Math.abs(t1 - t2);
  const [p1, p2] = t1 > t2 ? [last.player_pair1_total_points - m, last.player_pair2_total_points + m] : [last.player_pair1_total_points + m, last.player_pair2_total_points - m];
  return updateHand("finished", last.result_id, {manual: true, points1: p1, points2: p2});
}

describe("C: 8 teams, a result corrected after the next round's draft is made", () => {
  let c: Ctx;

  before(async () => {
    c = await playoffOf("C", 8, {third: null});
  });

  test("a correction that gives a 1/4 finala to the other team while the 1/2 finala is a draft is taken, and the draft seats it; once the 1/2 finala is out it is refused (DECISIONS 205)", async () => {
    await makeKoloDraft(c.id);
    await publishKolo(c.id, 1);
    const quarter = await tablesOf(c, 1);
    for (const r of quarter) await playTable(c, r.id);
    const played = await prisma.round.findUniqueOrThrow({where: {id: quarter[0].id}});
    const [wrong, right] = [winnerOf(played), loserOf(played)];
    // the last table made the 1/2 finala's draft, with the table's winner as it was typed
    assert.ok((await tablesOf(c, 2)).every((r) => r.status === "DRAFT"));
    assert.ok((await tablesOf(c, 2)).flatMap(teamsAt).includes(wrong));
    // the hand typed wrong is corrected: the other team has the table, and the draft is made again with it (before,
    // refused: "sljedeća runda je već složena", and Obriši kolo couldn't help, the clock made the draft again at once)
    await turnTable(played.id);
    assert.equal(winnerOf(await prisma.round.findUniqueOrThrow({where: {id: played.id}})), right);
    const semis = await tablesOf(c, 2);
    assert.ok(semis.flatMap(teamsAt).includes(right));
    assert.ok(!semis.flatMap(teamsAt).includes(wrong));
    assert.deepEqual(sorted(semis.flatMap(teamsAt)), sorted((await tablesOf(c, 1)).map(winnerOf)));
    // the 1/2 finala out: a correction that changes who went on waits until it is deleted
    await publishKolo(c.id, 2);
    await assert.rejects(turnTable(quarter[1].id), {message: PLAYOFF_NEXT_PUBLISHED});
  });
});

describe("S: the start time's switch has run and Kolo 1 is a draft", () => {
  test("a team that comes then still comes in (a Playoff's Kolo 1 draft isn't its last Kolo), and Novi ždrijeb draws it in", async () => {
    const c = await playoffOf("S", 5);
    const late = c.teams[4];
    await adminSetActive(c.id, late, false);
    assert.deepEqual(await makeKoloDraft(c.id), {number: 1, tables: 2, repeats: []});
    // the day is closed (time moves in the database: the switch at the start time ran), Kolo 1 isn't out
    await prisma.tournament.update({where: {tournament_id: c.id}, data: {arrival_closed_at: new Date()}});
    await arrivalAction(c.id, viewer(c, late), "join");
    const e = await entry(c, late);
    assert.deepEqual([e.status, e.active, e.arrived_at != null], ["REGISTERED", true, true]);
    await assert.rejects(publishKolo(c.id, 1), StaleDraftError);
    // 5 teams: a bracket of 8, one table and 3 free passes
    assert.deepEqual(await makeKoloDraft(c.id, {redo: true}), {number: 1, tables: 4, repeats: []});
    assert.equal(await sizeOf(c), 8);
    assert.ok((await tablesOf(c, 1)).some((r) => teamsAt(r).includes(late)));
  });
});

describe("R: the form's Playoff (DECISIONS 181)", () => {
  let c: Ctx;
  const form = (over: Partial<TournamentRequest> = {}) =>
    request({format: "PLAYOFF", rounds: 9, playoff_size: 16, repechage: false, repechage_fee: 0, playoff_best_of: [1, 1, 3, 3, 5], third_place_best_of: 3, max_teams: 16, ...over});
  let id = 0;
  const stored = () => prisma.tournament.findUniqueOrThrow({where: {tournament_id: id}});

  test("Novi turnir stores a Playoff without Broj kola and without a bracket size, whatever the form held", async () => {
    id = await createTournament(form(), organizer);
    tournaments.push(id);
    const t = await stored();
    assert.deepEqual([t.format, t.rounds, t.playoff_size, t.playoff_best_of, t.third_place_best_of], ["PLAYOFF", 0, null, [1, 1, 3, 3, 5], 3]);
    // the request's own rules: Broj kola 0 only for a Playoff
    await assert.rejects(createTournament(request({rounds: 0}), organizer), {message: "Turnir ima od 1 do 20 kola."});
  });

  test("before the start: the same games keep the draw; other games, or another format, draw it again (the draft and the bracket's size go)", async () => {
    c = {id, teams: [], players: []};
    for (let i = 0; i < 5; i++) {
      const team = await prisma.team.create({data: {team_name: `${tag} F${i + 1}`}});
      allTeams.push(team.team_id);
      c.teams.push(team.team_id);
      const two = [await player(`R${i}a`), await player(`R${i}b`)];
      c.players.push(two);
      for (const p of two) await prisma.teamPlayer.create({data: {team_id: team.team_id, player_id: p}});
      await adminAddTeam(id, team.team_id);
    }
    await makeKoloDraft(id);
    assert.equal((await stored()).playoff_size, 8);
    await updateTournament(id, form({name: `${tag} R novi naziv`}));
    assert.deepEqual([(await stored()).playoff_size, (await tablesOf(c, 1)).length], [8, 4]);
    await updateTournament(id, form({third_place_best_of: null}));
    assert.deepEqual([(await stored()).playoff_size, (await stored()).third_place_best_of, (await tablesOf(c, 1)).length], [null, null, 0]);
    await makeKoloDraft(id);
    await updateTournament(id, form({format: "SWISS", playoff_size: null, playoff_best_of: [], third_place_best_of: null, rounds: 5}));
    assert.deepEqual([(await stored()).format, (await stored()).rounds, (await stored()).playoff_size, (await tablesOf(c, 1)).length], ["SWISS", 5, null, 0]);
    await updateTournament(id, form());
    assert.deepEqual([(await stored()).rounds, (await stored()).playoff_size], [0, null]);
  });

  test("while it is played the form saves: the bracket stays the draw's, the format stays; other games make the waiting round again", async () => {
    await makeKoloDraft(id);
    await publishKolo(id, 1);
    await updateTournament(id, form({name: `${tag} R u tijeku`, playoff_size: 32}));
    const t = await stored();
    assert.deepEqual([t.tournament_name, t.rounds, t.playoff_size], [`${tag} R u tijeku`, 0, 8]);
    assert.equal((await tablesOf(c, 1)).length, 4);
    // 5 teams in a bracket of 8: one table and 3 free passes; played, the 1/2 finala waits as a draft of 3 games
    const [real] = (await tablesOf(c, 1)).filter((r) => r.team2_id !== BYE_TEAM_ID);
    await playTable(c, real.id);
    assert.deepEqual((await tablesOf(c, 2)).map((r) => [r.status, r.matches_per_round]), [
      ["DRAFT", 3],
      ["DRAFT", 3],
    ]);
    // the 1/2 finala on 5 games now (Podaci): its draft goes and comes back with them (DECISIONS 168, 181)
    await updateTournament(id, form({name: `${tag} R u tijeku`, playoff_best_of: [1, 1, 3, 5, 5]}));
    assert.equal((await tablesOf(c, 2)).length, 0);
    await ensureNextKoloDraft(id);
    assert.deepEqual((await tablesOf(c, 2)).map((r) => [r.status, r.matches_per_round]), [
      ["DRAFT", 5],
      ["DRAFT", 5],
    ]);
  });

  // (a Playoff with a repasaž is played by the service since DECISIONS 189: playoffRepechage.test.ts)
  test("Složi kolo's route still refuses a format not built yet (Grupe + playoff)", async () => {
    const groups = await createTournament(request(), organizer);
    tournaments.push(groups);
    await prisma.tournament.update({where: {tournament_id: groups}, data: {format: "GROUPS_PLAYOFF"}});
    await assert.rejects(refuseUnplayable(groups), {message: notPlayableError("GROUPS_PLAYOFF")});
    await assert.rejects(makeKoloDraft(groups), {message: notPlayableError("GROUPS_PLAYOFF")});
  });

  test("Otkaži takes the draw with the draft", async () => {
    const other = await createTournament(form(), organizer);
    tournaments.push(other);
    await prisma.tournament.update({where: {tournament_id: other}, data: {playoff_size: 8}});
    await cancelTournament(other, organizer);
    assert.equal((await prisma.tournament.findUniqueOrThrow({where: {tournament_id: other}})).playoff_size, null);
  });
});

test("the database keeps both Playoff formats consistent", async () => {
  const c = await playoffOf("R", 0);
  const row = {tournament_id: c.id};
  const refused = /violates check constraint/;
  const set = (data: Parameters<typeof prisma.tournament.update>[0]["data"]) => prisma.tournament.update({where: row, data});
  // Broj kola is 0 for a Playoff only
  await assert.rejects(set({rounds: 1}), refused);
  await assert.rejects(set({format: "SWISS", rounds: 0, playoff_best_of: [], third_place_best_of: null}), refused);
  // the bracket is empty until the draw, then a power of 2 from 4, with no upper limit
  for (const size of [2, 6, 12]) await assert.rejects(set({playoff_size: size}), refused);
  await set({playoff_size: 64});
  await set({playoff_size: null});
  // the games of the form's 5 rows
  await assert.rejects(set({playoff_best_of: [1, 3, 3, 5]}), refused);
  // Repasaž do only with a Playoff's repasaž, which has it, no match for 3rd place, and the games of its own Kolos
  await assert.rejects(set({repechage_until: 1}), refused);
  await assert.rejects(set({repechage: true, repechage_fee: 10, third_place_best_of: null}), refused);
  await assert.rejects(set({repechage: true, repechage_fee: 10, repechage_until: 1, repechage_best_of: [1, 3, 5]}), refused);
  await set({repechage: true, repechage_fee: 10, repechage_until: 1, repechage_best_of: [1, 3, 5], third_place_best_of: null});
  // Ekstra život only with Repasaž do finala, with Revanš's games
  await assert.rejects(set({extra_life: true, repechage_best_of: [1, 3, 5, 5]}), refused);
  await assert.rejects(set({repechage_until: 0, extra_life: true}), refused);
  await set({repechage_until: 0, extra_life: true, repechage_best_of: [1, 3, 5, 5]});
  await assert.rejects(set({repechage_best_of: [1, 3, 5, 4]}), refused);
  // Složi kolo 1 of a Playoff with a repasaž is made as any Playoff's (DECISIONS 189, 198): this one has no teams
  await assert.rejects(makeKoloDraft(c.id), {message: PLAYOFF_MIN_TEAMS_ERROR});
  // Švicarac + playoff has no Repasaž do
  await assert.rejects(
    set({format: "SWISS_PLAYOFF", rounds: 4, playoff_size: 4, playoff_best_of: [3, 3], third_place_best_of: 1, repechage_until: 0, extra_life: false, repechage_best_of: [1, 3, 5]}),
    refused
  );
  // a table of the Repasaž bracket is a playoff table
  const t = await prisma.team.create({data: {team_name: `${tag} R1`}});
  allTeams.push(t.team_id);
  const round = await prisma.round.create({
    data: {round_number: 1, team1_id: t.team_id, team2_id: BYE_TEAM_ID, status: "DRAFT", matches_per_round: 1, tournamentRounds: {create: {tournament_id: c.id}}},
  });
  await assert.rejects(prisma.round.update({where: {id: round.id}, data: {repechage: true}}), refused);
  await prisma.round.update({where: {id: round.id}, data: {repechage: true, majority: true, bracket_slot: 1}});
});
