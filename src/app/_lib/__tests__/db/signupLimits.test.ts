import assert from "node:assert/strict";
import {after, before, test} from "node:test";
import {prisma} from "@/app/_lib/prisma";
import {SIGNUP_TRY_MAX} from "@/app/_lib/rateLimiting/accountLimiting";
import {signupAllowed} from "@/app/_lib/service/auth/signupLimits";
import {ValidationError} from "@/app/_lib/validation/playerUniqueConstraints";
import {PlayerCreateValidation} from "@/app/_interfaces/player";

// Sign-up can't be used to test which emails are registered (#61): every try from an address, a taken email included,
// counts in the database before the lookup, so after SIGNUP_TRY_MAX tries an hour the address gets no answer about
// the email; another address still does, and still signs up. Run with `npm run test:db` and DATABASE_URL on a
// throwaway database with the migrations applied (it adds its own player and LoginFailure rows and removes them
// afterwards). Never point it at production.

const tag = `su${Date.now()}`;
const ipA = `${tag}.a`;
const ipB = `${tag}.b`;
let playerId = 0;

before(async () => {
  playerId = (
    await prisma.player.create({
      data: {username: tag, email: `${tag}@example.com`, password_hash: "x", player_role: "PLAYER", first_name: "a", last_name: tag},
    })
  ).id;
});

after(async () => {
  const keys = [ipA, ipB].flatMap((ip) => [`signup:${ip}`, `signup:try:${ip}`]);
  await prisma.loginFailure.deleteMany({where: {key: {in: keys}}});
  await prisma.player.delete({where: {id: playerId}});
  await prisma.$disconnect();
});

const signup = (username: string, email: string) =>
  PlayerCreateValidation.parse({username, password: "lozinka1", email, first_name: "Ana", last_name: "Kovač", birth_date: "1990-03-01"});

test("a taken email is answered SIGNUP_TRY_MAX times from one address, then the address is refused", async () => {
  const taken = signup(`${tag}x`, `${tag}@example.com`);
  for (let i = 0; i < SIGNUP_TRY_MAX; i++) {
    await assert.rejects(signupAllowed(prisma, ipA, taken), ValidationError);
  }
  assert.equal(await signupAllowed(prisma, ipA, taken), false);
  const row = await prisma.loginFailure.findUnique({where: {key: `signup:try:${ipA}`}});
  assert.equal(row?.count, SIGNUP_TRY_MAX + 1);
});

test("another address still hears that the email is taken, and may sign up with a free one", async () => {
  await assert.rejects(signupAllowed(prisma, ipB, signup(`${tag}y`, `${tag}@example.com`)), ValidationError);
  assert.equal(await signupAllowed(prisma, ipB, signup(`${tag}y`, `${tag}y@example.com`)), true);
  assert.equal((await prisma.loginFailure.findUnique({where: {key: `signup:${ipB}`}}))?.count, 1);
});
