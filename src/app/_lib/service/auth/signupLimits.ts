import {PrismaClient} from "@prisma/client";
import {z} from "zod";
import {PlayerCreateValidation} from "@/app/_interfaces/player";
import {countSignup, countSignupTry} from "@/app/_lib/rateLimiting/accountLimiting";
import {validateUniqueConstraintsPlayer} from "@/app/_lib/validation/playerUniqueConstraints";

type Db = Pick<PrismaClient, "$queryRaw" | "$executeRaw">;
type Player = z.infer<typeof PlayerCreateValidation>;

// The checks before an account is made, in their order (#61): every try counts first, so a taken username or email
// can't be asked about without limit; then the lookup, which throws ValidationError for a taken one; then the count
// of accounts made, which a player correcting a taken username doesn't use up. False: too many from this address.
export async function signupAllowed(
  db: Db,
  ip: string,
  player: Player,
  checkUnique: (player: Player) => Promise<void> = validateUniqueConstraintsPlayer,
): Promise<boolean> {
  if (await countSignupTry(db, ip)) return false;
  await checkUnique(player);
  return !(await countSignup(db, ip));
}
