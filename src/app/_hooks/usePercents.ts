"use client";

import {getPercentsAPI} from "@/app/_fetchers/stats/competition";
import {Overview, OverviewCache, useOverview} from "@/app/_hooks/useOverview";
import type {GlobalPercents} from "@/app/_lib/stats/percents";

const cache: OverviewCache<GlobalPercents> = new Map();
const load = () => getPercentsAPI();

// Postoci (/zajednica/postoci): one for everyone, so one key
export default function usePercents(): Overview<GlobalPercents> {
  return useOverview(0, load, cache, "Postoci se nisu učitali.");
}
