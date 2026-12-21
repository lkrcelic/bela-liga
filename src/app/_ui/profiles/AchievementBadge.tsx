"use client";

import type {AchievementKey, AchievementTier} from "@/app/_lib/stats/achievements";
import {color, font, tint} from "@/app/_styles/tokens";
import {Box} from "@mui/material";
import React from "react";

// each achievement's mark (canvas B7): a drawn icon, or its number for the milestones and the 200
const PATHS: Partial<Record<AchievementKey, string>> = {
  kontra: "M7 7h11l-3-3M17 17H6l3 3",
  bez_rijeci: "M4 5h16v10H9l-5 4zM3 3l18 18",
  niz10: "M12 3c3 4 6 6 6 10a6 6 0 0 1-12 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3 1-5 2-8.5z",
  niz5: "M12 3c3 4 6 6 6 10a6 6 0 0 1-12 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3 1-5 2-8.5z",
  pregazili: "M6 6l6 6 6-6M6 12l6 6 6-6",
  zid: "M3 6h18v12H3zM3 12h18M9 6v6M15 12v6",
  dvostruka: "M9 3 4 12h5l-1 6 5-8H8zM17 6l-3 6h3l-1 6 4-7h-3z",
};
const NUMBERS: Partial<Record<AchievementKey, string>> = {p100: "100", p500: "500", p1000: "1000", dvjesto: "200"};

// a round badge in the tier's colours (grey when not earned)
export function AchievementBadge({k, tier, earned, size = 54}: {k: AchievementKey; tier: AchievementTier; earned: boolean; size?: number}) {
  const c = color.achievement[tier];
  const number = NUMBERS[k];
  return (
    <Box
      aria-hidden
      sx={{width: size, height: size, borderRadius: size / 2, flex: "none", display: "flex", alignItems: "center", justifyContent: "center", background: earned ? c.bg : tint.navy[8], color: earned ? c.fg : color.faint}}
    >
      {number ? (
        <Box component="span" sx={{fontFamily: font.display, fontWeight: 800, fontSize: number.length > 3 ? 11 : 13, letterSpacing: "-.02em"}}>
          {number}
        </Box>
      ) : (
        <Box component="svg" viewBox="0 0 24 24" sx={{width: 22, height: 22, fill: "none", stroke: "currentColor", strokeWidth: 2.1, strokeLinecap: "round", strokeLinejoin: "round"}}>
          <path d={PATHS[k]} />
        </Box>
      )}
    </Box>
  );
}
