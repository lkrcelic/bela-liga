// B · every API route answers guest, player, organizer and admin as the capability map says (_lib/auth/permissions.ts,
// DECISIONS #86), on the live server: adminGuards.test.ts checks that each handler calls a guard, this checks what the
// guard and the checks behind it answer.
//
// One row per route and method (several where ownership or membership splits the answer), one test per row, each role
// calling the route with its own session. The guard decides 401 (guest) and 403 (a role the map doesn't let through,
// "Nemaš ovlasti za ovu radnju."); a role it lets through gets `allowed`, or its exception in `as` (whose tournament,
// whose round, whose profile). The rows change nothing of the world: a role that gets through sends a body that fails
// validation (INVALID, a 400), aims at a row that isn't there (404), or asks for what already is (a lifted ban lifted
// again, a finished tournament's Vrati turnir); such a no-op still moves a row's @updatedAt, which `keep` puts back.
// Where only a real change would get through, that role is SKIP, and the row says why. The tournament reads do what
// every visit does and run the tournament clock: GET /api/tournaments, /api/admin/tournaments and
// /api/tournaments/attention on today's tournaments (none of which these rows aims at), GET /api/admin/tournaments/[id],
// /api/tournaments/[id] and its /results on the tournament read, here the finished ones, where nothing is due any more.
// A new route is one row; the last test fails until it has one.
import {capabilitiesOf} from "../../../src/app/_lib/auth/permissions";
import {
  appHandlers,
  call,
  DENIED,
  describe,
  expect,
  expected,
  guardLabel,
  INVALID,
  keepPlayer,
  keepTeam,
  matcher,
  NONE,
  NOT_MINE,
  NOT_MY_ROUND,
  refused,
  ROLES,
  SKIP,
  status,
  test,
  urlOf,
  type Ids,
  type Role,
  type Row,
} from "../../helpers/b";

const MANAGE: Row["guard"] = {can: "tournament.manage.own"};
// Otkaži and Vrati turnir: the admin's, an organizer is refused on their own tournament too (the user, 16.11.2026)
const CANCEL: Row["guard"] = {can: "tournament.cancel"};

// a hand as a phone sends it, for the rows where canPlayRound has to refuse a valid one
const hand = (matchId: number) => ({
  match_id: matchId,
  player_pair1_game_points: 100,
  player_pair2_game_points: 62,
  player_pair1_announcement_points: 0,
  player_pair2_announcement_points: 0,
  player_pair1_total_points: 0,
  player_pair2_total_points: 0,
  trump_caller_team: 1,
  pass: true,
  complete_victory: false,
  announcements: [],
});

// The organizer's two finished tournaments' worth of rows for a route of one tournament: on the admin's the
// organizer is refused by ownership, on their own they get what the admin gets
function ownership(base: Omit<Row, "note" | "params" | "as">, params: (t: Ids["adminTournament"]) => Record<string, string | number>): Row[] {
  return [
    {...base, note: "adminov turnir", params: (i) => params(i.adminTournament), as: {organizer: NOT_MINE}},
    {...base, note: "organizatorov turnir", params: (i) => params(i.ownTournament)},
  ];
}

// The same for a table or a hand of the scorepad: a league's (the admin's alone, league.manage), the admin's
// tournament's, the organizer's own tournament's
function scorepad(base: Omit<Row, "note" | "params" | "as">, league: (i: Ids) => Record<string, string | number>, tournament: (t: Ids["adminTournament"]) => Record<string, string | number>): Row[] {
  return [{...base, note: "stol lige", params: league, as: {organizer: DENIED}}, ...ownership(base, tournament)];
}

