import assert from "node:assert/strict";
import {after, before, describe, test} from "node:test";
import {prisma} from "@/app/_lib/prisma";
import {leagueDateString} from "@/app/_lib/dates";
import {BYE_TEAM_ID, isByeTeam} from "@/app/_lib/bye";
import {createTournament, getTournamentResults, updateTournament} from "@/app/_lib/service/tournament/tournaments";
import {afterTableClosed, makeKoloDraft, publishKolo, setRepechage} from "@/app/_lib/service/tournament/kola";
import {noTablesError} from "@/app/_lib/service/tournament/stages";
import {adminAddTeam} from "@/app/_lib/service/tournament/entries";
import {answerAttendance} from "@/app/_lib/service/tournament/attendance";
import {loadSnapshot} from "@/app/_lib/service/tournament/load";
import {finalPlace, stageOf} from "@/app/_lib/service/tournament/views";
import {
  REPECHAGE_ABSENT,
  REPECHAGE_LOCKED,
  REPECHAGE_NO_EXTRA_LIFE,
  REPECHAGE_NONE_IN_BRACKET,
  REPECHAGE_STILL_IN,
  REPECHAGE_TOO_LATE_ROUND,
  repechageTooLate,
} from "@/app/_lib/service/tournament/stages";
import {arrivalAction} from "@/app/_lib/service/tournament/day";
import {createOngoingMatch} from "@/app/_lib/service/ongoingMatch/create";
import {updateHand} from "@/app/_lib/service/admin/hands";
import {finishOngoingMatch} from "@/app/_lib/service/match/finishOngoingMatch";
import {TournamentRequest} from "@/app/_interfaces/tournament";

// Playoff s repasažom played through the services against a real Postgres (DECISIONS 189, package 7 of
// FORMAT_PLAYOFF_PROGRAMIRANJE_PLAN.md §9). Every game is played with its hands; the stronger team (earlier in the
// list) wins unless a test says otherwise.
// - E: 8 teams, Repasaž do finala and Ekstra život: the switch in Prijave and its deadline, publishing locks it, a team
//   that doesn't pay leaves a free pass, Finale repasaža with the main final's loser, Veliko finale won from Repasaž;
//   without paying for Revanš the tournament is over; paying for it makes Revanš and reopens it (DECISIONS 198), switching
//   it off again ends it.
// - H: 8 teams, Repasaž do 1/2: a Nedolazak in the main bracket is out without a repasaž, the main final's loser has
//   none and is 3rd.
// - O: 8 teams, Repasaž do 1/2, one team pays: a Kolo that is only its free pass goes out by itself.
// - N: 4 teams, Repasaž do 1/4: the bracket has no such round, so no repasaž.
// - P: 8 teams, Repasaž do finala, one team pays: Finale repasaža of free passes waits for the main final's loser.
// - L: 8 teams, Repasaž do 1/2: a team that paid and left isn't seated; a Nedolazak in Repasaž lets the other go on.
// - Z: 8 teams, Repasaž do 1/2, nobody pays: the main final ends it.
// - G: 8 teams, Repasaž do 1/2, the one team in Repasaž goes home: the main final ends it.
// - F: Podaci switches a Playoff s repasažom to Švicarac, or its repasaž off: its own settings are cleared.
// - S: 16 teams, Repasaž do 1/2, one team pays and the 1/2 finala's losers go home: Repasaž 4 and Finale repasaža, its
//   free passes, go out by themselves.
// Each tournament is made as a Švicarac and turned into a Playoff s repasažom in the database (the route's own save is
// Playwright's: c3-playoff-repasaz-turnir.racunalo.spec.ts). Run with `npm run test:db` and DATABASE_URL on a throwaway database with the migrations applied (it adds its own
// tournaments, teams and players and removes them afterwards). Never point it at production.

const tag = `pr${Date.now()}`;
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

function request(): TournamentRequest {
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
  } as TournamentRequest;
}

type Ctx = {id: number; teams: number[]; players: number[][]};

