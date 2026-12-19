import {NextRequest, NextResponse} from "next/server";
import {STATUS} from "@/app/_lib/statusCodes";
import {requireUser} from "@/app/_lib/service/auth/requireUser";
import {lookupErrorResponse} from "@/app/_lib/apiErrors";
import {teamHistory} from "@/app/_lib/service/team/competitions";
import {trophiesOf} from "@/app/_lib/ui/teamPage";

export const dynamic = "force-dynamic";

// The team page's Moja natjecanja, Moje partije and Bedževi (STATISTIKA_PLAN.md package 0): every closed table of the
// team through its leagues and tournaments, its competitions with its final places, and its trophies. Any logged-in
// player (O2); 404 for a team that doesn't exist and for the bye team.
export async function GET(request: NextRequest, {params}: {params: {id: string}}) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;

  try {
    const history = await teamHistory(Number(params.id), auth.user);
    if (!history) return NextResponse.json({error: "Ekipa ne postoji."}, {status: STATUS.NotFound});
    return NextResponse.json({team_id: Number(params.id), ...history, trophies: trophiesOf(history.competitions)}, {status: STATUS.OK});
  } catch (error) {
    return lookupErrorResponse(error, "Natjecanja i partije ekipe nisu se učitali.");
  }
}
