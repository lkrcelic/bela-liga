import {prisma} from "@/app/_lib/prisma";
import {countedMatches} from "@/app/_lib/service/stats/load";
import {globalPercents, type GlobalPercents} from "@/app/_lib/stats/percents";

type Db = typeof prisma;

// Postoci on Zajednica (DECISIONS 211): over every counted partija (O61), as Kuća slavnih
export async function percentsOf(now: Date = new Date(), db: Db = prisma): Promise<GlobalPercents> {
  return globalPercents(await countedMatches(now, db));
}
