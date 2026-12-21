import {NextRequest, NextResponse} from "next/server";
import {STATUS} from "@/app/_lib/statusCodes";
import {requireUser} from "@/app/_lib/service/auth/requireUser";
import {lookupErrorResponse} from "@/app/_lib/apiErrors";
import {teamStatsOf} from "@/app/_lib/service/stats/team";

export const dynamic = "force-dynamic";

// A team's statistics through every competition (STATISTIKA_PLAN.md package 1): Rezultati, and from 20 partije with
// hands Adut, Zvanja, Štiglje, Tempo and Rekordi ekipe, each with every team's average. ?liga=<id> or ?turnir=<id>: on
// that competition only (package 2; a tournament reduced). Any signed-in player (O2); 404 for a team that doesn't exist,
// the bye team, or a competition that doesn't exist.
export async function GET(request: NextRequest, {params}: {params: {id: string}}) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;

  try {
    const q = request.nextUrl.searchParams;
    const competition = q.get("liga") ? {kind: "league" as const, id: Number(q.get("liga"))} : q.get("turnir") ? {kind: "tournament" as const, id: Number(q.get("turnir"))} : null;
    const stats = await teamStatsOf(Number(params.id), competition);
    if (!stats) return NextResponse.json({error: "Ekipa ne postoji."}, {status: STATUS.NotFound});
    return NextResponse.json(stats, {status: STATUS.OK});
  } catch (error) {
    return lookupErrorResponse(error, "Statistika se nije učitala.");
  }
}
