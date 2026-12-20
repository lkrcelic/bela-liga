import {NextRequest, NextResponse} from "next/server";
import {STATUS} from "@/app/_lib/statusCodes";
import {requireUser} from "@/app/_lib/service/auth/requireUser";
import {lookupErrorResponse} from "@/app/_lib/apiErrors";
import {teamAchievementsOf} from "@/app/_lib/service/stats/team";

export const dynamic = "force-dynamic";

// A team's achievements (STATISTIKA_PLAN.md package 6): what it earned in its partije and over time, the rarest first.
// Any signed-in player (O2); 404 for a team that doesn't exist or the bye team.
export async function GET(request: NextRequest, {params}: {params: {id: string}}) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;

  try {
    const list = await teamAchievementsOf(Number(params.id));
    if (!list) return NextResponse.json({error: "Ekipa ne postoji."}, {status: STATUS.NotFound});
    return NextResponse.json(list, {status: STATUS.OK});
  } catch (error) {
    return lookupErrorResponse(error, "Postignuća se nisu učitala.");
  }
}
