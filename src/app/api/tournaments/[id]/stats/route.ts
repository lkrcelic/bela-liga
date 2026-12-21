import {NextRequest, NextResponse} from "next/server";
import {STATUS} from "@/app/_lib/statusCodes";
import {requireUser} from "@/app/_lib/service/auth/requireUser";
import {lookupErrorResponse} from "@/app/_lib/apiErrors";
import {competitionHallOf} from "@/app/_lib/service/stats/competition";

export const dynamic = "force-dynamic";

// "Svi" on a tournament (STATISTIKA_PLAN.md package 3): its counter, Postoci, Top 3 lists and records, and the viewer's team
// that played there. Any signed-in player (O2); 404 for a tournament that doesn't exist.
export async function GET(request: NextRequest, {params}: {params: {id: string}}) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;

  try {
    const hall = await competitionHallOf("tournament", Number(params.id), auth.user);
    if (!hall) return NextResponse.json({error: "Natjecanje ne postoji."}, {status: STATUS.NotFound});
    return NextResponse.json(hall, {status: STATUS.OK});
  } catch (error) {
    return lookupErrorResponse(error, "Statistika se nije učitala.");
  }
}
