// Sign-up limits (#61): every try from an address counts before the username and email are looked up, so a taken
// email can't be asked about without limit; only accounts made count against SIGNUP_MAX.
import assert from "node:assert/strict";
import {test} from "node:test";
import {SIGNUP_MAX, SIGNUP_TRY_MAX} from "../rateLimiting/accountLimiting";
import {signupAllowed} from "../service/auth/signupLimits";
import {ValidationError} from "../validation/playerUniqueConstraints";
import {EMAIL_TAKEN} from "@/app/_interfaces/player";

type Player = Parameters<typeof signupAllowed>[2];

// A stand-in for the database: one count per key, as the INSERT … ON CONFLICT would keep it
function fakeDb() {
  const counts = new Map<string, number>();
  const db = {
    // countKey sends one Prisma.sql, whose first value is the key
    $queryRaw: async (sql: {values: unknown[]}) => {
      const key = String(sql.values[0]);
      counts.set(key, (counts.get(key) ?? 0) + 1);
      return [{count: counts.get(key)}];
    },
    $executeRaw: async () => 0,
  };
  return {db: db as unknown as Parameters<typeof signupAllowed>[0], counts};
}

const player = {username: "marko", email: "marko@gmail.com"} as Player;
const taken = async () => {
  throw new ValidationError({email: EMAIL_TAKEN});
};
const free = async () => {};

test("a taken email is answered only SIGNUP_TRY_MAX times from one address, then the lookup no longer runs", async () => {
  const {db} = fakeDb();
  for (let i = 0; i < SIGNUP_TRY_MAX; i++) {
    await assert.rejects(signupAllowed(db, "1.2.3.4", player, taken), ValidationError);
  }
  let looked = false;
  const allowed = await signupAllowed(db, "1.2.3.4", player, async () => {
    looked = true;
    await taken();
  });
  assert.equal(allowed, false);
  assert.equal(looked, false);
});

test("correcting a taken username doesn't use up the accounts an address may make", async () => {
  const {db} = fakeDb();
  for (let i = 0; i < 5; i++) await assert.rejects(signupAllowed(db, "1.2.3.4", player, taken), ValidationError);
  for (let i = 0; i < SIGNUP_MAX; i++) assert.equal(await signupAllowed(db, "1.2.3.4", player, free), true);
  assert.equal(await signupAllowed(db, "1.2.3.4", player, free), false);
});

test("another address has its own tries", async () => {
  const {db} = fakeDb();
  for (let i = 0; i < SIGNUP_TRY_MAX; i++) await assert.rejects(signupAllowed(db, "1.2.3.4", player, taken), ValidationError);
  await assert.rejects(signupAllowed(db, "5.6.7.8", player, taken), ValidationError);
});