const ROWS: Row[] = [
  // ---------- Zabrana prijava: the admin's (ban.manage.own isn't the organizer's, DECISIONS #86) ----------
  {method: "GET", route: "/api/admin/bans", query: (i) => `team_id=${i.bannedTeam}`, guard: "admin", allowed: status(200)},
  {method: "POST", route: "/api/admin/bans", body: INVALID, guard: "admin", allowed: status(400)},
  {method: "PATCH", route: "/api/admin/bans/[id]", params: (i) => ({id: i.liftedBan}), body: INVALID, guard: "admin", allowed: status(400)},
  {method: "DELETE", route: "/api/admin/bans/[id]", note: "već skinuta zabrana", params: (i) => ({id: i.liftedBan}), guard: "admin", allowed: status(204)},

  // ---------- the scorepad: the admin on a league night, the organizer on their own tournament ----------
  ...scorepad(
    {method: "PUT", route: "/api/admin/hands/[kind]/[resultId]", body: INVALID, guard: MANAGE, allowed: status(400)},
    (i) => ({kind: "ongoing", resultId: i.playerTable.hand}),
    (t) => ({kind: "finished", resultId: t.hand})
  ),
  // deleting a real hand would go through for whoever owns it: the admin is SKIP there, and the owners' way through is
  // shown by a hand that isn't there
  {method: "DELETE", route: "/api/admin/hands/[kind]/[resultId]", note: "stol lige", params: (i) => ({kind: "ongoing", resultId: i.playerTable.hand}), guard: MANAGE, allowed: status(204), as: {organizer: DENIED, admin: SKIP}},
  {method: "DELETE", route: "/api/admin/hands/[kind]/[resultId]", note: "adminov turnir", params: (i) => ({kind: "finished", resultId: i.adminTournament.hand}), guard: MANAGE, allowed: status(204), as: {organizer: NOT_MINE, admin: SKIP}},
  {method: "DELETE", route: "/api/admin/hands/[kind]/[resultId]", note: "igra koja ne postoji", params: () => ({kind: "ongoing", resultId: NONE}), guard: MANAGE, allowed: refused(404, "Igra ne postoji.")},
  ...scorepad(
    {method: "GET", route: "/api/admin/tables/[roundId]", guard: MANAGE, allowed: status(200)},
    (i) => ({roundId: i.playerTable.round}),
    (t) => ({roundId: t.table})
  ),
  ...scorepad(
    {method: "PATCH", route: "/api/admin/tables/[roundId]", body: INVALID, guard: MANAGE, allowed: status(400)},
    (i) => ({roundId: i.playerTable.round}),
    (t) => ({roundId: t.table})
  ),
  // removing a real table would go through for its owner: the admin is SKIP there
  {method: "DELETE", route: "/api/admin/tables/[roundId]", note: "stol lige", params: (i) => ({roundId: i.playedTable}), guard: MANAGE, allowed: status(204), as: {organizer: DENIED, admin: SKIP}},
  {method: "DELETE", route: "/api/admin/tables/[roundId]", note: "adminov turnir", params: (i) => ({roundId: i.adminTournament.table}), guard: MANAGE, allowed: status(204), as: {organizer: NOT_MINE, admin: SKIP}},
  {method: "DELETE", route: "/api/admin/tables/[roundId]", note: "stol koji ne postoji", params: () => ({roundId: NONE}), guard: MANAGE, allowed: refused(404, "Stol ne postoji.")},
  // Završi meč at a table where no match is being played
  ...scorepad(
    {method: "POST", route: "/api/admin/tables/[roundId]/finish", guard: MANAGE, allowed: refused(404, "Za ovim stolom se trenutno ne igra meč.")},
    (i) => ({roundId: i.playedTable}),
    (t) => ({roundId: t.table})
  ),
  ...scorepad(
    {method: "POST", route: "/api/admin/tables/[roundId]/hands", body: INVALID, guard: MANAGE, allowed: status(400)},
    (i) => ({roundId: i.playerTable.round}),
    (t) => ({roundId: t.table})
  ),
  // Otključaj partiju reads no body (DECISIONS 102), so on a tournament's played table (locked: played out) it would go
  // through for whoever owns it: the admin is SKIP there, and the owners' way through is shown by a league table
  // (refused, unlocking is a tournament's) and a table that isn't there
  {method: "PATCH", route: "/api/admin/tables/[roundId]/unlock", note: "stol lige", params: (i) => ({roundId: i.playerTable.round}), guard: MANAGE, allowed: refused(400, "Otključavanje je za turnirske stolove."), as: {organizer: DENIED}},
  {method: "PATCH", route: "/api/admin/tables/[roundId]/unlock", note: "adminov turnir", params: (i) => ({roundId: i.adminTournament.table}), guard: MANAGE, allowed: status(200), as: {organizer: NOT_MINE, admin: SKIP}},
  {method: "PATCH", route: "/api/admin/tables/[roundId]/unlock", note: "stol koji ne postoji", params: () => ({roundId: NONE}), guard: MANAGE, allowed: refused(404, "Stol ne postoji.")},

  // ---------- Upravljanje ligom: the admin's ----------
  {method: "GET", route: "/api/admin/leagues/[leagueId]/rounds", params: (i) => ({leagueId: i.league}), guard: "admin", allowed: status(200)},
  {method: "DELETE", route: "/api/admin/leagues/[leagueId]/rounds", note: "bez navedenog kola", params: (i) => ({leagueId: i.league}), guard: "admin", allowed: status(400)},
  {method: "POST", route: "/api/admin/leagues/[leagueId]/tables", params: (i) => ({leagueId: i.league}), body: INVALID, guard: "admin", allowed: status(400)},
  // Lokacije (DECISIONS #98): the tournament form picks and adds a place (the organizer too); changing and deleting one is
  // the admin's
  {method: "GET", route: "/api/locations", guard: {can: "location.create"}, allowed: status(200)},
  {method: "POST", route: "/api/locations", body: INVALID, guard: {can: "location.create"}, allowed: status(400)},
  // Karta (Zajednica): the places with coordinates, for anyone
  {method: "GET", route: "/api/locations/map", guard: "public", allowed: status(200)},
  {method: "PATCH", route: "/api/locations/[id]", note: "nije id mjesta", params: () => ({id: "not-an-id"}), body: INVALID, guard: {can: "location.manage"}, allowed: status(404)},
  {method: "DELETE", route: "/api/locations/[id]", note: "nije id mjesta", params: () => ({id: "not-an-id"}), guard: {can: "location.manage"}, allowed: status(404)},
  {method: "GET", route: "/api/leagues", guard: "public", allowed: status(200)},
  {method: "POST", route: "/api/leagues", body: INVALID, guard: "admin", allowed: status(400)},
  {method: "PATCH", route: "/api/leagues/[id]", params: (i) => ({id: i.league}), body: INVALID, guard: "admin", allowed: status(400)},
  {method: "GET", route: "/api/leagues/[id]/arrivals", params: (i) => ({id: i.league}), guard: "admin", allowed: status(200)},
  {method: "GET", route: "/api/leagues/[id]/stats", params: (i) => ({id: i.league}), guard: "user", allowed: status(200)},
  {method: "POST", route: "/api/leagues/[id]/arrivals", params: (i) => ({id: i.league}), body: INVALID, guard: "admin", allowed: status(400)},
  {method: "POST", route: "/api/leagues/[id]/night-list", params: (i) => ({id: i.league}), body: INVALID, guard: "admin", allowed: status(400)},
  {method: "GET", route: "/api/leagues/[id]/create-round-draft", params: (i) => ({id: i.league}), guard: "admin", allowed: status(200)},
  {method: "PUT", route: "/api/leagues/[id]/create-round-draft", params: (i) => ({id: i.league}), body: INVALID, guard: "admin", allowed: status(400)},
  {method: "GET", route: "/api/leagues/[id]/nights", params: (i) => ({id: i.league}), guard: "public", allowed: status(200)},
  {method: "POST", route: "/api/leagues/[id]/nights", params: (i) => ({id: i.league}), body: INVALID, guard: "admin", allowed: status(400)},
  {method: "PATCH", route: "/api/leagues/[id]/nights/[date]", note: "nije datum", params: (i) => ({id: i.league, date: "not-a-date"}), body: INVALID, guard: "admin", allowed: status(400)},
  {method: "DELETE", route: "/api/leagues/[id]/nights/[date]", note: "nije datum", params: (i) => ({id: i.league, date: "not-a-date"}), guard: "admin", allowed: status(400)},
  {method: "POST", route: "/api/leagues/[id]/nights/[date]/approve", note: "nije datum", params: (i) => ({id: i.league, date: "not-a-date"}), guard: "admin", allowed: status(400)},
  {method: "GET", route: "/api/leagues/[id]/nights/[date]/draft", note: "večerašnja Skica", params: (i) => ({id: i.league, date: i.night}), guard: "admin", allowed: status(200)},
  {method: "DELETE", route: "/api/leagues/[id]/nights/[date]/draft", note: "nije datum", params: (i) => ({id: i.league, date: "not-a-date"}), guard: "admin", allowed: status(400)},
  {method: "POST", route: "/api/leagues/[id]/nights/[date]/publish", note: "nije datum", params: (i) => ({id: i.league, date: "not-a-date"}), guard: "admin", allowed: status(400)},
  {method: "GET", route: "/api/leagues/[id]/nights/[date]/selection", note: "nije datum", params: (i) => ({id: i.league, date: "not-a-date"}), guard: "admin", allowed: status(400)},
  // Podjela of a night on two places (DECISIONS #98): the admin's
  {method: "GET", route: "/api/leagues/[id]/nights/[date]/split", note: "večerašnja", params: (i) => ({id: i.league, date: i.night}), guard: "admin", allowed: status(200)},
  {method: "PUT", route: "/api/leagues/[id]/nights/[date]/split", note: "nije datum", params: (i) => ({id: i.league, date: "not-a-date"}), body: INVALID, guard: "admin", allowed: status(400)},
  {method: "GET", route: "/api/leagues/[id]/notes", params: (i) => ({id: i.league}), guard: "admin", allowed: status(200)},
  {method: "PUT", route: "/api/leagues/[id]/notes", params: (i) => ({id: i.league}), body: INVALID, guard: "admin", allowed: status(400)},
  {method: "GET", route: "/api/leagues/[id]/smoking", params: (i) => ({id: i.league}), guard: "admin", allowed: status(200)},
  {method: "GET", route: "/api/leagues/[id]/sponsors", params: (i) => ({id: i.league}), guard: "public", allowed: status(200)},
  {method: "PUT", route: "/api/leagues/[id]/sponsors", params: (i) => ({id: i.league}), body: INVALID, guard: "admin", allowed: status(400)},
  {method: "GET", route: "/api/leagues/[id]/teams", params: (i) => ({id: i.league}), guard: "admin", allowed: status(200)},
  {method: "POST", route: "/api/leagues/[id]/teams", params: (i) => ({id: i.league}), body: INVALID, guard: "admin", allowed: status(400)},
  {method: "PATCH", route: "/api/leagues/[id]/teams/[teamId]", params: (i) => ({id: i.league, teamId: i.otherLeagueTeam}), body: INVALID, guard: "admin", allowed: status(400)},
  {method: "DELETE", route: "/api/leagues/[id]/teams/[teamId]", note: "ekipa koja nije u ligi", params: (i) => ({id: i.league, teamId: NONE}), guard: "admin", allowed: refused(404, "Ekipa nije u ovoj ligi.")},
  {method: "POST", route: "/api/rounds/generate-multiple", body: INVALID, guard: "admin", allowed: status(400)},
  // Odobri / Poništi odobrenje of a round already published: it can't change
  {method: "PATCH", route: "/api/rounds/[id]/approve", note: "objavljena runda", params: (i) => ({id: i.playerTable.round}), guard: "admin", allowed: status(400)},
  {method: "PATCH", route: "/api/rounds/[id]/unapprove", note: "objavljena runda", params: (i) => ({id: i.playerTable.round}), guard: "admin", allowed: status(400)},

  // ---------- the league for the players: a login ----------
  {method: "GET", route: "/api/leagues/[id]/standings", params: (i) => ({id: i.league}), guard: "public", allowed: status(200)},
  {method: "GET", route: "/api/leagues/[id]/daily-standings", params: (i) => ({id: i.league}), query: (i) => `date=${i.night}`, guard: "user", allowed: status(200)},
  {method: "GET", route: "/api/leagues/[id]/round-dates", params: (i) => ({id: i.league}), guard: "user", allowed: status(200)},
  {method: "POST", route: "/api/leagues/[id]/arrival", params: (i) => ({id: i.league}), body: INVALID, guard: "user", allowed: status(400)},
  // Tu smo is a team's own: for a team you don't play in, nobody (the admin's switch is /arrivals)
  {method: "POST", route: "/api/leagues/[id]/arrival", note: "tuđa ekipa", params: (i) => ({id: i.league}), body: (i: Ids) => ({team_id: i.otherLeagueTeam, action: "confirm"}), guard: "user", allowed: refused(404, "Tvoja ekipa nije u ovoj ligi.")},
  {method: "GET", route: "/api/rounds", query: (i) => `round_date=${i.night}&league_id=${i.league}`, guard: "user", allowed: status(200)},
  // without a night, a league or a team it would load every round of every season (#97)
  {method: "GET", route: "/api/rounds", note: "bez filtra", guard: "user", allowed: refused(400, "Kola se traže za večer, ligu ili ekipu.")},
  {method: "GET", route: "/api/rounds/[id]", note: "objavljen stol", params: (i) => ({id: i.playerTable.round}), guard: "user", allowed: status(200)},
  // a round not published yet is the admin's alone (Upravljanje ligom · Skica); anyone else: as if it weren't there
  {method: "GET", route: "/api/rounds/[id]", note: "stol iz Skice", params: (i) => ({id: i.draftTable}), guard: "user", allowed: refused(404, "Runda ne postoji."), as: {admin: status(200)}},
  {method: "GET", route: "/api/rounds/[id]/matches", note: "objavljen stol", params: (i) => ({id: i.playerTable.round}), guard: "user", allowed: status(200)},
  {method: "GET", route: "/api/rounds/[id]/matches", note: "stol iz Skice", params: (i) => ({id: i.draftTable}), guard: "user", allowed: refused(404, "Runda ne postoji."), as: {admin: status(200)}},
  {method: "GET", route: "/api/rounds/[id]/overview", note: "objavljen stol", params: (i) => ({id: i.playerTable.round}), guard: "user", allowed: status(200)},
  {method: "GET", route: "/api/rounds/[id]/overview", note: "stol iz Skice", params: (i) => ({id: i.draftTable}), guard: "user", allowed: refused(404, "Stol ne postoji."), as: {admin: status(200)}},
  // the round the player plays now; the organizer and the admin play at no table tonight
  {method: "GET", route: "/api/rounds/open", guard: "user", allowed: refused(404, "Trenutno nemaš otvorenu rundu."), as: {player: status(200)}},
  {method: "GET", route: "/api/schedule", guard: "user", allowed: status(200)},
  {method: "GET", route: "/api/schedule/places", guard: "user", allowed: status(200)},
  {method: "GET", route: "/api/ratings", guard: "user", allowed: status(200)},
  {method: "GET", route: "/api/ratings/[playerId]", params: (i) => ({playerId: i.partner}), guard: "user", allowed: status(200)},

  // ---------- at the table: the round's players (canPlayRound), and the admin ----------
  // Tko igra: the players of the table and the admin
  {method: "GET", route: "/api/rounds/[id]/lineup", note: "igračev stol", params: (i) => ({id: i.playerTable.round}), guard: "user", allowed: status(200), as: {organizer: NOT_MY_ROUND}},
  {method: "GET", route: "/api/rounds/[id]/lineup", note: "tuđi stol", params: (i) => ({id: i.otherTable.round}), guard: "user", allowed: status(200), as: {player: NOT_MY_ROUND, organizer: NOT_MY_ROUND}},
  // the organizer runs their own tournament's tables as the admin does (#86; #83, fixed by f0a8b44), a finished one too
  // (the world's only table of the organizer's): canPlayRound, lineupVisible and saveLineup let them past
  {
    method: "GET",
    route: "/api/rounds/[id]/lineup",
    note: "završen stol organizatorova turnira",
    params: (i) => ({id: i.ownTournament.table}),
    guard: "user",
    allowed: status(200),
    as: {player: NOT_MY_ROUND},
  },
  {method: "PUT", route: "/api/rounds/[id]/lineup", note: "igračev stol", params: (i) => ({id: i.playerTable.round}), body: INVALID, guard: "user", allowed: status(400), as: {organizer: NOT_MY_ROUND}},
  {method: "PUT", route: "/api/rounds/[id]/lineup", note: "tuđi stol", params: (i) => ({id: i.otherTable.round}), body: INVALID, guard: "user", allowed: status(400), as: {player: NOT_MY_ROUND, organizer: NOT_MY_ROUND}},
  // as above, Potvrdi i počni. INVALID fails before saveLineup, so this row sees canPlayRound alone
  {
    method: "PUT",
    route: "/api/rounds/[id]/lineup",
    note: "završen stol organizatorova turnira",
    params: (i) => ({id: i.ownTournament.table}),
    body: INVALID,
    guard: "user",
    allowed: status(400),
    as: {player: NOT_MY_ROUND},
  },
  {method: "POST", route: "/api/rounds/[id]/attendance", params: (i) => ({id: i.playerTable.round}), body: INVALID, guard: "user", allowed: status(400)},
  // Jesu li … za stolom? is the question of the table's players alone, the admin's neither (they have Uredi ishod):
  // refused before anything is written
  {method: "POST", route: "/api/rounds/[id]/attendance", note: "stol tuđeg turnira", params: (i) => ({id: i.adminTournament.table}), body: {answer: "PRESENT"}, guard: "user", allowed: refused(400, "Ovo pitanje je za igrače tog stola.")},
  // a valid match, hand or table of someone else's round: refused to the player and the organizer; the admin's would
  // go through (Završi meč, a hand saved, a match started), so the admin is SKIP there
  {method: "POST", route: "/api/ongoing-matches", body: INVALID, guard: "user", allowed: status(400)},
  {method: "POST", route: "/api/ongoing-matches", note: "tuđi stol", body: (i: Ids) => ({round_id: i.otherTable.round, score_threshold: 1001}), guard: "user", allowed: NOT_MY_ROUND, as: {admin: SKIP}},
  // a match and its hands only to who may play its table, as Tko igra above: its two teams' players and the admin (#88)
  {method: "GET", route: "/api/ongoing-matches/[id]", note: "igračev stol", params: (i) => ({id: i.playerTable.match}), guard: "user", allowed: status(200), as: {organizer: NOT_MY_ROUND}},
  {method: "GET", route: "/api/ongoing-matches/[id]", note: "tuđi stol", params: (i) => ({id: i.otherTable.match}), guard: "user", allowed: status(200), as: {player: NOT_MY_ROUND, organizer: NOT_MY_ROUND}},
  {method: "POST", route: "/api/ongoing-bela-result", body: INVALID, guard: "user", allowed: status(400)},
  {method: "POST", route: "/api/ongoing-bela-result", note: "tuđi stol", body: (i: Ids) => hand(i.otherTable.match), guard: "user", allowed: NOT_MY_ROUND, as: {admin: SKIP}},
  {method: "GET", route: "/api/ongoing-bela-result/[id]", params: (i) => ({id: i.playerTable.hand}), guard: "user", allowed: status(200)},
  {method: "PUT", route: "/api/ongoing-bela-result/[id]", params: (i) => ({id: i.playerTable.hand}), body: INVALID, guard: "user", allowed: status(400)},
  {method: "PUT", route: "/api/ongoing-bela-result/[id]", note: "tuđi stol", params: (i) => ({id: i.otherTable.hand}), body: (i: Ids) => hand(i.otherTable.match), guard: "user", allowed: NOT_MY_ROUND, as: {admin: SKIP}},
  {method: "POST", route: "/api/matches", body: INVALID, guard: "user", allowed: status(400)},
  {method: "POST", route: "/api/matches", note: "tuđi stol", body: (i: Ids) => i.otherTable.match, guard: "user", allowed: NOT_MY_ROUND, as: {admin: SKIP}},

  // ---------- tournaments: the admin's Upravljanje turnirom, and the organizer's own (tournament.manage.own) ----------
  {method: "GET", route: "/api/admin/tournaments", guard: MANAGE, allowed: status(200)},
  {method: "POST", route: "/api/admin/tournaments", body: INVALID, guard: {can: "tournament.create"}, allowed: status(400)},
  ...ownership({method: "GET", route: "/api/admin/tournaments/[id]", guard: MANAGE, allowed: status(200)}, (t) => ({id: t.id})),
  ...ownership({method: "PATCH", route: "/api/admin/tournaments/[id]", body: INVALID, guard: MANAGE, allowed: status(400)}, (t) => ({id: t.id})),
  // Obriši turnir is the admin's alone, the organizer's own tournament too (as Otkaži); a started one can't go
  {method: "DELETE", route: "/api/admin/tournaments/[id]", note: "adminov turnir, počeo", params: (i) => ({id: i.adminTournament.id}), guard: "admin", allowed: status(400)},
  {method: "DELETE", route: "/api/admin/tournaments/[id]", note: "organizatorov turnir, počeo", params: (i) => ({id: i.ownTournament.id}), guard: "admin", allowed: status(400)},
  // Otkaži a started tournament: refused; Vrati turnir one that isn't cancelled: nothing to do
  {method: "POST", route: "/api/admin/tournaments/[id]/cancel", note: "adminov turnir", params: (i) => ({id: i.adminTournament.id}), guard: CANCEL, allowed: refused(400, "Turnir je već počeo i ne može se otkazati.")},
  {method: "POST", route: "/api/admin/tournaments/[id]/cancel", note: "organizatorov turnir", params: (i) => ({id: i.ownTournament.id}), guard: CANCEL, allowed: refused(400, "Turnir je već počeo i ne može se otkazati.")},
  {method: "DELETE", route: "/api/admin/tournaments/[id]/cancel", note: "adminov turnir", params: (i) => ({id: i.adminTournament.id}), guard: CANCEL, allowed: status(200)},
  {method: "DELETE", route: "/api/admin/tournaments/[id]/cancel", note: "organizatorov turnir", params: (i) => ({id: i.ownTournament.id}), guard: CANCEL, allowed: status(200)},
  ...ownership({method: "GET", route: "/api/admin/tournaments/[id]/candidates", guard: MANAGE, allowed: status(200)}, (t) => ({id: t.id})),
  ...ownership({method: "POST", route: "/api/admin/tournaments/[id]/kola", body: INVALID, guard: MANAGE, allowed: status(400)}, (t) => ({id: t.id})),
  // Kolo 99: Dodaj kolo refuses it (not the next one), Obriši kolo finds nothing, Objavi kolo has no Skica of it
  ...ownership({method: "PUT", route: "/api/admin/tournaments/[id]/kola/[n]", guard: MANAGE, allowed: status(400)}, (t) => ({id: t.id, n: 99})),
  ...ownership({method: "DELETE", route: "/api/admin/tournaments/[id]/kola/[n]", guard: MANAGE, allowed: status(200)}, (t) => ({id: t.id, n: 99})),
  ...ownership({method: "POST", route: "/api/admin/tournaments/[id]/kola/[n]/publish", guard: MANAGE, allowed: refused(404, "Skica tog kola ne postoji.")}, (t) => ({id: t.id, n: 99})),
  ...ownership({method: "POST", route: "/api/admin/tournaments/[id]/kola/[n]/tables", body: INVALID, guard: MANAGE, allowed: status(400)}, (t) => ({id: t.id, n: 1})),
  ...ownership({method: "PATCH", route: "/api/admin/tournaments/[id]/registrations", body: INVALID, guard: MANAGE, allowed: status(400)}, (t) => ({id: t.id})),
  ...ownership({method: "POST", route: "/api/admin/tournaments/[id]/tables/[tableId]/outcome", body: INVALID, guard: MANAGE, allowed: status(400)}, (t) => ({id: t.id, tableId: t.table})),
  ...ownership({method: "POST", route: "/api/admin/tournaments/[id]/tables/[tableId]/restore", guard: MANAGE, allowed: refused(404, "Stol ne postoji.")}, (t) => ({id: t.id, tableId: NONE})),
  // a finished tournament's sign-ups and waiting list stay as they were (refuseIfFinished)
  ...ownership({method: "POST", route: "/api/admin/tournaments/[id]/teams", body: INVALID, guard: MANAGE, allowed: refused(400, "Turnir je završen: prijave i lista čekanja se više ne mijenjaju.")}, (t) => ({id: t.id})),
  ...ownership({method: "PATCH", route: "/api/admin/tournaments/[id]/teams/[teamId]", body: INVALID, guard: MANAGE, allowed: refused(400, "Turnir je završen: prijave i lista čekanja se više ne mijenjaju.")}, (t) => ({id: t.id, teamId: t.team})),
  ...ownership({method: "DELETE", route: "/api/admin/tournaments/[id]/teams/[teamId]", guard: MANAGE, allowed: refused(400, "Turnir je završen: prijave i lista čekanja se više ne mijenjaju.")}, (t) => ({id: t.id, teamId: t.team})),
  // Makni ekipu on the organizer's own tournament before its start, which DECISIONS #86 gives them (sign-ups; #84)
  {
    method: "DELETE",
    route: "/api/admin/tournaments/[id]/teams/[teamId]",
    note: "organizatorov turnir prije početka",
    params: (i) => ({id: i.upcomingOwnTournament.id, teamId: i.upcomingOwnTournament.team}),
    guard: MANAGE,
    allowed: status(200),
    // the admin's would take the team out too
    as: {admin: SKIP},
    // the team is out: back in, as it was, and no longer among Obrisane prijave (DECISIONS 148)
    keep: async (db, i) => {
      const key = {tournament_id_team_id: {tournament_id: i.upcomingOwnTournament.id, team_id: i.upcomingOwnTournament.team}};
      const entry = await db.tournamentTeam.findUniqueOrThrow({where: key});
      return async () => {
        if (!(await db.tournamentTeam.findUnique({where: key}))) await db.tournamentTeam.create({data: entry});
        await db.tournamentRemovedEntry.deleteMany({where: {tournament_id: i.upcomingOwnTournament.id, team_id: i.upcomingOwnTournament.team}});
      };
    },
  },
  ...ownership({method: "POST", route: "/api/admin/tournaments/[id]/teams/[teamId]/admit", guard: MANAGE, allowed: refused(400, "Turnir je završen: prijave i lista čekanja se više ne mijenjaju.")}, (t) => ({id: t.id, teamId: t.team})),

  // ---------- tournaments for the players ----------
  {method: "GET", route: "/api/tournaments", guard: "public", allowed: status(200)},
  {method: "GET", route: "/api/tournaments/[id]", params: (i) => ({id: i.adminTournament.id}), guard: "public", allowed: status(200)},
  {method: "GET", route: "/api/tournaments/[id]/stats", params: (i) => ({id: i.adminTournament.id}), guard: "user", allowed: status(200)},
  {method: "GET", route: "/api/tournaments/[id]/results", params: (i) => ({id: i.adminTournament.id}), guard: "public", allowed: status(200)},
  {method: "GET", route: "/api/tournaments/attention", guard: "user", allowed: status(200)},
  {method: "POST", route: "/api/tournaments/[id]/arrival", params: (i) => ({id: i.openTournament.id}), body: INVALID, guard: "user", allowed: status(400)},
  {method: "POST", route: "/api/tournaments/[id]/registrations", params: (i) => ({id: i.openTournament.id}), body: INVALID, guard: "user", allowed: status(400)},
  {method: "DELETE", route: "/api/tournaments/[id]/registrations/[teamId]", note: "turnir koji je počeo", params: (i) => ({id: i.adminTournament.id, teamId: i.adminTournament.team}), guard: "user", allowed: refused(400, "Turnir je već počeo.")},
  // Odjavi se s turnira is a team's own; the admin's would sign the team off (it is Makni ekipu for them)
  {method: "DELETE", route: "/api/tournaments/[id]/registrations/[teamId]", note: "tuđa ekipa", params: (i) => ({id: i.openTournament.id, teamId: i.openTournament.team}), guard: "user", allowed: refused(400, "Možeš odjaviti samo ekipu u kojoj igraš."), as: {admin: SKIP}},

  // ---------- Bela blok (REDESIGN_PLAN.md package 5): a logged-in player's serije, partije and teams; the result pages and
  // Izreka dana are public; Izreke are the admin's. Nobody in this world has a Blok serija, so a partija or a Mi · Vi
  // to change isn't there (404) and a body fails validation (400) ----------
  {method: "GET", route: "/api/blok/series", guard: "user", allowed: status(200)},
  {method: "POST", route: "/api/blok/series", body: INVALID, guard: "user", allowed: status(400)},
  {method: "POST", route: "/api/blok/series/[id]/games", params: () => ({id: NONE}), body: INVALID, guard: "user", allowed: status(400)},
  {method: "GET", route: "/api/blok/games/[id]", params: () => ({id: NONE}), guard: "user", allowed: refused(404, "Partija ne postoji.")},
  {method: "POST", route: "/api/blok/games/[id]/hands", params: () => ({id: NONE}), body: INVALID, guard: "user", allowed: status(400)},
  {method: "POST", route: "/api/blok/games/[id]/finish", params: () => ({id: NONE}), guard: "user", allowed: refused(404, "Partija ne postoji.")},
  {method: "PUT", route: "/api/blok/games/[id]/dealer", params: () => ({id: NONE}), body: INVALID, guard: "user", allowed: status(400)},
  {method: "PUT", route: "/api/blok/hands/[id]", params: () => ({id: NONE}), body: INVALID, guard: "user", allowed: status(400)},
  {method: "GET", route: "/api/blok/mi-vi", guard: "user", allowed: status(200)},
  {method: "POST", route: "/api/blok/mi-vi", body: INVALID, guard: "user", allowed: status(400)},
  {method: "POST", route: "/api/blok/mi-vi/restart", guard: "user", allowed: refused(404, "Još nemaš Mi · Vi.")},
  {method: "POST", route: "/api/blok/mi-vi/next", guard: "user", allowed: refused(404, "Još nemaš Mi · Vi.")},
  {method: "POST", route: "/api/blok/mi-vi/import", body: INVALID, guard: "user", allowed: status(400)},
  {method: "GET", route: "/api/blok/teams", guard: "user", allowed: status(200)},
  {method: "POST", route: "/api/blok/teams", body: INVALID, guard: "user", allowed: status(400)},
  {method: "GET", route: "/api/blok/lineup", note: "bez ekipa", guard: "user", allowed: refused(404, "Ekipa ne postoji.")},
  {method: "GET", route: "/api/blok/history", guard: "user", allowed: status(200)},
  {method: "GET", route: "/api/blok/public/games/[publicId]", params: () => ({publicId: NONE}), guard: "public", allowed: refused(404, "Partija ne postoji.")},
  {method: "GET", route: "/api/blok/public/series/[publicId]", params: () => ({publicId: NONE}), guard: "public", allowed: refused(404, "Serija ne postoji.")},
  {method: "GET", route: "/api/sayings/today", guard: "public", allowed: status(200)},
  {method: "POST", route: "/api/sayings", body: INVALID, guard: "user", allowed: status(400)},
  {method: "GET", route: "/api/admin/sayings", guard: {can: "saying.manage"}, allowed: status(200)},
  {method: "PATCH", route: "/api/admin/sayings/[id]", params: () => ({id: NONE}), body: INVALID, guard: {can: "saying.manage"}, allowed: status(400)},

  // ---------- teams: Nova ekipa and its players for the admin and the organizer (team.create, team.edit) ----------
  {method: "GET", route: "/api/teams", guard: "user", allowed: status(200)},
  {method: "POST", route: "/api/teams", body: INVALID, guard: {can: "team.create"}, allowed: status(400)},
  {method: "GET", route: "/api/teams/[id]", params: (i) => ({id: i.playerTeam.id}), guard: "user", allowed: status(200)},
  {method: "PATCH", route: "/api/teams/[id]", params: (i) => ({id: i.playerTeam.id}), body: INVALID, guard: "user", allowed: status(400)},
  // renaming is team.edit (to the name it has: nothing changes)
  {method: "PATCH", route: "/api/teams/[id]", note: "preimenovanje u isto ime", params: (i) => ({id: i.playerTeam.id}), body: (i: Ids) => ({team_name: i.playerTeam.name}), guard: "user", allowed: status(200), as: {player: refused(403, "Ime ekipe mijenja admin.")}, keep: keepTeam((i) => i.playerTeam.id)},
  // Zabrani novu sliku is team.moderate, the admin's alone (to what it is: nothing changes)
  {method: "PATCH", route: "/api/teams/[id]", note: "Zabrani novu sliku", params: (i) => ({id: i.playerTeam.id}), body: {photo_blocked: false}, guard: "user", allowed: refused(403, "Samo admin može zabraniti sliku."), as: {admin: status(200)}, keep: keepTeam((i) => i.playerTeam.id)},
  // who sees the photo is the team's players' choice, not the admin's (to what it is: nothing changes)
  {method: "PATCH", route: "/api/teams/[id]", note: "tko vidi sliku", params: (i) => ({id: i.playerTeam.id}), body: {photo_visibility: "ALL"}, guard: "user", allowed: refused(403, "Tko vidi sliku ekipe biraju njezini igrači."), as: {player: status(200)}, keep: keepTeam((i) => i.playerTeam.id)},
  {method: "DELETE", route: "/api/teams/[id]", note: "ekipa koja je igrala", params: (i) => ({id: i.playerTeam.id}), guard: "admin", allowed: status(400)},
  {method: "GET", route: "/api/teams/[id]/overview", params: (i) => ({id: i.playerTeam.id}), guard: "user", allowed: status(200)},
  {method: "GET", route: "/api/teams/[id]/history", params: (i) => ({id: i.playerTeam.id}), guard: "user", allowed: status(200)},
  {method: "GET", route: "/api/teams/[id]/stats", params: (i) => ({id: i.playerTeam.id}), guard: "user", allowed: status(200)},
  {method: "GET", route: "/api/teams/[id]/achievements", params: (i) => ({id: i.playerTeam.id}), guard: "user", allowed: status(200)},
  {method: "GET", route: "/api/stats/hall", guard: "user", allowed: status(200)},
  {method: "GET", route: "/api/stats/postoci", guard: "user", allowed: status(200)},
  // a player adds a teammate to their own team (REDESIGN_PLAN.md answer 16), not to another team
  {method: "POST", route: "/api/teams/[id]/players", params: (i) => ({id: i.playerTeam.id}), body: INVALID, guard: "user", allowed: status(400)},
  {method: "POST", route: "/api/teams/[id]/players", note: "tuđa ekipa", params: (i) => ({id: i.bannedTeam}), body: INVALID, guard: "user", allowed: status(400), as: {player: refused(403, "Igrače u ekipu dodaju njezini igrači.")}},
  // an admin or organizer takes anyone out of a team (team.edit), a player only themselves: Izađi iz ekipe (#119)
  {method: "DELETE", route: "/api/teams/[id]/players/[playerId]", note: "igrač koji nije u ekipi", params: (i) => ({id: i.playerTeam.id, playerId: NONE}), guard: "user", allowed: refused(404, "Igrač nije u ovoj ekipi."), as: {player: DENIED}},
  {method: "DELETE", route: "/api/teams/[id]/players/[playerId]", note: "sebe iz ekipe u kojoj nije", params: (i, me) => ({id: i.bannedTeam, playerId: me}), guard: "user", allowed: refused(404, "Igrač nije u ovoj ekipi.")},
  {method: "GET", route: "/api/teams/[id]/photo", params: (i) => ({id: i.teamPhotoForAll}), guard: "user", allowed: status(200)},
  // a team's photo is set by its players alone, the admin included
  {method: "PUT", route: "/api/teams/[id]/photo", params: (i) => ({id: i.playerTeam.id}), body: INVALID, guard: "user", allowed: refused(403, "Sliku ekipe mogu mijenjati samo njezini igrači."), as: {player: status(400)}},
  // …and removed by them or the admin (a team without a photo: nothing to remove, but who did it is written down)
  {
    method: "DELETE",
    route: "/api/teams/[id]/photo",
    note: "ekipa bez slike",
    params: (i) => ({id: i.playerTeam.id}),
    guard: "user",
    allowed: status(200),
    as: {organizer: refused(403, "Sliku ekipe mogu mijenjati samo njezini igrači.")},
    keep: keepTeam((i) => i.playerTeam.id),
  },

  // ---------- players: Igrači for the admin and the organizer (player.directory); a profile is its player's ----------
  {method: "GET", route: "/api/admin/players", guard: {can: "player.directory"}, allowed: status(200)},
  {method: "PATCH", route: "/api/admin/players/[id]", params: (i) => ({id: i.partner}), body: INVALID, guard: "admin", allowed: status(400)},
  {method: "DELETE", route: "/api/admin/players/[id]", note: "igrač koji ne postoji", params: () => ({id: NONE}), guard: "admin", allowed: refused(404, "Igrač ne postoji.")},
  {method: "PATCH", route: "/api/admin/players/[id]/active", params: (i) => ({id: i.partner}), body: INVALID, guard: "admin", allowed: status(400)},
  {method: "GET", route: "/api/players", guard: "user", allowed: status(200)},
  {method: "GET", route: "/api/players/search", query: "q=an", guard: "user", allowed: status(200)},
  {method: "GET", route: "/api/players/[id]", params: (i) => ({id: i.partner}), guard: "user", allowed: status(200)},
  {method: "PATCH", route: "/api/players/[id]", note: "svoj profil", params: (_, me) => ({id: me}), body: INVALID, guard: "user", allowed: status(400)},
  // someone else's profile: the admin's alone
  {method: "PATCH", route: "/api/players/[id]", note: "tuđi profil", params: (i) => ({id: i.partner}), body: INVALID, guard: "user", allowed: refused(403, "Možeš mijenjati samo svoj profil."), as: {admin: status(400)}},
  // Zabrani novu sliku is the admin's (on their own profile, to what it is: nothing changes)
  {method: "PATCH", route: "/api/players/[id]", note: "Zabrani novu sliku na svom profilu", params: (_, me) => ({id: me}), body: {photo_blocked: false}, guard: "user", allowed: refused(403, "Samo admin može zabraniti sliku."), as: {admin: status(200)}, keep: keepPlayer((i) => i.me.admin)},
  // who sees the photo is the player's own choice, not the admin's
  {method: "PATCH", route: "/api/players/[id]", note: "tko vidi tuđu sliku", params: (i) => ({id: i.partner}), body: {photo_visibility: "ALL"}, guard: "user", allowed: refused(403, "Možeš mijenjati samo svoj profil."), as: {admin: refused(403, "Tko vidi sliku bira sam igrač.")}},
  {method: "GET", route: "/api/players/[id]/overview", params: (i) => ({id: i.partner}), guard: "user", allowed: status(200)},
  {method: "GET", route: "/api/players/[id]/photo", note: "slika za sve", params: (i) => ({id: i.photoForAll}), guard: "user", allowed: status(200)},
  // a photo for teammates: the player and the admin see it, the organizer (no teammate) gets no photo
  {method: "GET", route: "/api/players/[id]/photo", note: "slika za suigrače", params: (i) => ({id: i.photoForTeammates}), guard: "user", allowed: status(200), as: {organizer: status(404)}},
  {method: "PUT", route: "/api/players/[id]/photo", note: "svoja", params: (_, me) => ({id: me}), body: INVALID, guard: "user", allowed: status(400)},
  // only the player sets their photo, the admin included
  {method: "PUT", route: "/api/players/[id]/photo", note: "tuđa", params: (i) => ({id: i.partner}), body: INVALID, guard: "user", allowed: refused(403, "Sliku može postaviti samo igrač na svom profilu.")},
  // …and the player or the admin removes it (a player without a photo: nothing to remove)
  {method: "DELETE", route: "/api/players/[id]/photo", note: "tuđa, bez slike", params: (i) => ({id: i.partner}), guard: "user", allowed: refused(403, "Sliku može postaviti samo igrač na svom profilu."), as: {admin: status(200)}, keep: keepPlayer((i) => i.partner)},
  {method: "GET", route: "/api/players/me/google-photo", note: "bez Google slike", guard: "user", allowed: status(404)},
  // who is logged in: the route answers nobody itself, 401 {user: null} without a message (the app then shows Prijava)
  {method: "GET", route: "/api/auth/me", guard: "public", allowed: status(200), as: {guest: status(401)}},

  // ---------- Sponzori: the admin's; the logos are public ----------
  {method: "GET", route: "/api/admin/sponsors", guard: "admin", allowed: status(200)},
  {method: "POST", route: "/api/admin/sponsors", body: INVALID, guard: "admin", allowed: status(400)},
  {method: "PATCH", route: "/api/admin/sponsors/[id]", params: (i) => ({id: i.sponsor}), body: INVALID, guard: "admin", allowed: status(400)},
  {method: "DELETE", route: "/api/admin/sponsors/[id]", note: "sponzor koji ne postoji", params: () => ({id: NONE}), guard: "admin", allowed: status(404)},
  {method: "GET", route: "/api/sponsors/[id]/logo", params: (i) => ({id: i.sponsor}), guard: "public", allowed: status(200)},
  {method: "POST", route: "/api/sponsors/events", body: INVALID, guard: "user", allowed: status(400)},

  // ---------- Burza: ads are public, an ad is its author's; the admin closes anyone's ----------
  {method: "GET", route: "/api/burza", guard: "public", allowed: status(200)},
  {method: "POST", route: "/api/burza", body: INVALID, guard: "user", allowed: status(400)},
  {method: "GET", route: "/api/burza/[id]", params: (i) => ({id: i.openAd}), guard: "public", allowed: status(200)},
  {method: "PATCH", route: "/api/burza/[id]", params: (i) => ({id: i.closedAd}), body: INVALID, guard: "user", allowed: status(400)},
  // Zatvori someone else's ad: the admin may (one already closed: nothing changes)
  {method: "PATCH", route: "/api/burza/[id]", note: "tuđi zatvoreni oglas", params: (i) => ({id: i.closedAd}), body: {closed: true}, guard: "user", allowed: refused(403, "Možeš zatvoriti samo svoj oglas."), as: {admin: status(200)}},
  {method: "POST", route: "/api/burza/[id]/repost", params: (i) => ({id: i.closedAd}), body: INVALID, guard: "user", allowed: status(400)},
  // Objavi ponovno is the author's alone, the admin included
  {method: "POST", route: "/api/burza/[id]/repost", note: "tuđi zatvoreni oglas", params: (i) => ({id: i.closedAd}), body: {}, guard: "user", allowed: refused(403, "Možeš ponovno objaviti samo svoj oglas.")},
  {method: "GET", route: "/api/burza/mine", guard: "user", allowed: status(200)},
  {method: "GET", route: "/api/burza/availability", guard: "user", allowed: status(200)},

  // ---------- Knjiga žalbi (DECISIONS 167): a player's own complaints; every player's are complaint.manage, the admin's ----------
  // the world has no complaint (each complaint spec writes its own), so the rows aim at one that isn't there: someone
  // else's complaint answers a player the same, "Žalba ne postoji.", and nothing is written. Whose complaint is read is
  // the db test zalbe's and the zalbe specs'
  {method: "GET", route: "/api/zalbe", guard: "user", allowed: status(200)},
  {method: "POST", route: "/api/zalbe", body: INVALID, guard: "user", allowed: status(400)},
  {method: "GET", route: "/api/zalbe/[id]", note: "žalba koja ne postoji", params: () => ({id: NONE}), guard: "user", allowed: refused(404, "Žalba ne postoji.")},
  // a valid message: the complaint is looked up, and isn't there, before anything is written
  {method: "POST", route: "/api/zalbe/[id]/poruke", note: "žalba koja ne postoji", params: () => ({id: NONE}), body: {text: "Kad je sljedeća večer?"}, guard: "user", allowed: refused(404, "Žalba ne postoji.")},
  {method: "GET", route: "/api/admin/zalbe", guard: {can: "complaint.manage"}, allowed: status(200)},
  {method: "PATCH", route: "/api/admin/zalbe/[id]", note: "žalba koja ne postoji", params: () => ({id: NONE}), body: {status: "RESOLVED"}, guard: {can: "complaint.manage"}, allowed: refused(404, "Žalba ne postoji.")},

  // ---------- the session itself, and the clock ----------
  {method: "POST", route: "/api/login", note: "ništa upisano", body: INVALID, guard: "public", allowed: refused(400, "Upiši korisničko ime i lozinku.")},
  // ends this row's own session only (every test logs its roles in afresh)
  {method: "POST", route: "/api/logout", guard: "public", allowed: status(200)},
  {method: "POST", route: "/api/signup", body: INVALID, guard: "public", allowed: status(400)},
  // the scheduler's secret, not a role: no session gets in, the admin's neither
  {method: "GET", route: "/api/cron/tick", note: "bez tajne crona", guard: "cron", allowed: status(200)},
];