// A Playoff s repasažom of n teams, every game 1; until: Repasaž do counted from the final (0 Finale, 1 1/2)
async function repechageOf(key: string, n: number, {until, extraLife = false}: {until: number; extraLife?: boolean}): Promise<Ctx> {
  const id = await createTournament(request(), organizer);
  tournaments.push(id);
  await prisma.tournament.update({
    where: {tournament_id: id},
    data: {
      format: "PLAYOFF",
      rounds: 0,
      playoff_best_of: [1, 1, 1, 1, 1],
      third_place_best_of: null,
      repechage: true,
      repechage_fee: 10,
      repechage_until: until,
      extra_life: extraLife,
      repechage_best_of: extraLife ? [1, 1, 1, 1] : [1, 1, 1],
    },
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
const tablesOf = (c: Ctx, kolo: number) =>
  prisma.round.findMany({where: {tournamentRounds: {some: {tournament_id: c.id}}, round_number: kolo}, orderBy: [{repechage: "asc"}, {bracket_slot: "asc"}, {id: "asc"}]});
const mainOf = async (c: Ctx, kolo: number) => (await tablesOf(c, kolo)).filter((r) => !r.repechage);
const repasazOf = async (c: Ctx, kolo: number) => (await tablesOf(c, kolo)).filter((r) => r.repechage);
const entry = (c: Ctx, teamId: number) => prisma.tournamentTeam.findUniqueOrThrow({where: {tournament_id_team_id: {tournament_id: c.id, team_id: teamId}}});
const real = (ids: number[]) => ids.filter((x) => !isByeTeam(x));
const teamsAt = (r: {team1_id: number; team2_id: number}) => real([r.team1_id, r.team2_id]);
const winnerOf = (r: {team1_id: number; team2_id: number; team1_wins: number; team2_wins: number}) => (r.team1_wins > r.team2_wins ? r.team1_id : r.team2_id);
const loserOf = (r: {team1_id: number; team2_id: number; team1_wins: number; team2_wins: number}) => (r.team1_wins > r.team2_wins ? r.team2_id : r.team1_id);
const isPass = (r: {team1_id: number; team2_id: number}) => isByeTeam(r.team1_id) || isByeTeam(r.team2_id);
const phaseOf = async (c: Ctx) => (await loadSnapshot(c.id, null))!.phase;
const on = (c: Ctx, teamId: number) => setRepechage(c.id, teamId, true, organizer);
const off = (c: Ctx, teamId: number) => setRepechage(c.id, teamId, false, organizer);

// One game at a table, two hands, finished as Završi meč does; the stronger team wins it, the weaker with upset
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

// Every open table of a published Kolo played to the end
async function playKolo(c: Ctx, kolo: number, {upset = false}: {upset?: boolean} = {}) {
  for (const r of await tablesOf(c, kolo)) {
    let open = (await prisma.round.findUniqueOrThrow({where: {id: r.id}})).open;
    while (open) open = !(await playGame(c, r.id, {upset})).roundFinished;
  }
}

// The final standings as the screens read them: each place with its teams
async function placesOf(c: Ctx) {
  const s = (await loadSnapshot(c.id, null))!;
  return stageOf(s)?.places?.map((g) => [g.place, [...g.teams].sort((a, b) => a - b)]) ?? null;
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

describe("E: 8 teams, Repasaž do finala and Ekstra život", () => {
  let c: Ctx;
  let firstLosers: number[] = [];
  let unpaid = 0;
  let semiLosers: number[] = [];
  let finalLoser = 0;
  let mainWinner = 0;
  let repasazWinner = 0;

  before(async () => {
    c = await repechageOf("E", 8, {until: 0, extraLife: true});
  });

  test("the switch is for a loser of the main bracket, until its Kolo in Repasaž is published; the draft follows it", async () => {
    await makeKoloDraft(c.id);
    // before Kolo 1 nobody has lost
    await assert.rejects(on(c, c.teams[7]), {message: "Turnir još nije počeo: repasaž se uključuje ekipi koja ispadne."});
    await publishKolo(c.id, 1);
    await playKolo(c, 1);
    const first = await mainOf(c, 1);
    firstLosers = first.map(loserOf);
    // a winner still in the main bracket has none
    await assert.rejects(on(c, winnerOf(first[0])), {message: REPECHAGE_STILL_IN});
    // Kolo 2's draft came by itself when Kolo 1 ended: the 1/2 finala, and nobody in Repasaž 1 yet
    assert.equal((await mainOf(c, 2)).length, 2);
    assert.deepEqual(await repasazOf(c, 2), []);
    // three of the four losers pay, the weakest doesn't
    unpaid = firstLosers.reduce((a, b) => (c.teams.indexOf(a) > c.teams.indexOf(b) ? a : b));
    for (const id of firstLosers.filter((x) => x !== unpaid)) await on(c, id);
    for (const id of firstLosers.filter((x) => x !== unpaid)) assert.equal((await entry(c, id)).repechage_from, 2);
    // the draft is made again with them: 3 teams, a table and a free pass, the team that didn't pay nowhere
    const r1 = await repasazOf(c, 2);
    assert.equal(r1.length, 2);
    assert.equal(r1.filter(isPass).length, 1);
    assert.ok(!r1.some((r) => teamsAt(r).includes(unpaid)));
    assert.deepEqual(r1.map((r) => [r.status, r.majority, r.matches_per_round]), [["DRAFT", true, 1], ["DRAFT", true, 1]]);
    // at the club Repasaž's tables come after the 1/2 finala's two (DECISIONS 192)
    assert.deepEqual(r1.map((r) => [r.bracket_slot, r.table_number]), [[1, 3], [2, 4]]);
    // switched off and on again before the Kolo is published
    await off(c, firstLosers.find((x) => x !== unpaid)!);
    assert.equal((await repasazOf(c, 2)).filter((r) => !isPass(r)).length, 1);
    await on(c, firstLosers.find((x) => x !== unpaid)!);
    assert.equal((await repasazOf(c, 2)).length, 2);
  });

  test("the results' stage: a Playoff's repasaž is knockout.repechage, never Švicarac + playoff's Glavna and Repasaž (DECISIONS 192)", async () => {
    const stage = (await getTournamentResults(c.id, null)).stage!;
    assert.equal(stage.repechage, false);
    assert.deepEqual(stage.knockout?.repechage, {fee: 10, until: "Finale", extra_life: true, on: true});
  });

  test("publishing the Kolo locks the repasaži in it, the deadline is over for the team that didn't pay, and a repasaž for a round the team didn't lose is taken away", async () => {
    // a repasaž left on a team that won its table (as after a corrected result): publishing takes it away
    const stillIn = winnerOf((await mainOf(c, 1))[0]);
    await prisma.tournamentTeam.update({where: {tournament_id_team_id: {tournament_id: c.id, team_id: stillIn}}, data: {repechage_from: 3, repechage_at: new Date()}});
    await publishKolo(c.id, 2);
    assert.equal((await entry(c, stillIn)).repechage_from, null);
    const paid = firstLosers.find((x) => x !== unpaid)!;
    await assert.rejects(off(c, paid), {message: REPECHAGE_LOCKED(2, "Kola 2")});
    await assert.rejects(on(c, unpaid), {message: repechageTooLate(2)});
    await playKolo(c, 2);
    semiLosers = (await mainOf(c, 2)).map(loserOf);
    // the 1/2 finala's losers may pay until Kolo 3 is published
    assert.equal((await phaseOf(c)), "active");
  });

  test("the team out of the main bracket latest has the free pass: one 1/2 finala's loser pays, the two teams already in play each other", async () => {
    // Kolo 3's draft: the final and Repasaž 2 of the two teams already in
    assert.equal((await mainOf(c, 3)).length, 1);
    assert.deepEqual((await repasazOf(c, 3)).map((r) => isPass(r)), [false]);
    const stronger = semiLosers.reduce((a, b) => (c.teams.indexOf(a) < c.teams.indexOf(b) ? a : b));
    await on(c, stronger);
    assert.equal((await entry(c, stronger)).repechage_from, 3);
    const r2 = await repasazOf(c, 3);
    assert.equal(r2.length, 2);
    const pass = r2.find(isPass)!;
    assert.deepEqual(teamsAt(pass), [stronger]);
    await publishKolo(c.id, 3);
    await playKolo(c, 3);
    const final = (await mainOf(c, 3))[0];
    mainWinner = winnerOf(final);
    finalLoser = loserOf(final);
    assert.equal(mainWinner, c.teams[0]);
    // the main final is played, but Repasaž goes on: the tournament isn't over
    assert.equal(await phaseOf(c), "active");
  });

  test("Finale repasaža has the main final's loser, who paid for it", async () => {
    // Kolo 4: Repasaž 3 of the two teams left, nobody coming in
    assert.deepEqual(await mainOf(c, 4), []);
    assert.equal((await repasazOf(c, 4)).length, 1);
    await on(c, finalLoser);
    assert.equal((await entry(c, finalLoser)).repechage_from, 5);
    await publishKolo(c.id, 4);
    await playKolo(c, 4);
    const finale = await repasazOf(c, 5);
    assert.equal(finale.length, 1);
    assert.ok(teamsAt(finale[0]).includes(finalLoser));
    await publishKolo(c.id, 5);
    await playKolo(c, 5);
    repasazWinner = winnerOf((await repasazOf(c, 5))[0]);
  });

  test("Veliko finale won from Repasaž ends the tournament unless the main winner pays for Revanš; paying makes it and reopens the tournament, switching it off ends it again", async () => {
    const grand = await tablesOf(c, 6);
    assert.deepEqual(grand.map((r) => [r.team1_id, r.team2_id, r.repechage, r.status]), [[mainWinner, repasazWinner, false, "DRAFT"]]);
    await publishKolo(c.id, 6);
    await playKolo(c, 6, {upset: true});
    // over: Repasaž's winner 1st, the main winner 2nd
    assert.equal(await phaseOf(c), "finished");
    assert.deepEqual(await tablesOf(c, 7), []);
    const s = (await loadSnapshot(c.id, null))!;
    assert.equal(finalPlace(s, repasazWinner), 1);
    assert.equal(finalPlace(s, mainWinner), 2);
    // the main winner pays: Revanš's draft, and the tournament goes on so the organizer publishes it as any Kolo
    // (DECISIONS 198; until package 9 it stayed over until Revanš was published, and Kola had no Objavi kolo for it)
    await on(c, mainWinner);
    assert.equal((await entry(c, mainWinner)).repechage_from, 7);
    const rematch = await tablesOf(c, 7);
    assert.deepEqual(rematch.map((r) => [r.team1_id, r.team2_id, r.status]), [[mainWinner, repasazWinner, "DRAFT"]]);
    assert.equal(await phaseOf(c), "active");
    assert.equal(await placesOf(c), null);
    // switched off: over again, the main winner 2nd; on again for Revanš
    await setRepechage(c.id, mainWinner, false, organizer);
    assert.equal(await phaseOf(c), "finished");
    assert.deepEqual(await tablesOf(c, 7), []);
    assert.equal(finalPlace((await loadSnapshot(c.id, null))!, mainWinner), 2);
    await on(c, mainWinner);
    assert.equal(await phaseOf(c), "active");
    await publishKolo(c.id, 7);
    assert.equal(await phaseOf(c), "active");
    assert.equal(await placesOf(c), null);
    await playKolo(c, 7);
    assert.equal(await phaseOf(c), "finished");
    const places = (await placesOf(c))!;
    assert.deepEqual(places.slice(0, 2), [[1, [mainWinner]], [2, [repasazWinner]]]);
    // the team that didn't pay ranks last, alone
    assert.deepEqual(places.at(-1), [8, [unpaid]]);
  });
});

describe("H: 8 teams, Repasaž do 1/2", () => {
  let c: Ctx;
  let noShow = 0;

  before(async () => {
    c = await repechageOf("H", 8, {until: 1});
  });

  test("a team that didn't come to its table of the main bracket is out without a repasaž", async () => {
    await makeKoloDraft(c.id);
    await publishKolo(c.id, 1);
    const [a] = await mainOf(c, 1);
    const here = c.teams.indexOf(a.team1_id) < c.teams.indexOf(a.team2_id) ? a.team1_id : a.team2_id;
    noShow = teamsAt(a).find((x) => x !== here)!;
    await prisma.round.update({where: {id: a.id}, data: {published_at: new Date(Date.now() - 12 * 60_000)}});
    assert.equal(await answerAttendance(a.id, viewer(c, here), "NO_SHOW"), "NO_SHOW");
    await playKolo(c, 1);
    await assert.rejects(on(c, noShow), {message: REPECHAGE_ABSENT});
    for (const r of await mainOf(c, 1)) if (loserOf(r) !== noShow) await on(c, loserOf(r));
    const r1 = await repasazOf(c, 2);
    assert.ok(!r1.some((r) => teamsAt(r).includes(noShow)));
    assert.equal(r1.reduce((n, r) => n + teamsAt(r).length, 0), 3);
  });

  test("the main final's loser has no repasaž and is 3rd, right after Veliko finale", async () => {
    await publishKolo(c.id, 2);
    await playKolo(c, 2);
    for (const r of await mainOf(c, 2)) await on(c, loserOf(r));
    await publishKolo(c.id, 3);
    await playKolo(c, 3);
    const final = (await mainOf(c, 3))[0];
    await assert.rejects(on(c, loserOf(final)), {message: REPECHAGE_TOO_LATE_ROUND});
    // Kolo 4: Finale repasaža, Kolo 5: Veliko finale
    await publishKolo(c.id, 4);
    await playKolo(c, 4);
    assert.equal((await tablesOf(c, 5)).length, 1);
    await publishKolo(c.id, 5);
    await playKolo(c, 5);
    assert.equal(await phaseOf(c), "finished");
    const grand = (await tablesOf(c, 5))[0];
    assert.equal(grand.team1_id, winnerOf(final));
    const places = (await placesOf(c))!;
    assert.deepEqual(places.slice(0, 3), [[1, [winnerOf(grand)]], [2, [loserOf(grand)]], [3, [loserOf(final)]]]);
    // without Ekstra život the main winner has no Revanš
    await assert.rejects(on(c, winnerOf(final)), {message: REPECHAGE_NO_EXTRA_LIFE});
    assert.equal(places.reduce((n, [, teams]) => n + (teams as number[]).length, 0), 8);
  });
});

describe("O: 8 teams, Repasaž do 1/2, one team pays", () => {
  let c: Ctx;
  let payer = 0;

  before(async () => {
    c = await repechageOf("O", 8, {until: 1});
  });

  test("a Kolo that is only its free pass goes out by itself once nobody can pay into it, and the next one waits for Objavi", async () => {
    await makeKoloDraft(c.id);
    await publishKolo(c.id, 1);
    await playKolo(c, 1);
    payer = loserOf((await mainOf(c, 1))[0]);
    await on(c, payer);
    // a loser who went home (Odlazimo) can't pay any more
    const home = loserOf((await mainOf(c, 1))[1]);
    await arrivalAction(c.id, viewer(c, home), "leave");
    await assert.rejects(on(c, home), {message: "Ekipa je otišla s turnira."});
    // Kolo 2: the 1/2 finala and the payer's free pass, published by the organizer (the 1/2 finala are played)
    assert.deepEqual((await repasazOf(c, 2)).map((r) => teamsAt(r)), [[payer]]);
    await publishKolo(c.id, 2);
    await playKolo(c, 2);
    // Kolo 3: the final (a real table, so the organizer publishes it) and Repasaž 2, the payer alone
    assert.equal((await tablesOf(c, 3)).every((r) => r.status === "DRAFT"), true);
    await publishKolo(c.id, 3);
    await playKolo(c, 3);
    // Kolo 4, Finale repasaža, is the payer's free pass and nobody can pay into it: out by itself; Veliko finale waits
    assert.deepEqual((await tablesOf(c, 4)).map((r) => [r.status, isPass(r), r.repechage]), [["PUBLISHED", true, true]]);
    const grand = await tablesOf(c, 5);
    assert.deepEqual(grand.map((r) => [r.status, teamsAt(r).includes(payer)]), [["DRAFT", true]]);
  });
});

describe("N: 4 teams, Repasaž do 1/4: the bracket has no 1/4 finala", () => {
  test("no repasaž: nobody can pay, the final is the last Kolo and gives 1st and 2nd", async () => {
    const c = await repechageOf("N", 4, {until: 2});
    await makeKoloDraft(c.id);
    await publishKolo(c.id, 1);
    await playKolo(c, 1);
    const first = await mainOf(c, 1);
    await assert.rejects(on(c, loserOf(first[0])), {message: REPECHAGE_NONE_IN_BRACKET});
    assert.deepEqual((await tablesOf(c, 2)).map((r) => r.repechage), [false]);
    await publishKolo(c.id, 2);
    await playKolo(c, 2);
    const final = await tablesOf(c, 2);
    assert.equal(await phaseOf(c), "finished");
    assert.deepEqual(await tablesOf(c, 3), []);
    const places = (await placesOf(c))!;
    assert.deepEqual(places.slice(0, 2), [[1, [winnerOf(final[0])]], [2, [loserOf(final[0])]]]);
    assert.deepEqual(places[2], [3, first.map(loserOf).sort((a, b) => a - b)]);
  });
});

describe("P: 8 teams, Repasaž do finala, one team pays", () => {
  test("a Kolo of free passes waits while the main final's loser can still pay into it, and gets a table once it does", async () => {
    const c = await repechageOf("P", 8, {until: 0});
    await makeKoloDraft(c.id);
    await publishKolo(c.id, 1);
    await playKolo(c, 1);
    const payer = loserOf((await mainOf(c, 1))[0]);
    await on(c, payer);
    for (const kolo of [2, 3]) {
      await publishKolo(c.id, kolo);
      await playKolo(c, kolo);
    }
    // Kolo 4, Repasaž 3, is the payer's free pass and nobody can come into it: out by itself
    assert.deepEqual((await tablesOf(c, 4)).map((r) => [r.status, isPass(r)]), [["PUBLISHED", true]]);
    // Kolo 5, Finale repasaža, is a free pass too, but the main final's loser may still pay into it: it waits
    const finalLoser = loserOf((await mainOf(c, 3))[0]);
    assert.deepEqual((await tablesOf(c, 5)).map((r) => [r.status, isPass(r)]), [["DRAFT", true]]);
    await on(c, finalLoser);
    const finale = await tablesOf(c, 5);
    assert.deepEqual(finale.map((r) => [r.status, isPass(r), teamsAt(r).sort((a, b) => a - b)]), [["DRAFT", false, [payer, finalLoser].sort((a, b) => a - b)]]);
  });
});

describe("L: 8 teams, Repasaž do 1/2, teams that leave", () => {
  let c: Ctx;

  before(async () => {
    c = await repechageOf("L", 8, {until: 1});
  });

  test("a team that paid and went home before its Kolo in Repasaž isn't seated: the draft is made again without it", async () => {
    await makeKoloDraft(c.id);
    await publishKolo(c.id, 1);
    await playKolo(c, 1);
    const losers = (await mainOf(c, 1)).map(loserOf);
    for (const id of losers) await on(c, id);
    assert.deepEqual((await repasazOf(c, 2)).map(isPass), [false, false]);
    await arrivalAction(c.id, viewer(c, losers[0]), "leave");
    const r1 = await repasazOf(c, 2);
    assert.ok(!r1.some((r) => teamsAt(r).includes(losers[0])));
    assert.equal(r1.reduce((n, r) => n + teamsAt(r).length, 0), 3);
    assert.equal(r1.filter(isPass).length, 1);
  });

  test("a Nedolazak at a table of Repasaž: the team that came goes on, the other is out", async () => {
    await publishKolo(c.id, 2);
    const table = (await repasazOf(c, 2)).find((r) => !isPass(r))!;
    const here = c.teams.indexOf(table.team1_id) < c.teams.indexOf(table.team2_id) ? table.team1_id : table.team2_id;
    const away = teamsAt(table).find((x) => x !== here)!;
    await prisma.round.update({where: {id: table.id}, data: {published_at: new Date(Date.now() - 12 * 60_000)}});
    assert.equal(await answerAttendance(table.id, viewer(c, here), "NO_SHOW"), "NO_SHOW");
    await playKolo(c, 2);
    const r2 = await repasazOf(c, 3);
    const seated = r2.flatMap(teamsAt);
    assert.ok(seated.includes(here));
    assert.ok(!seated.includes(away));
  });
});

describe("K: 8 teams, Repasaž do 1/2, a 1/4 finala corrected while Kolo 2 is a draft", () => {
  let c: Ctx;

  before(async () => {
    c = await repechageOf("K", 8, {until: 1});
  });

  test("the team the correction gives the table to loses the repasaž it paid for and plays the 1/2 finala; the other team can pay instead (DECISIONS 205)", async () => {
    await makeKoloDraft(c.id);
    await publishKolo(c.id, 1);
    await playKolo(c, 1);
    const table = (await mainOf(c, 1))[0];
    const [wrong, right] = [winnerOf(table), loserOf(table)];
    await on(c, right);
    assert.deepEqual((await repasazOf(c, 2)).map(teamsAt), [[right]]);
    // the last hand typed wrong, corrected: the table is the other team's (the 1/2 finala is still a draft)
    const [match] = await prisma.match.findMany({where: {round_id: table.id}, orderBy: {id: "asc"}});
    const hands = await prisma.belaResult.findMany({where: {match_id: match.id}, orderBy: {result_id: "asc"}});
    const last = hands[hands.length - 1];
    const t1 = hands.reduce((s, h) => s + h.player_pair1_total_points, 0);
    const t2 = hands.reduce((s, h) => s + h.player_pair2_total_points, 0);
    const m = Math.abs(t1 - t2);
    const [p1, p2] = t1 > t2 ? [last.player_pair1_total_points - m, last.player_pair2_total_points + m] : [last.player_pair1_total_points + m, last.player_pair2_total_points - m];
    await updateHand("finished", last.result_id, {manual: true, points1: p1, points2: p2});
    assert.equal(winnerOf(await prisma.round.findUniqueOrThrow({where: {id: table.id}})), right);
    // its repasaž is gone at once (it stayed, locked in Prijave, until Kolo 2 was published), it is in the main
    // bracket and plays the 1/2 finala; Repasaž 1 has nobody yet
    assert.equal((await entry(c, right)).repechage_from, null);
    const team = stageOf((await loadSnapshot(c.id, null))!)!.teams.find((x) => x.teamId === right)!;
    assert.deepEqual([team.stage, team.repechage], ["glavna", "off"]);
    assert.ok((await mainOf(c, 2)).flatMap(teamsAt).includes(right));
    assert.ok(!(await mainOf(c, 2)).flatMap(teamsAt).includes(wrong));
    assert.deepEqual(await repasazOf(c, 2), []);
    // the team that lost it now can pay and plays Repasaž 1
    await on(c, wrong);
    assert.deepEqual((await repasazOf(c, 2)).map(teamsAt), [[wrong]]);
  });
});

describe("Z: 8 teams, Repasaž do 1/2, nobody pays", () => {
  test("no Repasaž and no Veliko finale: the main final ends the tournament, its winner 1st, and no Kolo comes after it (the user, 19.12.)", async () => {
    const c = await repechageOf("Z", 8, {until: 1});
    await makeKoloDraft(c.id);
    for (const kolo of [1, 2, 3]) {
      assert.deepEqual(await repasazOf(c, kolo), []);
      await publishKolo(c.id, kolo);
      await playKolo(c, kolo);
    }
    const final = (await mainOf(c, 3))[0];
    assert.equal(await phaseOf(c), "finished");
    assert.deepEqual(await tablesOf(c, 4), []);
    await assert.rejects(makeKoloDraft(c.id), {message: noTablesError(4)});
    const places = (await placesOf(c))!;
    assert.deepEqual(places.slice(0, 3), [[1, [winnerOf(final)]], [2, [loserOf(final)]], [3, (await mainOf(c, 2)).map(loserOf).sort((a, b) => a - b)]]);
  });
});

describe("G: 8 teams, Repasaž do 1/2, the one team in Repasaž goes home", () => {
  test("nobody is left in Repasaž, so the main final ends the tournament", async () => {
    const c = await repechageOf("G", 8, {until: 1});
    await makeKoloDraft(c.id);
    await publishKolo(c.id, 1);
    await playKolo(c, 1);
    const payer = loserOf((await mainOf(c, 1))[0]);
    await on(c, payer);
    await publishKolo(c.id, 2);
    await playKolo(c, 2);
    await arrivalAction(c.id, viewer(c, payer), "leave");
    // Kolo 3: the final alone
    assert.deepEqual((await tablesOf(c, 3)).map((r) => r.repechage), [false]);
    await publishKolo(c.id, 3);
    await playKolo(c, 3);
    assert.equal(await phaseOf(c), "finished");
    const places = (await placesOf(c))!;
    assert.ok(places.some(([, teams]) => (teams as number[]).includes(payer)));
  });
});

describe("S: 16 teams, Repasaž do 1/2, one team pays and the 1/2 finala's losers go home", () => {
  test("Repasaž 4, the Kolo the 1/2 finala's losers would come into, is only the payer's free pass once they have gone home: it goes out by itself, Finale repasaža too, and Veliko finale waits", async () => {
    const c = await repechageOf("S", 16, {until: 1});
    await makeKoloDraft(c.id);
    await publishKolo(c.id, 1);
    await playKolo(c, 1);
    const payer = loserOf((await mainOf(c, 1))[0]);
    await on(c, payer);
    for (const kolo of [2, 3]) {
      await publishKolo(c.id, kolo);
      await playKolo(c, kolo);
    }
    for (const id of (await mainOf(c, 3)).map(loserOf)) await arrivalAction(c.id, viewer(c, id), "leave");
    // Kolo 4: the main final (the organizer publishes it) and Repasaž 3, the payer's free pass
    await publishKolo(c.id, 4);
    await playKolo(c, 4);
    for (const kolo of [5, 6]) assert.deepEqual((await tablesOf(c, kolo)).map((r) => [r.status, isPass(r), teamsAt(r)]), [["PUBLISHED", true, [payer]]]);
    assert.deepEqual((await tablesOf(c, 7)).map((r) => [r.status, teamsAt(r).includes(payer)]), [["DRAFT", true]]);
  });
});

describe("F: Podaci before the start", () => {
  test("switching a Playoff s repasažom to Švicarac or its repasaž off clears Repasaž do, Ekstra život and their games (DECISIONS 196)", async () => {
    const row = (id: number) => prisma.tournament.findUniqueOrThrow({where: {tournament_id: id}});
    const own = (t: Awaited<ReturnType<typeof row>>) => [t.format, t.repechage, t.repechage_until, t.extra_life, t.repechage_best_of, t.third_place_best_of];
    const swiss = await repechageOf("F", 4, {until: 0, extraLife: true});
    await updateTournament(swiss.id, {...request(), format: "SWISS", rounds: 3});
    assert.deepEqual(own(await row(swiss.id)), ["SWISS", false, null, false, [], null]);
    const plain = await repechageOf("FP", 4, {until: 0, extraLife: true});
    await updateTournament(plain.id, {...request(), format: "PLAYOFF", rounds: 0, repechage: false, playoff_best_of: [1, 1, 1, 1, 1], third_place_best_of: 1});
    assert.deepEqual(own(await row(plain.id)), ["PLAYOFF", false, null, false, [], 1]);
  });
});
