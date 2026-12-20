"use client";

import {getHallOfFameAPI} from "@/app/_fetchers/stats/competition";
import {Overview, OverviewCache, useOverview} from "@/app/_hooks/useOverview";
import type {HallOfFame} from "@/app/_lib/stats/competitionStats";

const cache: OverviewCache<HallOfFame> = new Map();
const load = () => getHallOfFameAPI();

// Kuća slavnih (/zajednica/kuca-slavnih): one for everyone, so one key
export default function useHallOfFame(): Overview<HallOfFame> {
  return useOverview(0, load, cache, "Kuća slavnih se nije učitala.");
}