// Handlers with no row, and why
const UNCOVERED: Record<string, string> = {
  "GET /api/auth/[...nextauth]": "NextAuth's own (Google sign-in), no role; under next start without AUTH_TRUST_HOST every /api/auth/* answers 500 UntrustedHost",
  "POST /api/auth/[...nextauth]": "the same",
};

// A row's name says the route, whom its guard lets through, and which piece of the world it aims at
const title = (row: Row) => `${row.method} ${row.route} · ${guardLabel(row.guard)}${row.note ? ` · ${row.note}` : ""}`;
// the test of a bug's role alone
const bugTitle = (row: Row) => `${title(row)} · ${ROLE_NAME[row.bug!.role]}`;
// how a test's name says the role
const ROLE_NAME: Record<Role, string> = {guest: "gost", player: "igrač", organizer: "organizator", admin: "admin"};

type Fixtures = Parameters<Parameters<typeof test>[2]>[0];

// What the roles expect and what they got. Every call, the logins and the row's keep/restore happen here, before
// anything is asserted: test.fail() on a bug's test then covers the bug's wrong answer alone, and a failed login or a
// lost connection stays red.
async function answers(row: Row, roles: Role[], {api, db, ids}: Pick<Fixtures, "api" | "db" | "ids">) {
  const want: Record<string, unknown> = {};
  const got: Record<string, string> = {};
  const restore = await row.keep?.(db, ids);
  try {
    for (const role of roles) {
      const outcome = expected(row, role, ids.roleOf);
      if (outcome === SKIP) continue;
      want[role] = matcher(outcome);
      got[role] = describe(await call(await api(role), row, ids, ids.me[role]));
    }
  } finally {
    await restore?.();
  }
  return {want, got, url: urlOf(row, ids, ids.me.player)};
}

