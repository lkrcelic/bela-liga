import {NextRequest, NextResponse} from "next/server";
import {STATUS} from "@/app/_lib/statusCodes";
import {requireUser} from "@/app/_lib/service/auth/requireUser";
import {lookupErrorResponse} from "@/app/_lib/apiErrors";
import {hallOfFameOf} from "@/app/_lib/service/stats/hall";

export const dynamic = "force-dynamic";

// Kuća slavnih (STATISTIKA_PLAN.md package 4): the counter, the top 10 lists, the trophies, the Top 3 lists and the
// records of all time. Any signed-in player (O2).
export async function GET(request: NextRequest) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;

  try {
    return NextResponse.json(await hallOfFameOf(), {status: STATUS.OK});
  } catch (error) {
    return lookupErrorResponse(error, "Kuća slavnih se nije učitala.");
  }
}
