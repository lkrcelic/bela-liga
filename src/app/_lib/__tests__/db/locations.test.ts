import assert from "node:assert/strict";
import {after, before, test} from "node:test";
import {PrismaClient} from "@prisma/client";
import {prisma} from "@/app/_lib/prisma";
import {LOCATION_IN_USE, LOCATION_NAME_TAKEN, LOCATION_NOT_FOUND} from "@/app/_interfaces/location";
import {createLocation, deleteLocation, updateLocation} from "@/app/_lib/service/location/locations";
import {addLeagueNight, updateLeagueNight} from "@/app/_lib/service/league/nights";

// Lokacije against a real Postgres (DECISIONS #98): a place's name is tidied and can't repeat in another case or
// spacing (not even when two saves come at the same moment, #77), an emptied address goes, a place in use can't be deleted and an unused one can, and a league night pointed
// at a place that doesn't exist is a readable refusal, not a 500. Run with `npm run test:db` and DATABASE_URL on a
// throwaway database with the migrations applied.

const tag = `lc${Date.now()}`;
const nextWeek = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
const made: number[] = [];
let leagueId = 0;
// a second client holds the table and watches the locks, so the saves get the app's pool to themselves (#162)
const holder = new PrismaClient();

before(async () => {
  leagueId = (await prisma.league.create({data: {league_name: `${tag} liga`}})).league_id;
});

after(async () => {
  await prisma.league.delete({where: {league_id: leagueId}});
  await prisma.location.deleteMany({where: {name: {contains: tag, mode: "insensitive"}}});
  await holder.$disconnect();
  await prisma.$disconnect();
});

test("a new place's name is tidied, and the same name in another case or spacing is refused", async () => {
  const kartas = await createLocation({name: `  ${tag}   Kartaš `, address: " Ilica 1 ", url: ""});
  made.push(kartas.location_id);
  assert.deepEqual([kartas.name, kartas.address, kartas.url], [`${tag} Kartaš`, "Ilica 1", null]);
  await assert.rejects(createLocation({name: `${tag.toUpperCase()} kartaš`}), {message: LOCATION_NAME_TAKEN});
  assert.equal(await prisma.location.count({where: {name: {contains: tag, mode: "insensitive"}}}), 1);
});

test("Uredi lokaciju changes what it is given, refuses another place's name and an unknown place", async () => {
  const lanterna = await createLocation({name: `${tag} Lanterna`, address: "Savska 52"});
  made.push(lanterna.location_id);
  const edited = await updateLocation(lanterna.location_id, {address: "", url: "https://maps.app.goo.gl/x"});
  assert.deepEqual([edited.name, edited.address, edited.url], [`${tag} Lanterna`, null, "https://maps.app.goo.gl/x"]);
  await assert.rejects(updateLocation(lanterna.location_id, {name: `${tag} KARTAŠ`}), {message: LOCATION_NAME_TAKEN});
  // its own name in another case is fine
  assert.equal((await updateLocation(lanterna.location_id, {name: `${tag} lanterna`})).name, `${tag} lanterna`);
  await assert.rejects(updateLocation(2_000_000_000, {address: "x"}), {message: LOCATION_NOT_FOUND});
});

test("a name added twice and given to another place, all at the same moment, ends on one place (#77)", async () => {
  const other = await createLocation({name: `${tag} Preimenuj`});
  made.push(other.location_id);
  const name = `${tag} Isto ime`;
  // Another session holds the location table (reads still go through), so all four saves read the name before any of
  // them can write, whatever the pool does; the table is let go once all four wait on a lock (#162)
  let running: Promise<PromiseSettledResult<{location_id: number}>[]> | undefined;
  await holder.$transaction(
    async (tx) => {
      await tx.$executeRaw`LOCK TABLE "Location" IN EXCLUSIVE MODE`;
      running = Promise.allSettled([createLocation({name}), updateLocation(other.location_id, {name}), createLocation({name}), updateLocation(other.location_id, {name})]);
      await waitForLockWaiters(4);
    },
    {timeout: 20_000},
  );
  const tries = await running!;
  for (const t of tries) if (t.status === "fulfilled" && !made.includes(t.value.location_id)) made.push(t.value.location_id);
  for (const t of tries) if (t.status === "rejected") assert.equal((t.reason as Error).message, LOCATION_NAME_TAKEN);
  assert.equal(await prisma.location.count({where: {name: {equals: name, mode: "insensitive"}}}), 1);
});

// Waits until `n` sessions of this database wait on a lock (the held table, or the advisory lock of a save behind it)
async function waitForLockWaiters(n: number): Promise<void> {
  for (let i = 0; i < 400; i++) {
    const [{waiting}] = await holder.$queryRaw<{waiting: number}[]>`SELECT count(*)::int AS waiting FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'`;
    if (waiting >= n) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`fewer than ${n} saves waited on the held table`);
}

test("a place a night uses can't be deleted; an unused one can", async () => {
  const [kartas, lanterna] = made;
  await addLeagueNight(leagueId, {date: nextWeek, location_id: kartas});
  await assert.rejects(deleteLocation(kartas), {message: LOCATION_IN_USE});
  await deleteLocation(lanterna);
  assert.equal(await prisma.location.count({where: {location_id: lanterna}}), 0);
  await assert.rejects(deleteLocation(lanterna), {message: LOCATION_NOT_FOUND});
});

test("a night pointed at a place that doesn't exist is refused with a readable message", async () => {
  await assert.rejects(addLeagueNight(leagueId, {date: "2027-01-05", location_id: 2_000_000_000}), {message: LOCATION_NOT_FOUND});
  await assert.rejects(updateLeagueNight(leagueId, nextWeek, {location_id: 2_000_000_000}), {message: LOCATION_NOT_FOUND});
});
