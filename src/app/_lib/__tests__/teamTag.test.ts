import assert from "node:assert/strict";
import {test} from "node:test";
import {arrivalAction, arrivalStatus, awayPickNote, awayPicks, awayTag, pairOrder, pairSub, teamTag} from "@/app/_lib/ui/teamTag";

// The tag beside a team's name on the admin's lists: Zabrana, else Neaktivna; a ban wins when both hold (DECISIONS
// 145). Every night asks for the arrival (DECISIONS 146): Dolazak says it, and one button walks it on.

test("a banned team carries Zabrana with its last day, or trajno, in red", () => {
  assert.equal(teamTag({ban: {until: "2027-01-08", player: null}})?.label, "Zabrana · 8. 1.");
  assert.equal(teamTag({ban: {until: null, player: null}})?.label, "Zabrana · trajno");
  assert.equal(teamTag({ban: {until: null, player: null}})?.tone, "red");
});

test("an inactive league team carries Neaktivna, in grey", () => {
  const tag = teamTag({inactive: true});
  assert.equal(tag?.label, "Neaktivna");
  assert.equal(tag?.tone, "muted");
});

test("a team both banned and inactive shows only the ban", () => {
  assert.equal(teamTag({ban: {until: "2027-01-08", player: "Ana Horvat"}, inactive: true})?.label, "Zabrana · 8. 1.");
});

test("a player's ban names the player when the tag is hovered", () => {
  assert.match(teamTag({ban: {until: null, player: "Ana Horvat"}})!.title, /Ana Horvat/);
});

test("an active team without a ban carries no tag", () => {
  assert.equal(teamTag({}), null);
  assert.equal(teamTag({ban: null, inactive: false}), null);
});

// 18:42 UTC is 19:42 in Zagreb in December
const came = {here: true, arrived_at: "2026-12-11T18:42:00.000Z", by: "Ana Horvat", by_admin: false, left_at: null, left_by_admin: false};
const left = {...came, here: false, left_at: "2026-12-11T21:10:00.000Z"};

test("Dolazak: Tu with the time it came, Otišla with the time it left, else Nije potvrdila", () => {
  assert.deepEqual([arrivalStatus(came).state, arrivalStatus(came).label], ["here", "Tu · 19:42"]);
  assert.deepEqual([arrivalStatus(left).state, arrivalStatus(left).label], ["left", "Otišla · 22:10"]);
  assert.deepEqual([arrivalStatus(undefined).state, arrivalStatus(undefined).label], ["none", "Nije potvrdila"]);
  // the admin's Vrati ekipu after Otišli: here again, at the time it came first
  assert.equal(arrivalStatus({...left, here: true, left_at: null, by_admin: true}).label, "Tu · 19:42");
});

test("Akcija walks the arrival on: Potvrdi dolazak, then Otišli, then Vrati ekipu", () => {
  assert.deepEqual(arrivalAction("none"), {label: "Potvrdi dolazak", title: arrivalAction("none").title, here: true});
  assert.deepEqual([arrivalAction("here").label, arrivalAction("here").here], ["Otišli", false]);
  assert.deepEqual([arrivalAction("left").label, arrivalAction("left").here], ["Vrati ekipu", true]);
});

// Skica · Uredi par (#160): the picker says which of the league's teams aren't here tonight, and picking one warns
// before Spremi, since Objavi waits while such a team sits at an approved Kolo (DECISIONS 121)
test("Uredi par: a team that isn't here tonight says why under its name, in Dolazak's words", () => {
  assert.equal(awayTag({id: 1, why: "none", left_at: null}), "Nije potvrdila");
  assert.equal(awayTag({id: 1, why: "left", left_at: "2026-12-11T21:10:00.000Z"}), "Otišla · 22:10");
  assert.equal(awayTag({id: 1, why: "off", left_at: null}), "Nije na popisu večeri");
});

test("Uredi par: picking a team that isn't here says, before Spremi, that the Kolo can't go out while it sits there", () => {
  assert.equal(awayPickNote("Sretne Kocke", {id: 1, why: "none", left_at: null}), "Sretne Kocke nije potvrdila dolazak: dok je za stolom, kolo se ne može objaviti.");
  assert.equal(awayPickNote("Lav", {id: 1, why: "left", left_at: "2026-12-11T21:10:00.000Z"}), "Lav je otišla u 22:10: dok je za stolom, kolo se ne može objaviti.");
  assert.equal(awayPickNote("Lav", {id: 1, why: "off", left_at: null}), "Lav nije na popisu večeri: dok je za stolom, kolo se ne može objaviti.");
});

const NEVER = {id: 3, why: "none" as const, left_at: null};
const LEFT = {id: 4, why: "left" as const, left_at: "2026-12-11T21:10:00.000Z"};

test("Uredi par lists Slobodna runda first, then the teams that are here, then those that aren't, each by name", () => {
  const options = [4, 1, 3, 0, 2].map((id) => ({id, name: ["Slobodna runda", "Žuti", "Ćuk", "Anđeli", "Bura"][id]}));
  assert.deepEqual(pairOrder(options, [NEVER, LEFT]).map((o) => o.name), ["Slobodna runda", "Ćuk", "Žuti", "Anđeli", "Bura"]);
  assert.deepEqual(pairOrder(options, []).map((o) => o.name), ["Slobodna runda", "Anđeli", "Bura", "Ćuk", "Žuti"]);
});

test("Uredi par: under a team's name its other table, why it isn't here, or both", () => {
  assert.equal(pairSub(3, null), "stol 3");
  assert.equal(pairSub(null, NEVER), "Nije potvrdila");
  assert.equal(pairSub(2, LEFT), "stol 2 · Otišla · 22:10");
  assert.equal(pairSub(null, null), undefined);
});

test("Uredi par warns of a team that isn't here only when it is picked now, not already at the table, and not banned", () => {
  const banned = (id: number) => id === 5;
  // picked now: warned once, though in both fields
  assert.deepEqual(awayPicks([3, 3], [1, 2], banned, [NEVER]), [NEVER]);
  // the table's own team that left: the Skica's red note already names it
  assert.deepEqual(awayPicks([1, 4], [1, 4], banned, [LEFT]), []);
  // banned and away: only the ban's error
  assert.deepEqual(awayPicks([5, 1], [1, 2], banned, [{...NEVER, id: 5}]), []);
  // here, or not picked yet: nothing
  assert.deepEqual(awayPicks([2, ""], [1], banned, [NEVER, LEFT]), []);
});