for (const row of ROWS) {
  // the roles the app answers as it should: an ordinary test, whatever a bug does to another role of the row
  test(title(row), async ({api, db, ids}) => {
    const {want, got, url} = await answers(row, ROLES.filter((role) => role !== row.bug?.role), {api, db, ids});
    expect(got, `${row.method} ${url}: what each role got`).toEqual(want);
  });
  if (row.bug) {
    const bug = row.bug;
    test(bugTitle(row), async ({api, db, ids}) => {
      const {want, got, url} = await answers(row, [bug.role], {api, db, ids});
      // BUG: the row's `bug` line, which starts with its issue (#N)
      test.fail(true, bug.text);
      expect(got, `${row.method} ${url}: what the ${bug.role} got`).toEqual(want);
    });
  }
}

test("/api/auth/me kaže svakoj roli što joj mapa ovlasti dopušta", async ({api, ids}) => {
  for (const role of ["player", "organizer", "admin"] as const) {
    const res = await (await api(role)).get("/api/auth/me");
    expect(res.status(), role).toBe(200);
    const {user} = (await res.json()) as {user: {id: number; role: string; can: string[]}};
    expect({id: user.id, role: user.role, can: user.can}, role).toEqual({id: ids.me[role], role: ids.roleOf[role], can: capabilitiesOf({player_role: ids.roleOf[role]})});
  }
});

test("svaki handler u src/app/api ima redak u tablici, a svaki redak handler", () => {
  const handlers = appHandlers();
  const rows = new Set(ROWS.map((r) => `${r.method} ${r.route}`));
  expect(handlers.length, "the scan found no handlers").toBeGreaterThan(100);
  expect(handlers.filter((h) => !rows.has(h) && !(h in UNCOVERED)), "handlers without a row").toEqual([]);
  expect([...rows, ...Object.keys(UNCOVERED)].filter((r) => !handlers.includes(r)), "rows for no handler").toEqual([]);
  const titles = [...ROWS.map(title), ...ROWS.filter((r) => r.bug).map(bugTitle)];
  expect(titles.filter((t, n) => titles.indexOf(t) !== n), "rows with the same name").toEqual([]);
});
