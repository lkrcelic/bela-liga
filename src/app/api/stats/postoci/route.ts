import {NextRequest, NextResponse} from "next/server";
import {STATUS} from "@/app/_lib/statusCodes";
import {requireUser} from "@/app/_lib/service/auth/requireUser";
import {lookupErrorResponse} from "@/app/_lib/apiErrors";
import {percentsOf} from "@/app/_lib/service/stats/percents";

export const dynamic = "force-dynamic";

// Postoci on Zajednica (STATISTIKA_PLAN.md O109, DECISIONS 211): prolaz and pad, every zvanje, štiglja and kontra
// štiglja over every league and tournament. Any signed-in player (O2).
export async function GET(request: NextRequest) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;

  try {
    return NextResponse.json(await percentsOf(), {status: STATUS.OK});
  } catch (error) {
    return lookupErrorResponse(error, "Postoci se nisu učitali.");
  }
}
