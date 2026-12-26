import {NextRequest, NextResponse} from "next/server";
import {PlayerCreateValidation, PlayerResponseValidation} from "@/app/_interfaces/player";
import {prisma} from "@/app/_lib/prisma";
import {z} from "zod";
import argon2 from "argon2";
import {STATUS} from "@/app/_lib/statusCodes";
import {ValidationError} from "@/app/_lib/validation/playerUniqueConstraints";
import {zodMessage} from "@/app/_lib/validation/zodMessage";
import {signupAllowed} from "@/app/_lib/service/auth/signupLimits";
import {requestIp} from "@/app/_lib/rateLimiting/loginLimiting";

export async function POST(request: NextRequest) {
  try {
    const req_data = await request.json();

    const playerVal = PlayerCreateValidation.parse(req_data);
    // every try counts, a taken username or email too (#61); only accounts made count against SIGNUP_MAX
    if (!(await signupAllowed(prisma, requestIp(request), playerVal))) {
      return NextResponse.json({error: "Previše registracija s ove mreže. Pokušaj ponovno za sat vremena."}, {status: STATUS.TooManyRequests});
    }

    playerVal.password_hash = await argon2.hash(playerVal.password_hash);

    const createdPlayer = await prisma.player.create({data: playerVal});
    // never send the password hash back
    const player = PlayerResponseValidation.parse(createdPlayer);

    return NextResponse.json(player, {status: STATUS.OK});
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({error: zodMessage(error, "Registracija nije uspjela."), issues: error.issues}, {status: STATUS.BadRequest});
    }
    if (error instanceof ValidationError) {
      return NextResponse.json(error.errors, {status: STATUS.BadRequest});
    }
    // only an unexpected fault is logged; a refused sign-up (invalid or taken) is the player's to fix
    console.error(error);
    return NextResponse.json({error: "Registracija nije uspjela."}, {status: STATUS.ServerError});
  }
}
