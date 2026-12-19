import {NextRequest, NextResponse} from "next/server";
import {STATUS} from "@/app/_lib/statusCodes";
import {requireUser} from "@/app/_lib/service/auth/requireUser";
import {lookupErrorResponse} from "@/app/_lib/apiErrors";
import {teamStatsOf} from "@/app/_lib/service/stats/team";

export const dynamic = "force-dynamic";

// A team's statistics through every competition (STATISTIKA_PLAN.md package 1): Rezultati, and from 20 partije with
// hands Adut, Zvanja, Štiglje, Tempo and Rekordi ekipe, each with every team's average. Any signed-in player (O2); 404
// for a team that doesn't exist and for the bye team.
export async function GET(request: NextRequest, {params}: {params: {id: string}}) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;

  try {
    const stats = await teamStatsOf(Number(params.id));
    if (!stats) return NextResponse.json({error: "Ekipa ne postoji."}, {status: STATUS.NotFound});
    return NextResponse.json(stats, {status: STATUS.OK});
  } catch (error) {
    return lookupErrorResponse(error, "Statistika se nije učitala.");
  }
}
