"use client";

import {color, font, tint} from "@/app/_styles/tokens";
import BoltRoundedIcon from "@mui/icons-material/BoltRounded";
import ReorderRoundedIcon from "@mui/icons-material/ReorderRounded";
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";
import StarOutlineRoundedIcon from "@mui/icons-material/StarOutlineRounded";
import StyleOutlinedIcon from "@mui/icons-material/StyleOutlined";
import {Box} from "@mui/material";
import React from "react";

export type CounterTile = {key: string; value: string; label: string};

// each tile's icon, as on canvas K1 option B
const ICON: Record<string, React.ReactNode> = {
  dijeljenja: <StyleOutlinedIcon />,
  stiglje: <BoltRoundedIcon />,
  bodovi: <StarOutlineRoundedIcon />,
  zvanja: <ReorderRoundedIcon />,
  kartanja: <ScheduleRoundedIcon />,
};

// The blue counter (canvas K1, option B "Jedna glavna brojka"; Kuća slavnih and a team's Statistika, DECISIONS 202,
// 206, 208): a navy card with the partije as one big number and a line with the competitions ("u 1 ligi i 10 turnira"),
// then the other five in tiles with an icon, two to a row (the last across). On the computer the big number on the left
// and the five in one row beside it. tiles: the partije first, then the five.
export function BlueCounter({label, sentence, tiles, desktop}: {label: string; sentence: string | null; tiles: CounterTile[]; desktop: boolean}) {
  const [main, ...rest] = tiles;
  return (
    <Box
      component="section"
      aria-label={label}
      sx={{flex: "none", background: color.navy, color: color.white, borderRadius: "24px", p: "18px", display: "flex", flexDirection: desktop ? "row" : "column", alignItems: desktop ? "center" : "stretch", gap: desktop ? "24px" : "14px"}}
    >
      <Box sx={{flex: "none", display: "flex", flexDirection: "column", gap: "6px", minWidth: desktop ? 200 : 0}}>
        <Box role="group" aria-label={`${main.value} ${main.label}`} sx={{display: "flex", alignItems: "baseline", gap: "8px"}}>
          <Box component="b" aria-hidden sx={{fontFamily: font.display, fontSize: 54, fontWeight: 800, lineHeight: 0.9, letterSpacing: "-.02em", fontVariantNumeric: "tabular-nums"}}>
            {main.value}
          </Box>
          <Box component="span" aria-hidden sx={{fontSize: 16, fontWeight: 600, color: color.cream}}>
            {main.label}
          </Box>
        </Box>
        {sentence && (
          <Box component="p" sx={{m: 0, fontSize: 13, color: tint.white[70]}}>
            {sentence}
          </Box>
        )}
      </Box>
      <Box
        component="ul"
        sx={{
          flex: 1,
          m: 0,
          p: 0,
          listStyle: "none",
          display: "grid",
          gridTemplateColumns: desktop ? `repeat(${rest.length}, minmax(0,1fr))` : "1fr 1fr",
          gap: "8px",
          ...(desktop ? {} : {"& > li:last-of-type:nth-of-type(odd)": {gridColumn: "1 / -1"}}),
        }}
      >
        {rest.map((t) => (
          <Box key={t.key} component="li" sx={{display: "flex", alignItems: "center", gap: "10px", minWidth: 0, background: tint.white[8], borderRadius: "14px", p: "9px 10px"}}>
            <Box aria-hidden sx={{width: 30, height: 30, borderRadius: "9px", flex: "none", background: tint.creamOnNavy[16], color: color.cream, display: "flex", alignItems: "center", justifyContent: "center", "& svg": {fontSize: 17}}}>
              {ICON[t.key]}
            </Box>
            <Box sx={{display: "flex", flexDirection: "column", gap: "1px", minWidth: 0}}>
              <Box component="b" sx={{fontFamily: font.display, fontSize: 18, fontWeight: 800, lineHeight: 1.05, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums"}}>
                {t.value}
              </Box>
              <Box component="span" sx={{fontSize: 11.5, color: tint.white[70]}}>
                {t.label}
              </Box>
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
